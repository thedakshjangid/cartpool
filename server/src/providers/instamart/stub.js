// Offline stand-in for the Instamart MCP server. It answers the same tool
// names with the same response envelope as the public reference
// (structuredContent.data, variations with spinId, price.offerPrice and
// maxQuantity), but every product, price and stock level here is made up.
// Nothing in this file talks to Swiggy.
const addresses = [
  {
    id: "stub-addr-hostel-a",
    hostelId: "hostel-a",
    label: "Hostel A gate (simulated)",
  },
  {
    id: "stub-addr-hostel-b",
    hostelId: "hostel-b",
    label: "Hostel B gate (simulated)",
  },
];
// [productId, name, brand, [spinId, pack, mrp, offer, maxQty, stockA, stockB]]
const catalogue = [
  [
    "sim-milk",
    "Toned milk",
    "Demo Dairy",
    [
      ["sim-milk-500", "500 ml", 30, 29, 4, 12, 0],
      ["sim-milk-1l", "1 l", 60, 57, 4, 6, 3],
    ],
  ],
  [
    "sim-bread",
    "Whole wheat bread",
    "Demo Bakery",
    [["sim-bread-400", "400 g", 50, 45, 3, 8, 8]],
  ],
  [
    "sim-noodles",
    "Instant noodles",
    "Demo Foods",
    [
      ["sim-noodles-1", "1 pack", 15, 14, 10, 40, 40],
      ["sim-noodles-4", "4 pack", 60, 52, 5, 10, 2],
    ],
  ],
  [
    "sim-eggs",
    "Eggs",
    "Demo Farms",
    [
      ["sim-eggs-6", "6 pcs", 54, 48, 3, 5, 5],
      ["sim-eggs-12", "12 pcs", 105, 92, 2, 2, 0],
    ],
  ],
  [
    "sim-rice",
    "Basmati rice",
    "Demo Grains",
    [["sim-rice-1kg", "1 kg", 140, 119, 2, 4, 4]],
  ],
  [
    "sim-bananas",
    "Bananas",
    "Fresh produce",
    [["sim-bananas-6", "6 pcs", 55, 49, 3, 0, 9]],
  ],
];
function createStub() {
  // Per-address stock and price overrides let tests and the demo script
  // simulate a price or stock change after a quote was frozen.
  const stock = new Map(),
    prices = new Map();
  for (const [, , , packs] of catalogue)
    for (const [spinId, , , offer, , a, b] of packs) {
      stock.set("stub-addr-hostel-a:" + spinId, a);
      stock.set("stub-addr-hostel-b:" + spinId, b);
      prices.set(spinId, offer);
    }
  const ok = (data) => ({ structuredContent: { success: true, data } });
  const fail = (message) => ({
    isError: true,
    structuredContent: { success: false, error: { message } },
  });
  function variation(addressId, [spinId, pack, mrp, , maxQuantity], brand) {
    const left = stock.get(addressId + ":" + spinId) ?? 0;
    return {
      spinId,
      skuId: spinId,
      quantityDescription: pack,
      displayName: pack,
      brandName: brand,
      price: { mrp, offerPrice: prices.get(spinId) },
      isInStockAndAvailable: left > 0,
      maxQuantity: Math.min(maxQuantity, left),
      maxQuantityMessage: left
        ? `Only ${Math.min(maxQuantity, left)} allowed`
        : "Out of stock",
    };
  }
  const tools = {
    get_addresses: () =>
      ok({ addresses, pagination: { hasMore: false, nextOffset: null } }),
    search_products({ query, addressId, offset = 0 }) {
      if (!query || !String(query).trim()) return fail("query is required");
      if (!addresses.some((a) => a.id === addressId))
        return fail("Unknown addressId");
      const q = String(query).trim().toLowerCase();
      const products = catalogue
        .filter(([id, name, brand]) =>
          [id, name, brand].some((s) => s.toLowerCase().includes(q)),
        )
        .slice(offset, offset + 10)
        .map(([productId, displayName, brand, packs]) => {
          const variations = packs.map((p) => variation(addressId, p, brand));
          const inStock = variations.some((v) => v.isInStockAndAvailable);
          return {
            productId,
            parentProductId: productId,
            displayName,
            brand,
            inStock,
            isAvail: inStock,
            variations,
          };
        });
      return ok({ products, nextOffset: String(offset + products.length) });
    },
  };
  return {
    simulated: true,
    async callTool({ name, arguments: args = {} }) {
      const tool = tools[name];
      // Cart writes, checkout, payment and order tools are deliberately absent.
      if (!tool)
        return fail(`Tool ${name} is not available in the offline stub`);
      return tool(args);
    },
    setStock: (addressId, spinId, qty) =>
      stock.set(addressId + ":" + spinId, qty),
    setPrice: (spinId, rupees) => prices.set(spinId, rupees),
  };
}
module.exports = { createStub };
