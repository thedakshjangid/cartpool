// Mock-only copy of the v1.1 fee table (section 4 of the master plan) so the
// UI can be demoed before the API exists. The real numbers always come from
// the server; the UI never computes bills itself.
export function feesFor(subtotalPaise) {
  if (subtotalPaise <= 0) return 0;
  if (subtotalPaise < 9900) return 3000 + 2500 + 900;
  if (subtotalPaise < 19900) return 3000 + 900;
  return 900;
}

export function splitFees(feesPaise, userIds) {
  const ids = [...userIds].sort();
  if (ids.length === 0) return {};
  const base = Math.floor(feesPaise / ids.length);
  let extra = feesPaise - base * ids.length;
  const out = {};
  for (const id of ids) {
    out[id] = base + (extra > 0 ? 1 : 0);
    if (extra > 0) extra -= 1;
  }
  return out;
}

export function billsFor(participants) {
  const lineTotal = (p) => p.items.reduce((s, i) => s + i.qty * i.pricePaise, 0);
  const active = participants.filter((p) => lineTotal(p) > 0);
  const subtotalPaise = active.reduce((s, p) => s + lineTotal(p), 0);
  const feesPaise = feesFor(subtotalPaise);
  const shares = splitFees(feesPaise, active.map((p) => p.userId));
  const bills = {};
  for (const p of participants) {
    const itemsPaise = lineTotal(p);
    const feePaise = shares[p.userId] || 0;
    const soloPaise = itemsPaise + feesFor(itemsPaise);
    bills[p.userId] = { itemsPaise, feePaise, duePaise: itemsPaise + feePaise, soloPaise, savedPaise: soloPaise - itemsPaise - feePaise };
  }
  return { subtotalPaise, feesPaise, activeIds: active.map((p) => p.userId), bills };
}
