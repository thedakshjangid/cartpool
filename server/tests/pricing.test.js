const { rules, price, fees } = require("../src/pricing");

test.each([
  [0, 0],
  [9899, 6400],
  [9900, 3900],
  [19899, 3900],
  [19900, 900],
])("fees for %i", (n, f) => expect(fees(n)).toBe(f));
test("integer paise conservation and empty host", () => {
  const members = Array.from({ length: 7 }, (_, i) => ({
    id: String(i),
    items: [{ pricePaise: 4000, qty: 1 }],
  }));
  members.push({ id: "host", items: [] });
  expect(price({ members, rules }).bills.map((b) => b.feePaise)).toEqual([
    129, 129, 129, 129, 128, 128, 128, 0,
  ]);
  for (let i = 0; i < 200; i++) {
    members.forEach(
      (m, j) =>
        (m.items = [
          { qty: (i + j) % 5, pricePaise: 1 + ((i * 541 + j * 71) % 19900) },
        ]),
    );
    const { bills, subtotalPaise, feesPaise } = price({ members, rules });
    expect(bills.every((b) => b.savedPaise >= 0)).toBe(true);
    expect(bills.reduce((s, b) => s + b.duePaise, 0)).toBe(
      subtotalPaise + feesPaise,
    );
  }
});
