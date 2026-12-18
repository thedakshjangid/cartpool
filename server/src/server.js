require("dotenv").config();
const mongoose = require("mongoose");
const { createApp } = require("./app");
async function start() {
  const { MONGODB_URI, JWT_SECRET, PORT = 5000 } = process.env;
  if (!MONGODB_URI || !JWT_SECRET)
    throw Error("Set MONGODB_URI and JWT_SECRET in server/.env");
  const app = createApp(JWT_SECRET);
  await mongoose.connect(MONGODB_URI);
  app.listen(Number(PORT), () => console.log("CartPool API on port", PORT));
}
start().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
