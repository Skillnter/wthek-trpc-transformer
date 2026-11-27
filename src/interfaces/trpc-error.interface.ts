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
 */
export interface IKitTRPCErrorShape {
  /** Mapped tRPC error code. */
  code: TKitTRPCCode;
  /** Resolved error message. */
  message: string;
  /** Original HTTP status code. */
  httpStatus: number;
  /** Serialized `http-error-kit` JSON / RFC 9457 Problem Details payload. */
  kitError: Record<string, unknown>;
}

