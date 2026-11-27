import { INTERNAL_SERVER_ERROR } from "http-response-status-code";
import {
  type TKitTRPCCode,
  TRPC_TO_HTTP_STATUS,
  HTTP_STATUS_TO_TRPC,
} from "../constants";
import type { IKitTRPCErrorLike } from "../interfaces";

/**
 * Maps an HTTP status code to a tRPC error code.
 *
 * @param {number} statusCode HTTP status code (e.g., `404`).
 * @returns {TKitTRPCCode} Matching tRPC error code (`"BAD_REQUEST"` for unmapped 4xx, `"INTERNAL_SERVER_ERROR"` for 5xx).
 *
 * @example
 * ```typescript
 * import { httpStatusToTRPCCode } from "@wthek/trpc-transformer";
 *
 * const code = httpStatusToTRPCCode(404); // "NOT_FOUND"
 * ```
 */
export function httpStatusToTRPCCode(statusCode: number): TKitTRPCCode {
  return (
    HTTP_STATUS_TO_TRPC[statusCode] ??
    (statusCode >= 400 && statusCode < 500
      ? "BAD_REQUEST"
      : "INTERNAL_SERVER_ERROR")
  );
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
  return (
    (TRPC_TO_HTTP_STATUS as Record<string, number>)[code] ??
    INTERNAL_SERVER_ERROR
  );
}

/**
 * Type guard checking whether an unknown value matches `IKitTRPCErrorLike`.
 *
 * @param {unknown} error Candidate error object.
 * @returns {boolean} `true` if `error` has a recognized tRPC `code` and string `message`.
 */
export function isTRPCErrorLike(error: unknown): error is IKitTRPCErrorLike {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string" &&
    (error as { code: string }).code in TRPC_TO_HTTP_STATUS &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string"
  );
}

