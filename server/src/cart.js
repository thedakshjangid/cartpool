const { price } = require("./pricing");
function check(ok, code, status = 409) {
  if (!ok)
    throw Object.assign(new Error(code.replaceAll("_", " ").toLowerCase()), {
      code,
      status,
    });
}
const settled = (c) => !!c.quote && c.quote.activeCount === c.confirmed.length;
function lock(c, at) {
  const quote = price(c);
  if (!quote.activeCount) return { status: "cancelled", cancelReason: "empty" };
  return {
    status: "locked",
    quote,
    quoteId: c.id + "-" + (c.version + 1),
    paymentDeadline: new Date(+at + 900000),
  };
}
// A dormant server may cross both deadlines. Anchor the payment window to the effective lock.
function expiry(c, now) {
  if (c.status === "open" && c.deadline <= now) return lock(c, c.deadline);
  if (c.status === "locked" && c.paymentDeadline <= now && !settled(c))
    return {
      status: "cancelled",
      confirmed: [],
      expired: true,
      cancelReason: "unpaid",
    };
}
function transition(c, userId, action, input, now) {
  const host = c.hostId === userId;
  if (!["leave", "confirm"].includes(action)) check(host, "HOST_ONLY", 403);
  if (action === "confirm") {
    check(!c.expired, "PAYMENT_EXPIRED");
    check(input.quoteId === c.quoteId, "QUOTE_MISMATCH");
    if (c.confirmed.includes(userId)) return null;
  }
  check(c.version === input.version, "STALE_VERSION");
  const requireState = (s) =>
    check(c.status === s, s === "open" ? "CART_LOCKED" : "INVALID_STATE");
  switch (action) {
    case "leave":
      requireState("open");
      check(!host, "HOST_CANNOT_LEAVE");
      return { members: c.members.filter((m) => m.id !== userId) };
    case "lock":
      requireState("open");
      check(price(c).activeCount, "CART_EMPTY");
      return lock(c, now);
    case "confirm":
      requireState("locked");
      check(
        c.quote.bills.some((b) => b.id === userId && b.duePaise),
        "INVALID_STATE",
      );
      return { confirmed: [...c.confirmed, userId] };
    case "order":
      requireState("locked");
      check(settled(c), "UNSETTLED_PARTICIPANTS");
      return { status: "ordered" };
    case "ready":
      requireState("ordered");
      return { status: "ready" };
    case "cancel":
      check(["open", "locked"].includes(c.status), "INVALID_STATE");
      return { status: "cancelled", confirmed: [], cancelReason: "host" };
    default:
      check(false, "INVALID_STATE");
  }
}
function view(c, id, now, summary = false) {
  const {
    id: cartId,
    title,
    pickup,
    hostName,
    status,
    deadline,
    paymentDeadline,
    inviteCode,
    version,
  } = c;
  const { bills, ...amounts } = c.quote || price(c);
  const isHost = id === c.hostId;
  const result = {
    id: cartId,
    title,
    pickup,
    hostName,
    isHost,
    status,
    deadline,
    paymentDeadline,
    participantCount: c.members.length,
    inviteCode,
    version,
    serverNow: now,
    ...amounts,
  };
  if (status === "cancelled") {
    // Earlier carts only recorded payment expiry. Never guess who cancelled.
    if (c.cancelReason) result.cancelReason = c.cancelReason;
    else if (c.expired) result.cancelReason = "unpaid";
  }
  if (summary) return result;
  const member = c.members.find((m) => m.id === id);
  const myBill = {
    ...bills.find((b) => b.id === id),
    confirmed: c.confirmed.includes(id),
  };
  delete myBill.id;
  Object.assign(result, {
    myItems: member.items,
    myBill,
    quoteId: c.quoteId ?? null,
    confirmedCount: c.confirmed.length,
    canOrder: isHost && status === "locked" && settled(c),
  });
  if (isHost) {
    const lines = new Map();
    for (const { items } of c.members)
      for (const { productId, name, qty } of items) {
        lines.set(productId, {
          productId,
          name,
          qty: qty + (lines.get(productId)?.qty || 0),
        });
      }
    result.shoppingList = [...lines.values()];
    result.payments = bills
      .filter((b) => b.duePaise)
      .map((b) => ({
        userId: b.id,
        name: c.members.find((m) => m.id === b.id).name,
        duePaise: b.duePaise,
        confirmed: c.confirmed.includes(b.id),
      }));
  }
  return result;
}
module.exports = { check, expiry, transition, view };
