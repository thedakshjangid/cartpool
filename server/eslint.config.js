module.exports = [
  {
    languageOptions: {
      sourceType: "commonjs",
      globals: Object.fromEntries(
        "console process Buffer describe test expect beforeAll afterAll beforeEach jest"
          .split(" ")
          .map((k) => [k, "readonly"]),
      ),
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": "error",
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      eqeqeq: "error",
    },
  },
];
