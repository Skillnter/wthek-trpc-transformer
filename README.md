# Official @wthek Extension – tRPC Transformer for `http-error-kit`

**Seamless Bidirectional tRPC & `http-error-kit` Error Mapping with @wthek**

_Built for applications powered by [http-error-kit][http-error-kit], this transformer maps bidirectionally between tRPC error codes and `KitHttpError` instances._

> 💡 What the HEK?! Tired of manually converting between `TRPCError` codes and HTTP status codes? `@wthek/trpc-transformer` has got you covered!

<!-- Package, Size & License -->
[![npm version](https://img.shields.io/npm/v/%40wthek%2Ftrpc-transformer?color=brightgreen)](https://www.npmjs.com/package/@wthek/trpc-transformer)
![npm](https://img.shields.io/npm/dy/%40wthek%2Ftrpc-transformer)
[![Bundle Size](https://img.shields.io/bundlejs/size/@wthek/trpc-transformer)](https://bundlejs.com/?q=@wthek/trpc-transformer)
[![Dependencies](https://img.shields.io/badge/dependencies-2-brightgreen.svg)](https://www.npmjs.com/package/@wthek/trpc-transformer)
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

- **Official `http-error-kit` Extension** – Bidirectional error mapping for tRPC v10 & v11.
- **Dual Conversion APIs** – Use `KitTRPCTransformer` (throwing) or `fromTRPCError` (non-throwing), plus `toTRPCErrorShape` for `TRPCError` creation.
- **Complete Code Mapping** – `httpStatusToTRPCCode` and `trpcCodeToHttpStatus` covering all standard tRPC error codes.

## Table of Content

- [Installation](#installation)
- [Usage](#usage)
- [AI Agent Integration](#ai-agent-integration)
- [Explore More WTHek Extensions](#explore-more-wthek-extensions)
- [People](#people)
- [Donations](#donations)
- [License](#license)

## Installation

```console
npm install @wthek/trpc-transformer
```

## Usage

### 1. Convert `KitHttpError` to `TRPCError` (`toTRPCErrorShape`)

```typescript
import { TRPCError } from "@trpc/server";
import { toTRPCErrorShape } from "@wthek/trpc-transformer";

const shape = toTRPCErrorShape(error);
if (shape) {
  throw new TRPCError({ code: shape.code, message: shape.message, cause: error });
}
```

### 2. Convert `TRPCError` to `KitHttpError` (`fromTRPCError` / `KitTRPCTransformer`)

```typescript
import { fromTRPCError, KitTRPCTransformer } from "@wthek/trpc-transformer";

const kitError = fromTRPCError(trpcError);
// or throwing:
KitTRPCTransformer(trpcError);
```

## AI Agent Integration

```markdown
### tRPC Error Handling Rule
- Use `toTRPCErrorShape(error)` from `@wthek/trpc-transformer` when translating `http-error-kit` errors into `TRPCError`.
- Use `fromTRPCError(error)` or `KitTRPCTransformer(error)` when consuming tRPC errors in HTTP handlers.
```

## Explore More WTHek Extensions

**Check out the documentation hub & official extensions**: [WTHek Docs](https://skillnter.github.io/wthek-dev/) | [Official Extensions List](https://github.com/Skillnter/http-error-kit/wiki/Official-Extensions-List)

## People

The original author of the project is [Himanshu Bansal][skillnter]

## Donations

**This is all voluntary work**, so if you want to support my efforts you can

- [Buy Me A Coffee](https://www.buymeacoffee.com/skillnter)
- [Paypal](https://www.paypal.me/skillnte)
- [GitHub Sponsor](https://github.com/sponsors/Skillnter)
- [Patreon](https://www.patreon.com/skillnter)
- [Open Collective](https://opencollective.com/skillnter)

You can also use the following:

![BNB: 0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889](https://img.shields.io/badge/BNB-0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889-brightgreen)

![BTC: bc1p22h4nsad5d8ketyhuvf0vyva6unttxwzzqvkty5r839as0mlclgs72d3mf](https://img.shields.io/badge/BTC-bc1p22h4nsad5d8ketyhuvf0vyva6unttxwzzqvkty5r839as0mlclgs72d3mf-brightgreen)

![ETH: 0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889](https://img.shields.io/badge/ETH-0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889-brightgreen)

## License

`@wthek/trpc-transformer` project is open-sourced software licensed under the [MIT license](LICENSE) by [Himanshu Bansal][skillnter].

[skillnter]: https://github.com/Skillnter/
[http-error-kit]: https://www.npmjs.com/package/http-error-kit
