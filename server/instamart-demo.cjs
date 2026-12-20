// Offline walkthrough of the Instamart preview. No network, no database.
// Every number below comes from the local stub and is SIMULATED.
const { createStub } = require("./src/providers/instamart/stub");
const { createInstamart } = require("./src/providers/instamart/adapter");
const { rules } = require("./src/pricing");
const rupees = (p) => "₹" + (p / 100).toFixed(2);
async function main() {
  const stub = createStub();
  const im = createInstamart(stub);
  console.log("SIMULATED Instamart data from the offline stub\n");
  const [address] = await im.addresses("hostel-a");
  console.log("Address:", address.label);
  const { products } = await im.search(address.id, "milk");
  for (const p of products)
    for (const k of p.packs)
      console.log(
        `  ${p.name} ${k.label}: ${rupees(k.pricePaise)} (MRP ${rupees(k.mrpPaise)}), max ${k.maxQty}`,
      );
  const lines = [
    {
      productId: "sim-milk",
      name: "Toned milk",
      packId: "sim-milk-1l",
      qty: 2,
    },
    {
      productId: "sim-noodles",
      name: "Instant noodles",
      packId: "sim-noodles-4",
      qty: 1,
    },
  ];
  const quote = await im.quote(address.id, lines, rules);
  console.log(
    `\nFrozen quote ${quote.quoteId}: items ${rupees(quote.subtotalPaise)} + fees ${rupees(quote.feesPaise)} (CartPool estimate) = ${rupees(quote.totalPaise)}`,
  );
  console.log(
    "Recheck before any change:",
    (await im.recheck(quote, rules)).matches ? "matches" : "changed",
  );
  stub.setPrice("sim-milk-1l", 59);
  const after = await im.recheck(quote, rules);
  console.log(
    "After the stub raises 1 l milk to ₹59:",
    after.matches ? "matches" : "QUOTE_CHANGED",
  );
  for (const c of after.changes) console.log("  change:", JSON.stringify(c));
  console.log(
    `  New total ${rupees(after.quote.totalPaise)}: the shopper must confirm again.`,
  );
  const limited = await im.quote(
    "stub-addr-hostel-b",
    [{ ...lines[0], qty: 4 }],
    rules,
  );
  console.log(
    "\nHostel B asks for 4 x 1 l milk:",
    JSON.stringify(limited.issues),
  );
}
main();
