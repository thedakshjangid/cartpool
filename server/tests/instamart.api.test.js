const { test, before, after } = require("node:test");
const { expect } = require("expect");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server-core");
const { createApp } = require("../src/app");
const { seed } = require("../src/db");
const { createStub } = require("../src/providers/instamart/stub");
const { createInstamart } = require("../src/providers/instamart/adapter");
let db, on, off, stub, asha, sana;
const login = async (app, name) =>
  (
    await app
      .post("/api/auth/login")
      .send({ email: name + "@example.test", password: "CartPoolDemo1!" })
  ).body.data.token;
const as = (app, token, path, body) =>
  app[body ? "post" : "get"]("/api/" + path)
    .set("Authorization", "Bearer " + token)
    .send(body);
before(async () => {
  db = await MongoMemoryServer.create({
    instance: { args: ["--nounixsocket"] },
  });
  await mongoose.connect(db.getUri());
  await seed();
  stub = createStub();
  on = request(createApp("t", undefined, { instamart: createInstamart(stub) }));
  off = request(createApp("t"));
  [asha, sana] = await Promise.all([login(on, "asha"), login(on, "sana")]);
});
after(async () => {
  await mongoose.disconnect();
  await db?.stop();
});
const lines = [
  { productId: "sim-milk", name: "Toned milk", packId: "sim-milk-1l", qty: 2 },
];
const A = "stub-addr-hostel-a";
test("flag off: QuickMart only and no Instamart routes", async () => {
  const p = await as(off, asha, "providers");
  expect(p.body.data).toMatchObject({
    default: "quickmart",
    available: ["quickmart"],
  });
  expect((await as(off, asha, "instamart/addresses")).status).toBe(404);
  expect((await as(off, asha, "products")).body.data).toHaveLength(10);
});
test("flag on: still requires login", async () => {
  expect((await on.get("/api/instamart/addresses")).status).toBe(401);
});
test("search is scoped to the shopper's hostel address", async () => {
  const s = await as(on, asha, "instamart/search?addressId=" + A + "&q=milk");
  expect(s.body.data).toMatchObject({
    simulated: true,
    source: "instamart-stub",
  });
  const other = await as(
    on,
    sana,
    "instamart/search?addressId=" + A + "&q=milk",
  );
  expect([other.status, other.body.error.code]).toEqual([
    404,
    "ADDRESS_NOT_FOUND",
  ]);
});
test("frozen quote passes recheck, then needs re-confirmation after a change", async () => {
  const q = (await as(on, asha, "instamart/quotes", { addressId: A, lines }))
    .body.data;
  expect(q).toMatchObject({ ok: true, totalPaise: 15300, simulated: true });
  const same = await as(
    on,
    asha,
    "instamart/quotes/" + q.quoteId + "/check",
    {},
  );
  expect([same.status, same.body.data.matches]).toEqual([200, true]);
  stub.setPrice("sim-milk-1l", 59);
  const changed = await as(
    on,
    asha,
    "instamart/quotes/" + q.quoteId + "/check",
    {},
  );
  expect([changed.status, changed.body.error.code]).toEqual([
    409,
    "QUOTE_CHANGED",
  ]);
  expect(changed.body.data.quote.totalPaise).toBe(15700);
  // The old quote is gone, so the shopper must confirm the new one.
  const again = await as(
    on,
    asha,
    "instamart/quotes/" + q.quoteId + "/check",
    {},
  );
  expect(again.status).toBe(410);
  const other = await as(
    on,
    sana,
    "instamart/quotes/" + changed.body.data.quote.quoteId + "/check",
    {},
  );
  expect(other.status).toBe(410);
});
test("invalid input is rejected", async () => {
  const r = await as(on, asha, "instamart/quotes", {
    addressId: A,
    lines: [{ ...lines[0], qty: 0 }],
  });
  expect(r.body.error.code).toBe("VALIDATION_ERROR");
});
