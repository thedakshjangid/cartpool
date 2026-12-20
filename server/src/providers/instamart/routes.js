// Read-only Instamart preview routes, mounted only when INSTAMART_ENABLED=true.
// Every response carries `simulated` so the client can label stub data.
const express = require("express");
const { z } = require("zod");
const { rules } = require("../../pricing");
const { fail } = require("./adapter");
const send = (res, data, status = 200) => res.status(status).json({ data });
const line = z.strictObject({
  productId: z.string().min(1).max(80),
  name: z.string().trim().min(1).max(80),
  packId: z.string().min(1).max(80),
  qty: z.int().min(1).max(10),
});
function instamartRoutes(
  instamart,
  clock = () => new Date(),
  ttlMs = 15 * 60000,
) {
  const router = express.Router();
  // Frozen quotes live in memory for this preview, scoped to the user who
  // asked for them. A production version would persist them with the cart.
  const frozen = new Map();
  const own = async (user, addressId) => {
    const mine = await instamart.addresses(user.hostel.id);
    if (!mine.some((a) => a.id === addressId))
      throw fail("ADDRESS_NOT_FOUND", 404);
  };
  router.get("/addresses", async ({ user }, res) =>
    send(res, {
      source: instamart.source,
      addresses: await instamart.addresses(user.hostel.id),
    }),
  );
  router.get("/search", async ({ query, user }, res) => {
    const { addressId, q } = z
      .object({
        addressId: z.string().min(1),
        q: z.string().trim().min(1).max(60),
      })
      .parse(query);
    await own(user, addressId);
    send(res, await instamart.search(addressId, q));
  });
  router.post("/quotes", async ({ body, user }, res) => {
    const { addressId, lines } = z
      .strictObject({
        addressId: z.string().min(1),
        lines: z.array(line).min(1).max(20),
      })
      .parse(body);
    await own(user, addressId);
    const quote = await instamart.quote(addressId, lines, rules);
    const frozenAt = clock();
    if (quote.ok)
      frozen.set(user.id + ":" + quote.quoteId, { ...quote, frozenAt });
    send(
      res,
      { ...quote, frozenAt, expiresAt: new Date(+frozenAt + ttlMs) },
      201,
    );
  });
  // Compare the frozen quote with fresh provider data. A mismatch returns 409
  // with the new quote, and the shopper has to confirm the new numbers.
  router.post("/quotes/:quoteId/check", async ({ params, user }, res) => {
    const key = user.id + ":" + params.quoteId;
    const saved = frozen.get(key);
    if (!saved || +clock() - +saved.frozenAt > ttlMs) {
      frozen.delete(key);
      throw fail("QUOTE_EXPIRED", 410);
    }
    const result = await instamart.recheck(saved, rules);
    if (result.matches)
      return send(res, { ...result, frozenAt: saved.frozenAt });
    frozen.delete(key);
    res.status(409).json({
      error: {
        code: "QUOTE_CHANGED",
        message: "quote changed, confirm the new total",
        details: result.changes,
      },
      data: result,
    });
  });
  return router;
}
module.exports = { instamartRoutes };
