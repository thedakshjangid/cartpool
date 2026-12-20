const { savings } = require("./savings");
const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const { randomBytes } = require("node:crypto");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const { Cart, Product, Platform, User, hostel } = require("./db");
const { check, expiry, transition, view } = require("./cart");
const { instamartRoutes } = require("./providers/instamart/routes");
const member = (u) => ({ id: u.id, name: u.name, items: [] });
const credentials = z.strictObject({
  email: z.string().trim().toLowerCase().email(),
  password: z
    .string()
    .min(8)
    .refine((p) => Buffer.byteLength(p) <= 72),
});
const label = z.string().trim().min(1).max(60);
const registration = credentials.extend({
  name: label,
  hostelCode: z.enum(["A", "B"]),
});
const send = (res, data, status = 200) => res.status(status).json({ data });
function createApp(secret, clock = () => new Date(), providers = {}) {
  const app = express(),
    api = express.Router();
  app.use(helmet(), express.json({ limit: "16kb" }));
  app.use("/api", api);
  api.get("/health", (_, res) => send(res, { ok: true }));
  const limiter = rateLimit({
    windowMs: 60000,
    limit: 30,
    handler: (_, res) =>
      res.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: "Try again in a minute",
          details: [],
        },
      }),
  });
  for (const mode of ["login", "register"])
    api.post("/auth/" + mode, limiter, async (req, res) => {
      const signup = mode === "register";
      const { email, password, name, hostelCode } = (
        signup ? registration : credentials
      ).parse(req.body);
      let record;
      if (signup)
        record = await User.create({
          name,
          email,
          hostel: hostel(hostelCode),
          passwordHash: await bcrypt.hash(password, 10),
        });
      else {
        record = await User.findOne({ email }).select("+passwordHash");
        check(
          record && (await bcrypt.compare(password, record.passwordHash)),
          "INVALID_CREDENTIALS",
          401,
        );
      }
      const user = {
        id: record.id,
        name: record.name,
        email,
        hostel: record.hostel,
      };
      send(
        res,
        {
          user,
          token: jwt.sign({ sub: user.id }, secret, { expiresIn: "8h" }),
        },
        signup ? 201 : 200,
      );
    });
  api.use(async (req, res, next) => {
    let payload;
    try {
      payload = jwt.verify(
        /^Bearer (.+)$/.exec(req.get("Authorization"))?.[1] || "",
        secret,
        { algorithms: ["HS256"] },
      );
    } catch (e) {
      check(
        false,
        e.name === "TokenExpiredError" ? "TOKEN_EXPIRED" : "AUTH_REQUIRED",
        401,
      );
    }
    req.user = await User.findOne(
      { id: payload.sub },
      "id name email hostel -_id",
    ).lean();
    check(req.user, "AUTH_REQUIRED", 401);
    next();
  });
  api.get("/auth/me", (req, res) => send(res, req.user));
  api.get("/me/savings", async ({ user }, res) => send(res, await savings(user)));
  api.get("/products", async (_, res) =>
    send(res, await Product.find({}, "-_id").lean()),
  );
  // QuickMart stays the default. Instamart routes exist only behind the flag.
  api.get("/providers", (_, res) =>
    send(res, {
      default: "quickmart",
      available: ["quickmart", ...(providers.instamart ? ["instamart"] : [])],
      instamart: providers.instamart
        ? { source: providers.instamart.source, readOnly: true }
        : null,
    }),
  );
  if (providers.instamart)
    api.use("/instamart", instamartRoutes(providers.instamart, clock));
  api.post("/carts", async ({ body, user }, res) => {
    const { title, pickup, durationMinutes } = z
      .strictObject({
        title: label.min(3),
        pickup: label,
        durationMinutes: z.int().min(5).max(60).default(15),
      })
      .parse(body);
    const platform = await Platform.findOne({ id: "quickmart" });
    const now = clock();
    const cart = await Cart.create({
      title,
      pickup,
      rules: platform.rules,
      hostId: user.id,
      hostName: user.name,
      hostelId: user.hostel.id,
      inviteCode: randomBytes(12).toString("base64url"),
      members: [member(user)],
      deadline: new Date(+now + durationMinutes * 60000),
    });
    send(res, view(cart.toObject(), user.id, now), 201);
  });
  // A version guard ensures that a frozen quote always matches the exact lines read.
  async function update(c, patch, extra = {}) {
    return Cart.findOneAndUpdate(
      { id: c.id, version: c.version, status: c.status, ...extra },
      { $set: patch, $inc: { version: 1 } },
      { returnDocument: "after" },
    ).lean();
  }
  async function sync(filter, user) {
    for (let retry = 0; retry < 12; retry++) {
      const c = await Cart.findOne(filter).lean();
      check(c, filter.inviteCode ? "INVITE_NOT_FOUND" : "CART_NOT_FOUND", 404);
      check(c.hostelId === user.hostel.id, "NOT_SAME_HOSTEL", 403);
      const patch = expiry(c, clock());
      if (!patch) return c;
      await update(c, patch);
    }
    check(false, "STALE_VERSION");
  }
  api.get("/carts", async ({ query, user }, res) => {
    const mine =
      z.enum(["hostel", "mine"]).default("hostel").parse(query.scope) ===
      "mine";
    const ids = await Cart.find(
      {
        hostelId: user.hostel.id,
        ...(mine ? { "members.id": user.id } : { status: "open" }),
      },
      "id",
    )
      .sort({ deadline: 1 })
      .lean();
    const carts = await Promise.all(ids.map(({ id }) => sync({ id }, user)));
    send(
      res,
      carts
        .filter((c) =>
          mine ? c.members.some((m) => m.id === user.id) : c.status === "open",
        )
        .map((c) => view(c, user.id, clock(), true)),
    );
  });
  api.get("/carts/invite/:code", async ({ params, user }, res) =>
    send(
      res,
      view(
        await sync({ inviteCode: params.code }, user),
        user.id,
        clock(),
        true,
      ),
    ),
  );
  api.post("/carts/invite/:code/join", async ({ params, user }, res) => {
    const c = await sync({ inviteCode: params.code }, user);
    if (c.members.some((m) => m.id === user.id))
      return send(res, view(c, user.id, clock()));
    const joined = await Cart.findOneAndUpdate(
      {
        id: c.id,
        hostelId: user.hostel.id,
        status: "open",
        deadline: { $gt: clock() },
        "members.id": { $ne: user.id },
        "members.19": { $exists: false },
      },
      { $push: { members: member(user) }, $inc: { version: 1 } },
      { returnDocument: "after" },
    ).lean();
    const latest = joined || (await sync({ id: c.id }, user));
    check(
      latest.members.some((m) => m.id === user.id),
      latest.status === "open" ? "CART_FULL" : "CART_LOCKED",
    );
    send(res, view(latest, user.id, clock()));
  });
  api.use("/carts/:id", async (req, res, next) => {
    req.cart = await sync({ id: req.params.id }, req.user);
    check(
      req.cart.members.some((m) => m.id === req.user.id),
      "NOT_PARTICIPANT",
      403,
    );
    next();
  });
  api.get("/carts/:id", (req, res) =>
    send(res, view(req.cart, req.user.id, clock())),
  );
  api.put(
    "/carts/:id/items/:productId",
    async ({ params, body, user, cart }, res) => {
      const { qty } = z
        .strictObject({ qty: z.int().min(0).max(10) })
        .parse(body);
      const product = await Product.findOne({ id: params.productId }).lean();
      check(product, "PRODUCT_NOT_FOUND", 404);
      // Retry against the current basket after a concurrent edit. Only this member's array is written.
      for (let retry = 0; retry < 12; retry++) {
        check(cart.status === "open", "CART_LOCKED");
        const owner = cart.members.find((m) => m.id === user.id);
        check(owner, "NOT_PARTICIPANT", 403);
        const line = owner.items.find((i) => i.productId === product.id);
        if (line?.qty === qty || (!line && !qty))
          return send(res, view(cart, user.id, clock()));
        const items = owner.items.filter((i) => i.productId !== product.id);
        if (qty)
          items.push({
            productId: product.id,
            name: line?.name ?? product.name,
            pricePaise: line?.pricePaise ?? product.pricePaise,
            qty,
          });
        const result = await update(
          cart,
          { "members.$.items": items },
          { "members.id": user.id, deadline: { $gt: clock() } },
        );
        if (result) return send(res, view(result, user.id, clock()));
        cart = await sync({ id: cart.id }, user);
      }
      check(false, "STALE_VERSION");
    },
  );
  // The quote fixes each shopper's amount. Other confirmations change the
  // cart version, but cannot change this amount or invalidate the quote.
  api.post("/carts/:id/confirm", async ({ body, user, cart }, res) => {
    const { quoteId } = z
      .strictObject({
        quoteId: z.string().min(1),
        version: z.int().nonnegative().optional(),
      })
      .parse(body);
    function alreadyPaid(current) {
      check(!current.expired, "PAYMENT_EXPIRED");
      check(current.quoteId === quoteId, "QUOTE_MISMATCH");
      return current.confirmed.includes(user.id);
    }
    if (alreadyPaid(cart)) return send(res, view(cart, user.id, clock()));
    check(cart.status === "locked", "INVALID_STATE");
    check(
      cart.quote.bills.some((b) => b.id === user.id && b.duePaise > 0),
      "INVALID_STATE",
    );
    const result = await Cart.findOneAndUpdate(
      {
        id: cart.id,
        status: "locked",
        quoteId,
        "members.id": user.id,
        confirmed: { $ne: user.id },
        paymentDeadline: { $gt: clock() },
      },
      { $addToSet: { confirmed: user.id }, $inc: { version: 1 } },
      { returnDocument: "after" },
    ).lean();
    if (result) return send(res, view(result, user.id, clock()));
    // A duplicate click, cancellation or expiry may have won the race.
    const latest = await sync({ id: cart.id }, user);
    check(alreadyPaid(latest), "INVALID_STATE");
    send(res, view(latest, user.id, clock()));
  });
  api.post("/carts/:id/:action", async ({ params, body, user, cart }, res) => {
    const { action } = params;
    const input = z
      .strictObject({ version: z.int().nonnegative() })
      .parse(body);
    const now = clock();
    const patch = transition(cart, user.id, action, input, now);
    const guard = cart.status === "open" ? { deadline: { $gt: now } } : {};
    const result = await update(cart, patch, guard);
    check(result, "STALE_VERSION");
    send(
      res,
      action === "leave" ? { id: cart.id } : view(result, user.id, clock()),
    );
  });
  app.use((req, res) =>
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "Unknown route", details: [] },
    }),
  );
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const invalid =
      err instanceof z.ZodError ||
      err.type === "entity.parse.failed" ||
      err.type === "entity.too.large";
    const known =
      typeof err.code === "string" && err.status >= 400 && err.status < 500;
    const [status, code] = invalid
      ? [400, "VALIDATION_ERROR"]
      : err.code === 11000 && err.keyPattern?.email
        ? [409, "EMAIL_TAKEN"]
        : known
          ? [err.status, err.code]
          : [500, "INTERNAL_ERROR"];
    res.status(status).json({
      error: {
        code,
        message: code.replaceAll("_", " ").toLowerCase(),
        details:
          err.issues?.map(({ path, message }) => ({ path, message })) || [],
      },
    });
  });
  return app;
}
module.exports = { createApp };
