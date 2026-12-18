const {
  test,
  before: beforeAll,
  after: afterAll,
  beforeEach,
} = require("node:test");
const { expect } = require("expect");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server-core");
const { createApp } = require("../src/app");
const { seed, Cart } = require("../src/db");
let db, app, now, a, b, outside, c;
const boot = () => request(createApp("test-only", () => new Date(now)));
const call = (token, path, body, method = body ? "post" : "get") =>
  app[method]("/api/" + path)
    .set("Authorization", "Bearer " + token)
    .send(body);
async function ok(...args) {
  const response = await call(...args);
  if (response.status >= 400) throw Error(JSON.stringify(response.body));
  return response.body.data;
}
async function fails(code, status, ...args) {
  const response = await call(...args);
  expect([response.status, response.body.error?.code]).toEqual([status, code]);
}
beforeAll(async () => {
  db = await MongoMemoryServer.create({
    instance: { args: process.platform === "win32" ? [] : ["--nounixsocket"] },
  });
  await mongoose.connect(db.getUri(), { serverSelectionTimeoutMS: 2500 });
  await seed();
  app = boot();
  [a, b, outside] = await Promise.all(
    ["asha", "ravi", "sana"].map(
      async (name) =>
        (
          await ok("", "auth/login", {
            email: name + "@example.test",
            password: "CartPoolDemo1!",
          })
        ).token,
    ),
  );
});
afterAll(async () => {
  await mongoose.disconnect();
  await db?.stop();
});
const path = (suffix = "") => "carts/" + c.id + suffix;
const join = () => "carts/invite/" + c.inviteCode + "/join";
const item = (token, id, qty = 1) =>
  ok(token, path("/items/" + id), { qty }, "put");
const action = (token, name, state) =>
  ok(token, path("/" + name), {
    version: state.version,
    ...(name === "confirm" ? { quoteId: state.quoteId } : {}),
  });
beforeEach(async () => {
  now = Date.now();
  await Cart.deleteMany({});
  c = await ok(a, "carts", {
    title: "Snacks",
    pickup: "Reception",
    durationMinutes: 5,
  });
});
async function pair() {
  await ok(b, join(), {});
  await Promise.all([item(a, "grocery-pack"), item(b, "noodles")]);
  return ok(a, path());
}
test("auth, browsing and privacy", async () => {
  await app.get("/api/health").expect(200);
  await app.get("/api/auth/me").expect(401);
  const credentials = {
    name: "Guest",
    email: "guest@example.test",
    hostelCode: "A",
    password: "testPass12",
  };
  const { token } = await ok("", "auth/register", credentials);
  expect(await ok(token, "auth/me")).toMatchObject({
    hostel: { code: "A", name: "Hostel A" },
  });
  await fails("EMAIL_TAKEN", 409, "", "auth/register", credentials);
  expect((await ok(b, "products")).length).toBe(10);
  expect(await ok(b, "carts?scope=hostel")).toHaveLength(1);
  expect(await ok(outside, "carts?scope=hostel")).toHaveLength(0);
  await fails("NOT_SAME_HOSTEL", 403, outside, join(), {});
  await fails("NOT_PARTICIPANT", 403, b, path());
  await fails(
    "VALIDATION_ERROR",
    400,
    a,
    path("/items/noodles"),
    { qty: 1, pricePaise: 1 },
    "put",
  );
});
test("repeat join, guest permissions, leave and empty lock", async () => {
  await ok(b, join(), {});
  const current = await ok(b, join(), {});
  expect(current.participantCount).toBe(2);
  await fails("HOST_ONLY", 403, b, path("/lock"), { version: current.version });
  await fails("CART_EMPTY", 409, a, path("/lock"), {
    version: current.version,
  });
  expect(await action(b, "leave", current)).toEqual({ id: c.id });
});
test("simultaneous additions through pickup", async () => {
  const both = await pair();
  expect(both.shoppingList).toHaveLength(2);
  await fails("STALE_VERSION", 409, a, path("/lock"), { version: c.version });
  const locked = await action(a, "lock", both);
  const guest = await ok(b, path());
  expect(guest.myBill).toEqual(
    require("../../docs/fixtures/locked-cart.json").data.myBill,
  );
  expect(guest.payments).toBeUndefined();
  expect(locked.myBill.duePaise).toBe(17350);
  await fails("QUOTE_MISMATCH", 409, b, path("/confirm"), {
    version: locked.version,
    quoteId: "old",
  });
  const first = await action(a, "confirm", locked);
  await fails("UNSETTLED_PARTICIPANTS", 409, a, path("/order"), {
    version: first.version,
  });
  const second = await action(b, "confirm", first);
  expect((await action(b, "confirm", first)).version).toBe(second.version);
  now += 1000000;
  app = boot();
  expect((await ok(a, path())).canOrder).toBe(true);
  const ordered = await action(a, "order", second);
  expect((await action(a, "ready", ordered)).status).toBe("ready");
});
test("restart across both deadlines", async () => {
  await pair();
  now += 1200000;
  app = boot();
  expect(await ok(a, path())).toMatchObject({
    status: "cancelled",
    cancelReason: "unpaid",
  });
  await fails("CART_LOCKED", 409, b, path("/items/noodles"), { qty: 2 }, "put");
});
test("partial payment expires without repricing", async () => {
  const locked = await action(a, "lock", await pair());
  await action(b, "confirm", locked);
  now += 900000;
  expect(await ok(b, path())).toMatchObject({
    status: "cancelled",
    cancelReason: "unpaid",
    confirmedCount: 0,
    myBill: { duePaise: 3450, confirmed: false },
  });
});
test("same product concurrent changes leave one line", async () => {
  await Promise.all([1, 2, 3].map((q) => item(a, "noodles", q)));
  expect((await ok(a, path())).myItems).toHaveLength(1);
  expect((await item(a, "noodles", 0)).activeCount).toBe(0);
});
test("lock race yields a coherent frozen quote", async () => {
  const initial = await item(a, "noodles");
  const [edit, lock] = await Promise.all([
    call(a, path("/items/noodles"), { qty: 2 }, "put"),
    call(a, path("/lock"), { version: initial.version }),
  ]);
  expect([edit.status, lock.status].sort()).toEqual([200, 409]);
  const latest = await ok(a, path());
  expect(latest.myBill.itemsPaise).toBe(
    latest.status === "locked" ? 3000 : 6000,
  );
});
test("empty deadline records the reason in the cart and summaries", async () => {
  expect(c).not.toHaveProperty("cancelReason");
  now += 300000;
  expect(await ok(a, path())).toMatchObject({
    status: "cancelled",
    cancelReason: "empty",
  });
  expect((await ok(a, "carts?scope=mine"))[0].cancelReason).toBe("empty");
  expect((await ok(a, "carts/invite/" + c.inviteCode)).cancelReason).toBe(
    "empty",
  );
});
test("manual cancellation after partial confirmation stays distinct from timeout", async () => {
  const locked = await action(a, "lock", await pair());
  expect(locked).not.toHaveProperty("cancelReason");
  const paid = await action(b, "confirm", locked);
  await action(a, "cancel", paid);
  now += 1200000;
  app = boot();
  expect(await ok(b, path())).toMatchObject({
    status: "cancelled",
    cancelReason: "host",
    confirmedCount: 0,
    myBill: { confirmed: false },
  });
});
test("legacy cancelled carts show only a reason that was recorded", async () => {
  await Cart.updateOne({ id: c.id }, { $set: { status: "cancelled" } });
  expect(await ok(a, path())).not.toHaveProperty("cancelReason");
  await Cart.updateOne({ id: c.id }, { $set: { expired: true } });
  expect((await ok(a, path())).cancelReason).toBe("unpaid");
});
test("two people and a double click confirm the same frozen quote once each", async () => {
  const locked = await action(a, "lock", await pair());
  await Promise.all([a, b, b].map((token) => action(token, "confirm", locked)));
  const final = await ok(a, path());
  expect(final).toMatchObject({
    confirmedCount: 2,
    canOrder: true,
    version: locked.version + 2,
  });
  expect(final.payments.every((p) => p.confirmed)).toBe(true);
  for (const verb of ["order", "cancel"])
    await fails("STALE_VERSION", 409, a, path("/" + verb), {
      version: locked.version,
    });
});
test("a matching quote cannot reopen a cancelled or expired payment", async () => {
  const locked = await action(a, "lock", await pair());
  await action(a, "cancel", locked);
  await fails("INVALID_STATE", 409, b, path("/confirm"), {
    quoteId: locked.quoteId,
    version: locked.version,
  });
});
test("expired confirmation is refused even with a valid quote", async () => {
  const locked = await action(a, "lock", await pair());
  now += 900000;
  await fails("PAYMENT_EXPIRED", 409, b, path("/confirm"), {
    quoteId: locked.quoteId,
    version: locked.version,
  });
});
test("quote alone works for shoppers, never for an empty guest or another hostel", async () => {
  await ok(b, join(), {});
  const locked = await action(a, "lock", await item(a, "noodles"));
  const payload = { quoteId: locked.quoteId };
  await fails("INVALID_STATE", 409, b, path("/confirm"), payload);
  await fails("NOT_SAME_HOSTEL", 403, outside, path("/confirm"), payload);
  await fails("VALIDATION_ERROR", 400, a, path("/confirm"), {
    version: locked.version,
  });
  expect((await ok(a, path("/confirm"), payload)).canOrder).toBe(true);
});
test("summaries count confirmations without naming who paid", async () => {
  const locked = await action(a, "lock", await pair());
  const summary = async (token) =>
    (await ok(token, "carts?scope=mine")).find((x) => x.id === c.id);
  expect(await summary(b)).toMatchObject({ status: "locked", activeCount: 2, confirmedCount: 0 });
  const paid = await action(b, "confirm", locked);
  await action(a, "confirm", paid);
  for (const token of [a, b]) {
    const s = await summary(token);
    expect(s).toMatchObject({ confirmedCount: 2, activeCount: 2 });
    expect(s).not.toHaveProperty("payments");
    expect(s).not.toHaveProperty("myBill");
  }
});

test("savings are private and count frozen bills only after pickup readiness", async () => {
  const empty = { totalSavedPaise: 0, completedOrders: 0, sharedFeesPaise: 0,
    soloFeesPaise: 0, itemsPaise: 0, recent: [] };
  await app.get("/api/me/savings").expect(401);
  const locked = await action(a, "lock", await pair());
  await action(a, "confirm", locked);
  const ordered = await action(a, "order", await action(b, "confirm", locked));
  expect(await ok(b, "me/savings")).toEqual(empty);
  await action(a, "ready", ordered);
  expect(await ok(outside, "me/savings")).toEqual(empty);
  expect(await ok(b, "me/savings")).toEqual({
    totalSavedPaise: 5950, completedOrders: 1, sharedFeesPaise: 450,
    soloFeesPaise: 6400, itemsPaise: 3000,
    recent: [{ cartId: c.id, title: "Snacks", completedAt: new Date(now).toISOString(),
      itemsPaise: 3000, feePaise: 450, savedPaise: 5950 }],
  });
  expect((await ok(a, "me/savings")).totalSavedPaise).toBe(3450);
});
test("history caps recent rows, preserves lifetime totals and excludes empty hosts", async () => {
  await ok(b, join(), {});
  const locked = await action(a, "lock", await item(b, "noodles"));
  await action(a, "ready", await action(a, "order", await action(b, "confirm", locked)));
  expect((await ok(a, "me/savings")).completedOrders).toBe(0);
  const { hostId, hostelId, members, quote } = await Cart.findOne({id:c.id}).lean();
  await Cart.insertMany(Array.from({ length: 12 }, (_, i) => ({
    hostId, hostelId, members, quote, title: "Trip " + i, inviteCode: "test-" + i,
    status: i === 11 ? "cancelled" : "ready", completedAt: new Date(now + i + 1),
  })));
  const result = await ok(b, "me/savings");
  expect(result.completedOrders).toBe(12);
  expect(result.itemsPaise).toBe(36000);
  expect(result.recent).toHaveLength(10);
  expect(result.recent[0].title).toBe("Trip 10");
});
