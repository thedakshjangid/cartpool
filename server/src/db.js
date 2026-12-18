const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");
const { rules } = require("./pricing");
const bcrypt = require("bcryptjs");
const model = (name, fields, indexes = []) => {
  const schema = new mongoose.Schema(
    { id: { type: String, unique: true, default: randomUUID }, ...fields },
    { id: false, versionKey: false },
  );
  for (const index of indexes) schema.index(index);
  return mongoose.model(name, schema);
};
const User = model("User", {
  email: { type: String, unique: true },
  name: String,
  hostel: Object,
  passwordHash: { type: String, select: false },
});
const Product = model("Product", {
  name: String,
  unit: String,
  category: String,
  pricePaise: Number,
});
const Platform = model("Platform", { rules: Object });
const Cart = model(
  "Cart",
  {
    hostId: String,
    hostName: String,
    hostelId: String,
    title: String,
    pickup: String,
    inviteCode: { type: String, unique: true },
    status: { type: String, default: "open" },
    deadline: Date,
    completedAt: Date,
    paymentDeadline: { type: Date, default: null },
    rules: Object,
    version: { type: Number, default: 0 },
    members: [Object],
    quote: Object,
    quoteId: String,
    confirmed: [String],
    expired: Boolean,
    cancelReason: { type: String, enum: ["empty", "unpaid", "host"] },
  },
  [{ hostelId: 1, status: 1, deadline: 1 }, { "members.id": 1 }],
);
function hostel(code) {
  return { id: "hostel-" + code.toLowerCase(), code, name: "Hostel " + code };
}
async function seed() {
  await Platform.updateOne(
    { id: "quickmart" },
    { $set: { rules } },
    { upsert: true },
  );
  const products = [
    ["grocery-pack", "Grocery pack", 169, "Staples"],
    ["noodles", "Noodles", 30, "Snacks"],
    ["milk", "Milk", 35, "Dairy", "500 ml"],
    ["bread", "Bread", 40, "Bakery"],
    ["eggs", "Eggs", 48, "Staples", "6 pcs"],
    ["rice", "Rice", 80, "Staples", "1 kg"],
    ["apples", "Apples", 99, "Fruit", "500 g"],
    ["bananas", "Bananas", 50, "Fruit", "6 pcs"],
    ["biscuits", "Biscuits", 20, "Snacks"],
    ["curd", "Curd", 60, "Dairy", "500 g"],
  ];
  for (const [id, name, rupees, category, unit = "1 pack"] of products)
    await Product.updateOne(
      { id },
      { $set: { name, category, unit, pricePaise: rupees * 100 } },
      { upsert: true },
    );
  for (const [name, code] of [
    ["Asha", "A"],
    ["Ravi", "A"],
    ["Sana", "B"],
  ]) {
    const email = name.toLowerCase() + "@example.test";
    await User.updateOne(
      { email },
      {
        $setOnInsert: {
          name,
          hostel: hostel(code),
          passwordHash: await bcrypt.hash("CartPoolDemo1!", 10),
        },
      },
      { upsert: true },
    );
  }
}
module.exports = { User, Product, Platform, Cart, hostel, seed };
