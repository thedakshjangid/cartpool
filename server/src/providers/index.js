// Catalogue providers. QuickMart (the seeded simulated catalogue) is always
// the default. Instamart is an opt-in preview behind INSTAMART_ENABLED and,
// until Swiggy grants staging access, only runs against the offline stub.
const { createInstamart } = require("./instamart/adapter");
const { createStub } = require("./instamart/stub");
function providersFromEnv(env = process.env) {
  if (env.INSTAMART_ENABLED !== "true") return { instamart: null };
  const transport = env.INSTAMART_TRANSPORT || "stub";
  if (transport !== "stub")
    throw Error(
      "INSTAMART_TRANSPORT=" +
        transport +
        " is not available: only the offline stub is implemented until staging access is approved",
    );
  return { instamart: createInstamart(createStub()) };
}
module.exports = { providersFromEnv };
