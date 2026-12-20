const { createStub } = require("../src/providers/instamart/stub");
const { createInstamart } = require("../src/providers/instamart/adapter");
const { providersFromEnv } = require("../src/providers");
const { rules } = require("../src/pricing");
const A = "stub-addr-hostel-a",
  B = "stub-addr-hostel-b";
let stub, im;
beforeEach(() => {
  stub = createStub();
  im = createInstamart(stub);
});
const milk = (qty, packId = "sim-milk-1l") => ({
  productId: "sim-milk",
  name: "Toned milk",
  packId,
  qty,
});
test("flag is off by default and only the stub transport exists", () => {
  expect(providersFromEnv({}).instamart).toBeNull();
  expect(providersFromEnv({ INSTAMART_ENABLED: "true" }).instamart.source).toBe(
    "instamart-stub",
  );
  expect(() =>
    providersFromEnv({
      INSTAMART_ENABLED: "true",
      INSTAMART_TRANSPORT: "live",
    }),
  ).toThrow(/only the offline stub/);
});
test("addresses are scoped to the shopper's hostel", async () => {
  expect((await im.addresses("hostel-a")).map((a) => a.id)).toEqual([A]);
});
test("search maps packs, prices in paise and per-address stock", async () => {
  const a = await im.search(A, "milk");
  expect(a.simulated).toBe(true);
  expect(a.products[0].packs).toEqual([
    {
      packId: "sim-milk-500",
      label: "500 ml",
      pricePaise: 2900,
      mrpPaise: 3000,
      inStock: true,
      maxQty: 4,
    },
    {
      packId: "sim-milk-1l",
      label: "1 l",
      pricePaise: 5700,
      mrpPaise: 6000,
      inStock: true,
      maxQty: 4,
    },
  ]);
  const b = await im.search(B, "milk");
  expect(b.products[0].packs[0]).toMatchObject({ inStock: false, maxQty: 0 });
  expect(b.products[0].packs[1].maxQty).toBe(3);
});
test("quote totals lines and estimated fees", async () => {
  const q = await im.quote(A, [milk(2)], rules);
  expect(q).toMatchObject({
    ok: true,
    subtotalPaise: 11400,
    feesPaise: 3900,
    totalPaise: 15300,
    feesSource: "cartpool-estimate",
    simulated: true,
  });
});
test("stock limits and missing stock block the quote", async () => {
  const limited = await im.quote(B, [milk(4)], rules);
  expect(limited.ok).toBe(false);
  expect(limited.issues).toEqual([
    { packId: "sim-milk-1l", code: "STOCK_LIMIT", maxQty: 3 },
  ]);
  const gone = await im.quote(B, [milk(1, "sim-milk-500")], rules);
  expect(gone.issues[0].code).toBe("OUT_OF_STOCK");
});
test("recheck matches until a price changes", async () => {
  const q = await im.quote(A, [milk(2)], rules);
  expect((await im.recheck(q, rules)).matches).toBe(true);
  stub.setPrice("sim-milk-1l", 59);
  const r = await im.recheck(q, rules);
  expect(r.matches).toBe(false);
  expect(r.changes[0]).toEqual({
    packId: "sim-milk-1l",
    field: "unitPaise",
    from: 5700,
    to: 5900,
  });
  expect(r.quote.quoteId).not.toBe(q.quoteId);
});
test("recheck flags stock that ran out after freezing", async () => {
  const q = await im.quote(A, [milk(2)], rules);
  stub.setStock(A, "sim-milk-1l", 1);
  const r = await im.recheck(q, rules);
  expect(r.matches).toBe(false);
  expect(r.changes).toContainEqual({
    field: "stock",
    packId: "sim-milk-1l",
    code: "STOCK_LIMIT",
    maxQty: 1,
  });
});
test("write, checkout and payment tools are not callable", async () => {
  for (const name of [
    "update_cart",
    "checkout",
    "confirm_order",
    "get_payment_options",
  ]) {
    const r = await stub.callTool({ name, arguments: {} });
    expect(r.isError).toBe(true);
  }
});

test("stock limit applies across repeated lines of the same pack", async () => {
  const q = await im.quote(A, [milk(4), milk(4)], rules);
  expect(q.ok).toBe(false);
  expect(q.issues).toContainEqual({ packId: "sim-milk-1l", code: "STOCK_LIMIT", maxQty: 4 });
  expect((await im.quote(A, [milk(2), milk(2)], rules)).ok).toBe(true);
  expect((await im.quote(A, [milk(4), milk(4, "sim-milk-500")], rules)).ok).toBe(true);
});
test("recheck respects a lower combined stock limit across split lines", async () => {
  const frozen = await im.quote(A, [milk(2), milk(2)], rules);
  stub.setStock(A, "sim-milk-1l", 3);
  const checked = await im.recheck(frozen, rules);
  expect(checked.matches).toBe(false);
  expect(checked.quote.issues).toContainEqual({ packId: "sim-milk-1l", code: "STOCK_LIMIT", maxQty: 3 });
});
