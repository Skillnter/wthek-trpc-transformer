import type { TKitTRPCCode } from "../constants";

/**
 * Minimal structural tRPC error shape compatible with `@trpc/server`'s `TRPCError`.
 *
 * @example
 * ```typescript
 * import type { IKitTRPCErrorLike } from "@wthek/trpc-transformer";
 *
 * const err: IKitTRPCErrorLike = { code: "NOT_FOUND", message: "User not found" };
 * ```
 */
export interface IKitTRPCErrorLike {
  /** tRPC error code string. */
  code: TKitTRPCCode;
  /** Human-readable error message. */
  message: string;
  /** Optional underlying error cause. */
  cause?: unknown;
}

/**
 * Structured tRPC error shape returned by `toTRPCErrorShape`.
 *
 * @template TCode The tRPC codes `code` can hold (`TKitTRPCV10Code` with `trpcVersion: 10`).
 */
export interface IKitTRPCErrorShape<TCode extends string = TKitTRPCCode> {
  /** Mapped tRPC error code. */
  code: TCode;
  /** The kit error's message (or the status phrase when it is empty). */
  message: string;
  /** HTTP status of the kit error. Set it as `data.httpStatus` to keep the exact status. */
  httpStatus: number;
  /** Headers set on the kit error (`WWW-Authenticate`, `Retry-After`). */
  headers: Record<string, string>;
  /** Serialized `http-error-kit` body (your formatter's shape). */
  kitError: Record<string, unknown>;
}

/**
 * Options for `toTRPCErrorShape`.
 *
 * @example
 * ```typescript
 * toTRPCErrorShape(error, { trpcVersion: 10 });
 * ```
 */
export interface IKitTRPCErrorShapeOptions {
  /**
   * The tRPC major version you use. With `10`, codes that only tRPC v11 knows are
   * replaced by the nearest v10 code (`SERVICE_UNAVAILABLE` becomes
   * `INTERNAL_SERVER_ERROR`), and `code` is typed for v10's `TRPCError`.
   *
   * @default 11
   */
  trpcVersion?: 10 | 11;
}
