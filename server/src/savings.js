const { Cart } = require("./db");

// Compute from immutable personal quotes. Never expose a participant list.
async function savings(user) {
  const summary = {
    totalSavedPaise: 0, completedOrders: 0, sharedFeesPaise: 0,
    soloFeesPaise: 0, itemsPaise: 0, recent: [],
  };
  const rows = Cart.aggregate([
    { $match: { hostelId: user.hostel.id, status: "ready", "members.id": user.id } },
    { $project: {
      _id: 0, id: 1, title: 1, completedAt: 1,
      bill: { $first: { $filter: {
        input: "$quote.bills", as: "b", cond: { $eq: ["$$b.id", user.id] },
      } } },
    } },
    { $match: { "bill.itemsPaise": { $gt: 0 } } },
    { $sort: { completedAt: -1, id: 1 } },
  ]).cursor();
  for await (const { id, title, completedAt, bill } of rows) {
    const { itemsPaise, feePaise, soloPaise, duePaise } = bill;
    const savedPaise = soloPaise - duePaise;
    summary.completedOrders++;
    summary.itemsPaise += itemsPaise;
    summary.totalSavedPaise += savedPaise;
    summary.sharedFeesPaise += feePaise;
    summary.soloFeesPaise += soloPaise - itemsPaise;
    if (summary.recent.length < 10)
      summary.recent.push({
        cartId: id, title, completedAt: completedAt ?? null, itemsPaise, feePaise, savedPaise,
      });
  }
  return summary;
}
module.exports = { savings };
