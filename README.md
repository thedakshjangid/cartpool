# CartPool

Hostel residents can pool grocery orders to share delivery fees. The demo uses a fictional shop and simulated payments.

**Status** · Project scaffold. The API and interface are pending implementation.

- [Master plan and API contract](CartPool-Master-Plan.md)
- [Example locked cart for Ravi](docs/fixtures/locked-cart.json)
- [Integration discussion](https://github.com/thedakshjangid/cartpool/issues)
- [Test checklist](docs/testing.md) and [Code0 log](docs/code0-log.md)

## Working together

Use feature/api for server/ and feature/ui for client/. Start from the shared main commit. Review the plan and report contract conflicts in the integration issue before changing either side. Keep separate npm lockfiles in the root and each application.

## Local development

Use Node.js 24 and npm. Run `npm run check:fixture` now to verify the example bill without installing packages.

Once both applications have package manifests, run `npm install`, then `npm run setup`. Copy server/.env.example to server/.env and set local values. Run `npm run seed` against a development database, then `npm run dev`. Run `npm test`, `npm run lint` and `npm run build` before integration. These commands delegate to the two applications and require their implementation.
