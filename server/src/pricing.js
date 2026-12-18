const rules = {
  delivery: 3000,
  freeAt: 19900,
  small: 2500,
  smallBelow: 9900,
  handling: 900,
};
function fees(amount, r = rules) {
  if (!amount) return 0;
  return (
    r.handling +
    (amount < r.freeAt ? r.delivery : 0) +
    (amount < r.smallBelow ? r.small : 0)
  );
}
function price({ members, rules: r }) {
  const totals = members.map((m) => ({
    id: m.id,
    itemsPaise: m.items.reduce((sum, p) => sum + p.pricePaise * p.qty, 0),
  }));
  const active = totals
    .filter((m) => m.itemsPaise > 0)
    .map((m) => m.id)
    .sort();
  const subtotalPaise = totals.reduce((sum, m) => sum + m.itemsPaise, 0);
  const feesPaise = fees(subtotalPaise, r),
    n = active.length;
  const bills = totals.map(({ id, itemsPaise }) => {
    const feePaise = itemsPaise
      ? Math.floor(feesPaise / n) + Number(active.indexOf(id) < feesPaise % n)
      : 0;
    const duePaise = itemsPaise + feePaise,
      soloPaise = itemsPaise + fees(itemsPaise, r);
    return {
      id,
      itemsPaise,
      feePaise,
      duePaise,
      soloPaise,
      savedPaise: soloPaise - duePaise,
    };
  });
  return {
    subtotalPaise,
    feesPaise,
    bills,
    activeCount: n,
    remainingPaise: Math.max(0, r.freeAt - subtotalPaise),
  };
}
module.exports = { price, fees, rules };
