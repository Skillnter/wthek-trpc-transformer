import { INTERNAL_SERVER_ERROR } from "http-response-status-code";
import {
  type TKitTRPCCode,
  type TKitTRPCV10Code,
  TRPC_TO_HTTP_STATUS,
  HTTP_STATUS_TO_TRPC,
  TRPC_V11_TO_V10,
} from "../constants";
import type { IKitTRPCErrorLike } from "../interfaces";

const has = (record: object, key: PropertyKey): boolean =>
  Object.prototype.hasOwnProperty.call(record, key);

/**
 * Maps an HTTP status code to a tRPC error code.
 *
 * @param {number} statusCode HTTP status code (e.g., `404`).
 * @returns {TKitTRPCCode} Matching tRPC error code (`"BAD_REQUEST"` for unmapped 4xx, `"INTERNAL_SERVER_ERROR"` otherwise).
 *
 * @example
 * ```typescript
 * import { httpStatusToTRPCCode } from "@wthek/trpc-transformer";
 *
 * const code = httpStatusToTRPCCode(404); // "NOT_FOUND"
 * ```
 */
export function httpStatusToTRPCCode(statusCode: number): TKitTRPCCode {
  if (has(HTTP_STATUS_TO_TRPC, statusCode)) {
    return HTTP_STATUS_TO_TRPC[statusCode];
  }
  return statusCode >= 400 && statusCode < 500
    ? "BAD_REQUEST"
    : "INTERNAL_SERVER_ERROR";
}

/**
 * Replaces a code that only tRPC v11 knows with the nearest tRPC v10 code.
 *
 * @param {TKitTRPCCode} code A tRPC v11 code.
 * @returns {TKitTRPCV10Code} The same code, or its v10 replacement.
 *
 * @example
 * ```typescript
 * import { toTRPCV10Code } from "@wthek/trpc-transformer";
 *
 * toTRPCV10Code("SERVICE_UNAVAILABLE"); // "INTERNAL_SERVER_ERROR"
 * toTRPCV10Code("NOT_FOUND"); // "NOT_FOUND"
 * ```
 */
export function toTRPCV10Code(code: TKitTRPCCode): TKitTRPCV10Code {
  return has(TRPC_V11_TO_V10, code)
    ? TRPC_V11_TO_V10[code as keyof typeof TRPC_V11_TO_V10]
    : (code as TKitTRPCV10Code);
}

/**
 * Maps a tRPC error code string to an HTTP status code.
 *
 * @param {string} code tRPC error code (e.g., `"NOT_FOUND"`).
 * @returns {number} Corresponding HTTP status code (defaults to `500`).
 *
 * @example
 * ```typescript
 * import { trpcCodeToHttpStatus } from "@wthek/trpc-transformer";
 *
 * const status = trpcCodeToHttpStatus("UNAUTHORIZED"); // 401
 * ```
 */
export function trpcCodeToHttpStatus(code: string): number {
  return has(TRPC_TO_HTTP_STATUS, code)
    ? TRPC_TO_HTTP_STATUS[code as TKitTRPCCode]
    : INTERNAL_SERVER_ERROR;
}

/**
 * Type guard checking whether an unknown value matches `IKitTRPCErrorLike`.
 *
 * @param {unknown} error Candidate error object.
 * @returns {boolean} `true` if `error` has a recognized tRPC `code` and string `message`.
 */
export function isTRPCErrorLike(error: unknown): error is IKitTRPCErrorLike {
  if (typeof error !== "object" || error === null) return false;
  const { code, message } = error as { code?: unknown; message?: unknown };
  return (
    typeof code === "string" &&
    has(TRPC_TO_HTTP_STATUS, code) &&
    typeof message === "string"
  );
}
