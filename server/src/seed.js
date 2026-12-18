require("dotenv").config();
const mongoose = require("mongoose");
const { seed } = require("./db");
async function run() {
  if (process.env.NODE_ENV === "production")
    throw Error("Demo seed disabled in production");
  await mongoose.connect(process.env.MONGODB_URI);
  await seed();
  console.log("Demo accounts and catalogue ready");
}
run()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
