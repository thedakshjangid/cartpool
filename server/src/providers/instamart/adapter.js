// Maps Instamart tool results into CartPool shapes and builds a read-only,
// frozen quote. Only read tools are ever called: no cart writes, checkout,
// orders or payments.
const { createHash } = require("node:crypto");
const { fees } = require("../../pricing");
const paise = (rupees) => Math.round(Number(rupees) * 100);
function fail(code, status = 400, message) {
  return Object.assign(Error(message || code), { code, status });
}
function createInstamart(transport) {
  const source = transport.simulated ? "instamart-stub" : "instamart";
  async function call(name, args) {
    const result = await transport.callTool({ name, arguments: args });
    const body = result?.structuredContent;
    if (result?.isError || !body?.success)
      throw fail("PROVIDER_ERROR", 502, body?.error?.message);
    return body.data;
  }
  async function addresses(hostelId) {
    const { addresses: list } = await call("get_addresses", {});
    // The stub tags addresses by hostel. A live integration would list the
    // signed-in host's own saved addresses instead.
    return list
      .filter((a) => !a.hostelId || a.hostelId === hostelId)
      .map(({ id, label }) => ({ id, label }));
  }
  function pack(v) {
    return {
      packId: v.spinId,
      label: v.quantityDescription || v.displayName,
      pricePaise: paise(v.price.offerPrice),
      mrpPaise: paise(v.price.mrp),
      inStock: Boolean(v.isInStockAndAvailable),
      maxQty: v.isInStockAndAvailable ? (v.maxQuantity ?? 10) : 0,
    };
  }
  async function search(addressId, query) {
    const { products } = await call("search_products", { addressId, query });
    return {
      source,
      simulated: transport.simulated,
      addressId,
      products: products.map((p) => ({
        productId: p.productId,
        name: p.displayName,
        brand: p.brand,
        inStock: Boolean(p.inStock && p.isAvail),
        packs: p.variations.map(pack),
      })),
    };
  }
  // lines: [{ productId, name, packId, qty }]. Prices and stock are always
  // read again from the provider, never trusted from the client.
  async function quote(addressId, lines, rules) {
    const found = new Map();
    for (const name of new Set(lines.map((l) => l.name))) {
      const { products } = await search(addressId, name);
      for (const p of products)
        for (const k of p.packs)
          found.set(p.productId + ":" + k.packId, { ...k, name: p.name });
    }
    const issues = [];
    // Keep original lines for rechecks, but apply the stock cap once per pack.
    const requested = new Map();
    const quoted = lines.map(({ productId, name, packId, qty }) => {
      const k = found.get(productId + ":" + packId);
      if (!k || !k.inStock) {
        issues.push({ packId, code: "OUT_OF_STOCK" });
        return { productId, packId, name, qty, unitPaise: 0, linePaise: 0 };
      }
      const previous = requested.get(k) ?? 0;
      requested.set(k, previous + qty);
      if (previous <= k.maxQty && previous + qty > k.maxQty)
        issues.push({ packId, code: "STOCK_LIMIT", maxQty: k.maxQty });
      return {
        productId,
        packId,
        name: k.name,
        pack: k.label,
        qty,
        unitPaise: k.pricePaise,
        linePaise: k.pricePaise * qty,
      };
    });
    const subtotalPaise = quoted.reduce((s, l) => s + l.linePaise, 0);
    const feesPaise = fees(subtotalPaise, rules);
    const canonical = JSON.stringify({
      addressId,
      lines: quoted
        .map((l) => [l.productId, l.packId, l.qty, l.unitPaise])
        .sort(),
      feesPaise,
    });
    return {
      quoteId: createHash("sha256")
        .update(canonical)
        .digest("hex")
        .slice(0, 24),
      source,
      simulated: transport.simulated,
      // Instamart's real fees are only known from the live cart, so fees here
      // are CartPool's own estimate and are labelled as such.
      feesSource: "cartpool-estimate",
      addressId,
      lines: quoted,
      subtotalPaise,
      feesPaise,
      totalPaise: subtotalPaise + feesPaise,
      issues,
      ok: issues.length === 0 && quoted.length > 0,
    };
  }
  // Re-quotes and compares with the frozen quote. Any difference means the
  // shopper must see the new numbers and confirm again.
  async function recheck(frozen, rules) {
    const lines = frozen.lines.map(({ productId, name, packId, qty }) => ({
      productId,
      name,
      packId,
      qty,
    }));
    const fresh = await quote(frozen.addressId, lines, rules);
    const changes = fresh.lines.flatMap((l, i) => {
      const old = frozen.lines[i];
      return l.unitPaise === old.unitPaise
        ? []
        : [
            {
              packId: l.packId,
              field: "unitPaise",
              from: old.unitPaise,
              to: l.unitPaise,
            },
          ];
    });
    if (fresh.feesPaise !== frozen.feesPaise)
      changes.push({
        field: "feesPaise",
        from: frozen.feesPaise,
        to: fresh.feesPaise,
      });
    for (const issue of fresh.issues)
      changes.push({ field: "stock", ...issue });
    return {
      matches: fresh.quoteId === frozen.quoteId && fresh.ok,
      changes,
      quote: fresh,
    };
  }
  return { source, addresses, search, quote, recheck };
}
module.exports = { createInstamart, fail };
