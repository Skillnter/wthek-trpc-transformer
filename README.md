# Official @wthek Extension – tRPC Transformer for `http-error-kit`

**Seamless Bidirectional tRPC & `http-error-kit` Error Mapping with @wthek**

_Built for applications powered by [http-error-kit][http-error-kit], this transformer sends kit errors from tRPC procedures with the right code and HTTP status, and turns `TRPCError`s back into kit errors._

> 💡 What the HEK?! Tired of manually converting between `TRPCError` codes and HTTP status codes? `@wthek/trpc-transformer` has got you covered!

<!-- Package, Size & License -->

[![npm version](https://img.shields.io/npm/v/%40wthek%2Ftrpc-transformer?color=brightgreen)](https://www.npmjs.com/package/@wthek/trpc-transformer)
![npm](https://img.shields.io/npm/dy/%40wthek%2Ftrpc-transformer)
[![Bundle Size](https://img.shields.io/bundlejs/size/@wthek/trpc-transformer)](https://bundlejs.com/?q=@wthek/trpc-transformer)
[![Dependencies](https://img.shields.io/badge/dependencies-1-brightgreen.svg)](https://www.npmjs.com/package/@wthek/trpc-transformer)
[![GitHub license](https://img.shields.io/github/license/Skillnter/wthek-trpc-transformer?color=brightgreen)](LICENSE)<!-- Package, Size & License --><!-- CI, Quality & Security -->
![GitHub Workflow Status](https://img.shields.io/github/actions/workflow/status/Skillnter/wthek-trpc-transformer/main.yml)
[![Codacy Badge](https://app.codacy.com/project/badge/Coverage/caad41a365db414c99e95eadd440c42c)](https://app.codacy.com/gh/Skillnter/wthek-trpc-transformer/dashboard?utm_source=gh&utm_medium=referral&utm_content=&utm_campaign=Badge_coverage)
[![Codacy Badge](https://app.codacy.com/project/badge/Grade/caad41a365db414c99e95eadd440c42c)](https://app.codacy.com/gh/Skillnter/wthek-trpc-transformer/dashboard?utm_source=gh&utm_medium=referral&utm_content=&utm_campaign=Badge_grade)
[![Socket Badge](https://socket.dev/api/badge/npm/package/@wthek/trpc-transformer/)](https://socket.dev/npm/package/@wthek/trpc-transformer/overview/)
[![Known Vulnerabilities](https://snyk.io/test/npm/@wthek/trpc-transformer/badge.svg)](https://snyk.io/test/npm/@wthek/trpc-transformer)
[![GitHub Issues](https://img.shields.io/github/issues/Skillnter/wthek-trpc-transformer)](https://github.com/Skillnter/wthek-trpc-transformer/issues)<!-- CI, Quality & Security -->
---

<!-- Runtimes & Compatibility -->

![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-000000?logo=bun&logoColor=white)
![Deno](https://img.shields.io/badge/Deno-000000?logo=deno&logoColor=white)
![Node Agnostic](https://img.shields.io/badge/Runtime-Node--Agnostic-22c55e)<!-- Runtimes & Compatibility --><!-- Specs, Types & Docs -->
![NPM Type Definitions](https://img.shields.io/npm/types/%40wthek%2Ftrpc-transformer)
![RFC 9457](https://img.shields.io/badge/RFC%209457-Problem%20Details-6366f1)
[![Docs](https://img.shields.io/badge/Docs-wthek.dev-0ea5e9)](https://skillnter.github.io/wthek-dev/)<!-- Specs, Types & Docs --><!-- Sponsorship & Funding -->
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-121013?logo=github&logoColor=white)](https://skillnter.github.io/wthek-trpc-transformer/)
[![Github Sponsors](https://img.shields.io/badge/GitHub%20Sponsors-30363D?&logo=GitHub-Sponsors&logoColor=EA4AAA)](https://github.com/sponsors/Skillnter)
[![Open Collective](https://img.shields.io/badge/Open%20Collective-3385FF?logo=open-collective&logoColor=white)](https://opencollective.com/skillnter)
[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?&logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/skillnter)
[![Patreon](https://img.shields.io/badge/Patreon-F96854?logo=patreon&logoColor=white)](https://www.patreon.com/skillnter)
[![PayPal](https://img.shields.io/badge/PayPal-003087?logo=paypal&logoColor=fff)](https://www.paypal.me/skillnte)<!-- Sponsorship & Funding -->

## Features

- **Official `http-error-kit` Extension** – Error mapping between `http-error-kit` and tRPC v10 and v11.
- **One `errorFormatter`** – `createKitErrorFormatter()` sends every kit error with its exact HTTP status, tRPC code, JSON-RPC code and message, for every procedure.
- **Unknown errors masked** – With `handleUnknownErrors`, other errors your procedures throw reach the client as "Internal Server Error", without their message or stack. tRPC itself sends their message as it is.
- **All tRPC v11 codes** – including `PAYMENT_REQUIRED` (402), `UNSUPPORTED_MEDIA_TYPE` (415) and `PRECONDITION_REQUIRED` (428).
- **tRPC v10 support** – `trpcVersion: 10` uses only codes v10 knows, typed for v10's `TRPCError`.
- **Back to kit errors** – `fromTRPCError` / `KitTRPCTransformer` turn a `TRPCError` (from `createCaller`, for example) into a kit error for your HTTP routes.

## Table of Content

- [Installation](#installation)
- [Usage](#usage)
- [Code Mapping](#code-mapping)
- [Migrating from 1.x](#migrating-from-1x)
- [AI Agent Integration](#ai-agent-integration)
- [Explore More WTHek Extensions](#explore-more-wthek-extensions)
- [People](#people)
- [Donations](#donations)
- [License](#license)

## Installation

```console
npm install @wthek/trpc-transformer http-error-kit
```

> **Peer dependencies:** install `http-error-kit` 2.x next to this package, as above. Your app and this package then share one copy of the kit, including its formatter configuration. `@trpc/server` 10.45+ or 11.6+ is an optional peer (11.6 is the first 11.x that knows `PAYMENT_REQUIRED` and `PRECONDITION_REQUIRED`): this package does not import it, so it also works where only tRPC errors are handled.

## Usage

### 1. Send kit errors from every procedure (`errorFormatter`)

Throw `http-error-kit` errors in your procedures. tRPC wraps them in a `TRPCError` with the kit error as `cause`; the formatter turns that back into the right code, message and HTTP status:

```typescript
import { initTRPC } from "@trpc/server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { NotFoundError } from "http-error-kit";
import {
  createKitErrorFormatter,
  toTRPCErrorShape,
} from "@wthek/trpc-transformer";

const t = initTRPC.create({
  errorFormatter: createKitErrorFormatter({ handleUnknownErrors: true }),
});

const appRouter = t.router({
  user: t.procedure.query(async () => {
    throw new NotFoundError("User missing"); // HTTP 404, code NOT_FOUND
  }),
});

// Optional: send headers such as WWW-Authenticate or Retry-After
fetchRequestHandler({
  endpoint: "/trpc",
  req,
  router: appRouter,
  responseMeta({ errors }) {
    const kit = toTRPCErrorShape(errors[0]?.cause);
    return kit ? { headers: kit.headers } : {};
  },
});
```

tRPC uses `data.httpStatus` as the response status, so the client gets the kit error's exact status (also for statuses with no tRPC code of their own, such as `410`). The JSON-RPC `code` matches the tRPC code (`-32004` for `NOT_FOUND`).

| Option                | Type       | Default | Description                                                                                                                                                                                                                                                                                                                       |
| --------------------- | ---------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `handleUnknownErrors` | `boolean`  | `false` | Also convert errors your procedures throw that are not kit errors, so their text never reaches the client: a `4xx` `status` or `statusCode` is kept (with its message only when `expose` is set), anything else becomes `INTERNAL_SERVER_ERROR` "Internal Server Error". The stack tRPC adds in development is left out for them. |
| `trpcVersion`         | `10 \| 11` | `11`    | See [tRPC v10](#3-trpc-v10-trpcversion-10).                                                                                                                                                                                                                                                                                       |

Without `handleUnknownErrors`, other errors are left to tRPC, which sends their message as it is (`throw new Error("db password=…")` reaches the client), also in production. A `TRPCError` you throw yourself, input validation errors and tRPC's own errors are always left as tRPC built them.

To write the formatter yourself, use `toTRPCErrorShape(error.cause)` (below) and set `message`, `data.code` and `data.httpStatus` from it.

### 2. Build a `TRPCError` yourself (`toTRPCErrorShape`)

```typescript
import { TRPCError } from "@trpc/server";
import { toTRPCErrorShape } from "@wthek/trpc-transformer";

const shape = toTRPCErrorShape(error);
if (shape) {
  throw new TRPCError({
    code: shape.code,
    message: shape.message,
    cause: error,
  });
}
```

`toTRPCErrorShape` returns `{ code, message, httpStatus, headers, kitError }` for a `KitHttpError` or `KitGeneralError`, and `null` for anything else. An empty message becomes the status phrase. With `{ handleUnknownErrors: true }` it never returns `null`: other errors get a masked shape, as described above.

### 3. tRPC v10 (`trpcVersion: 10`)

tRPC v10 does not know the codes v11 added. Pass `trpcVersion: 10` and those codes are replaced by the nearest v10 code (`SERVICE_UNAVAILABLE` becomes `INTERNAL_SERVER_ERROR`); `code` is then typed for v10's `TRPCError`:

```typescript
const t = initTRPC.create({
  errorFormatter: createKitErrorFormatter({
    trpcVersion: 10,
    handleUnknownErrors: true,
  }),
});

const kit = toTRPCErrorShape(error.cause, { trpcVersion: 10 });
```

With the formatter, `httpStatus` still carries the exact status (`503`) on v10.

### 4. Convert a `TRPCError` into a kit error (`fromTRPCError` / `KitTRPCTransformer`)

```typescript
import { fromTRPCError, KitTRPCTransformer } from "@wthek/trpc-transformer";

app.get("/users/:id", async (req, res) => {
  try {
    res.json(await caller.user({ id: req.params.id }));
  } catch (err) {
    KitTRPCTransformer(err); // throws the kit error, or rethrows err as it is
  }
});

const kitError = fromTRPCError(err); // non-throwing: kit error or null
```

If the `TRPCError`'s `cause` is a kit error (`KitHttpError` or `KitGeneralError`), that error is returned as it is. Otherwise a `KitHttpError` is built from the tRPC code, with `details.trpcCode`.

## Code Mapping

| HTTP status          | tRPC code (v11)          | tRPC code (`trpcVersion: 10`) |
| :------------------- | :----------------------- | :---------------------------- |
| `400`, other `4xx`   | `BAD_REQUEST`            | `BAD_REQUEST`                 |
| `401`                | `UNAUTHORIZED`           | `UNAUTHORIZED`                |
| `402`                | `PAYMENT_REQUIRED`       | `BAD_REQUEST`                 |
| `403`                | `FORBIDDEN`              | `FORBIDDEN`                   |
| `404`, `410`         | `NOT_FOUND`              | `NOT_FOUND`                   |
| `405`                | `METHOD_NOT_SUPPORTED`   | `METHOD_NOT_SUPPORTED`        |
| `408`                | `TIMEOUT`                | `TIMEOUT`                     |
| `409`                | `CONFLICT`               | `CONFLICT`                    |
| `412`                | `PRECONDITION_FAILED`    | `PRECONDITION_FAILED`         |
| `413`                | `PAYLOAD_TOO_LARGE`      | `PAYLOAD_TOO_LARGE`           |
| `415`                | `UNSUPPORTED_MEDIA_TYPE` | `BAD_REQUEST`                 |
| `422`                | `UNPROCESSABLE_CONTENT`  | `UNPROCESSABLE_CONTENT`       |
| `428`                | `PRECONDITION_REQUIRED`  | `PRECONDITION_FAILED`         |
| `429`                | `TOO_MANY_REQUESTS`      | `TOO_MANY_REQUESTS`           |
| `499`                | `CLIENT_CLOSED_REQUEST`  | `CLIENT_CLOSED_REQUEST`       |
| `500`, anything else | `INTERNAL_SERVER_ERROR`  | `INTERNAL_SERVER_ERROR`       |
| `501`                | `NOT_IMPLEMENTED`        | `NOT_IMPLEMENTED`             |
| `502`                | `BAD_GATEWAY`            | `INTERNAL_SERVER_ERROR`       |
| `503`                | `SERVICE_UNAVAILABLE`    | `INTERNAL_SERVER_ERROR`       |
| `504`                | `GATEWAY_TIMEOUT`        | `INTERNAL_SERVER_ERROR`       |

`trpcCodeToHttpStatus` and `fromTRPCError` use the statuses tRPC v11 sends for each code.

## Migrating from 1.x

- **`fromTRPCError` returns a `KitGeneralError` cause as it is.** 1.x only recognised a `KitHttpError` cause, so a `KitGeneralError` thrown in a procedure came back as a new error built from the tRPC code (usually a `500`).
- **New tRPC v11 codes:** `402`, `415` and `428` map to `PAYMENT_REQUIRED`, `UNSUPPORTED_MEDIA_TYPE` and `PRECONDITION_REQUIRED` (1.x: `BAD_REQUEST`). `410` maps to `NOT_FOUND` (1.x: `BAD_REQUEST`). `TKitTRPCCode` includes the new codes.
- **tRPC v10:** pass `trpcVersion: 10`. 1.x could return codes v10 does not know (`SERVICE_UNAVAILABLE`), which do not compile with v10's `TRPCError` and were sent as HTTP `500`.
- **`toTRPCErrorShape` returns `headers`**, and `message` is the kit error's own message (1.x preferred the formatted body's `message` or `title`). An empty message becomes the status phrase.
- **New `createKitErrorFormatter`:** the recommended setup is now one line. It also sets tRPC's JSON-RPC `code` to match the kit error (a hand-written formatter that only changed `data.code` sent `-32603` for every kit error).
- **Security, `handleUnknownErrors`:** in 1.x, errors that were not kit errors were left to tRPC, which sends their message to the client, also in production. Pass `handleUnknownErrors: true` to `createKitErrorFormatter` (or `toTRPCErrorShape`) to mask them.
- **Peer dependencies:** `http-error-kit` 2.x; `@trpc/server` `^10.45.0 || ^11.6.0` (optional).

## AI Agent Integration

```markdown
### tRPC Error Handling Rule

- Throw `http-error-kit` errors in tRPC procedures.
- Use `initTRPC.create({ errorFormatter: createKitErrorFormatter({ handleUnknownErrors: true }) })` from `@wthek/trpc-transformer`, so kit errors keep their status and other errors never reach the client with their message.
- On tRPC v10, pass `trpcVersion: 10` as well.
- Use `fromTRPCError(error)` or `KitTRPCTransformer(error)` when consuming tRPC errors in HTTP handlers.
```

## Explore More WTHek Extensions

**Check out the documentation hub & official extensions**: [WTHek Docs](https://skillnter.github.io/wthek-dev/) | [Official Extensions List](https://github.com/Skillnter/http-error-kit/wiki/Official-Extensions-List)

## People

The original author of the project is [Himanshu Bansal][skillnter]

## Sponsorship & Support

`@wthek/trpc-transformer` is free and open source. If it saves you time, here is how you can support its development.

### For companies

- **Sponsor the project:** [GitHub Sponsors](https://github.com/sponsors/Skillnter). Company sponsors get their logo in this README.
- **Enterprise support:** available as part of the [Tidelift Subscription](https://tidelift.com/funding/github/npm/@wthek/trpc-transformer). Tidelift gives you commercial support and maintenance for the open-source dependencies you use, and pays the maintainers of the exact packages you depend on.

### For individuals

- [GitHub Sponsors](https://github.com/sponsors/Skillnter)
- [Buy Me A Coffee](https://www.buymeacoffee.com/skillnter)
- [PayPal](https://www.paypal.me/skillnte)
- [Patreon](https://www.patreon.com/skillnter)
- [Open Collective](https://opencollective.com/skillnter)

You can also use the following:

![BTC: bc1p22h4nsad5d8ketyhuvf0vyva6unttxwzzqvkty5r839as0mlclgs72d3mf](https://img.shields.io/badge/BTC-bc1p22h4nsad5d8ketyhuvf0vyva6unttxwzzqvkty5r839as0mlclgs72d3mf-brightgreen)

![ETH: 0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889](https://img.shields.io/badge/ETH-0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889-brightgreen)

![BNB: 0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889](https://img.shields.io/badge/BNB-0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889-brightgreen)

## License

`@wthek/trpc-transformer` project is open-sourced software licensed under the [MIT license](LICENSE) by [Himanshu Bansal][skillnter].

[skillnter]: https://github.com/Skillnter/
[http-error-kit]: https://www.npmjs.com/package/http-error-kit
