/**
 * tRPC error codes, as in tRPC v11.
 *
 * @example
 * ```typescript
 * import type { TKitTRPCCode } from "@wthek/trpc-transformer";
 *
 * const code: TKitTRPCCode = "NOT_FOUND";
 * ```
 */
export type TKitTRPCCode =
  | "PARSE_ERROR"
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "PAYMENT_REQUIRED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "METHOD_NOT_SUPPORTED"
  | "TIMEOUT"
  | "CONFLICT"
  | "PRECONDITION_FAILED"
  | "PAYLOAD_TOO_LARGE"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "UNPROCESSABLE_CONTENT"
  | "PRECONDITION_REQUIRED"
  | "TOO_MANY_REQUESTS"
  | "CLIENT_CLOSED_REQUEST"
  | "INTERNAL_SERVER_ERROR"
  | "NOT_IMPLEMENTED"
  | "BAD_GATEWAY"
  | "SERVICE_UNAVAILABLE"
  | "GATEWAY_TIMEOUT";

/**
 * The tRPC error codes that tRPC v10 knows. v11 added `PAYMENT_REQUIRED`,
 * `UNSUPPORTED_MEDIA_TYPE`, `PRECONDITION_REQUIRED`, `BAD_GATEWAY`,
 * `SERVICE_UNAVAILABLE` and `GATEWAY_TIMEOUT`.
 *
 * @example
 * ```typescript
 * import type { TKitTRPCV10Code } from "@wthek/trpc-transformer";
 *
 * const code: TKitTRPCV10Code = "NOT_FOUND";
 * ```
 */
export type TKitTRPCV10Code = Exclude<
  TKitTRPCCode,
  | "PAYMENT_REQUIRED"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "PRECONDITION_REQUIRED"
  | "BAD_GATEWAY"
  | "SERVICE_UNAVAILABLE"
  | "GATEWAY_TIMEOUT"
>;

/**
 * Mapping from tRPC error codes to HTTP status codes, as tRPC v11 sends them.
 *
 * @example
 * ```typescript
 * import { TRPC_TO_HTTP_STATUS } from "@wthek/trpc-transformer";
 *
 * const status = TRPC_TO_HTTP_STATUS.NOT_FOUND; // 404
 * ```
 */
export const TRPC_TO_HTTP_STATUS: Record<TKitTRPCCode, number> = {
  PARSE_ERROR: 400,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  PAYMENT_REQUIRED: 402,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  METHOD_NOT_SUPPORTED: 405,
  TIMEOUT: 408,
  CONFLICT: 409,
  PRECONDITION_FAILED: 412,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  UNPROCESSABLE_CONTENT: 422,
  PRECONDITION_REQUIRED: 428,
  TOO_MANY_REQUESTS: 429,
  CLIENT_CLOSED_REQUEST: 499,
  INTERNAL_SERVER_ERROR: 500,
  NOT_IMPLEMENTED: 501,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
};

/**
 * Mapping from HTTP status codes to tRPC error codes.
 *
 * @example
 * ```typescript
 * import { HTTP_STATUS_TO_TRPC } from "@wthek/trpc-transformer";
 *
 * const code = HTTP_STATUS_TO_TRPC[404]; // "NOT_FOUND"
 * ```
 */
export const HTTP_STATUS_TO_TRPC: Record<number, TKitTRPCCode> = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  402: "PAYMENT_REQUIRED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  405: "METHOD_NOT_SUPPORTED",
  408: "TIMEOUT",
  409: "CONFLICT",
  410: "NOT_FOUND",
  412: "PRECONDITION_FAILED",
  413: "PAYLOAD_TOO_LARGE",
  415: "UNSUPPORTED_MEDIA_TYPE",
  422: "UNPROCESSABLE_CONTENT",
  428: "PRECONDITION_REQUIRED",
  429: "TOO_MANY_REQUESTS",
  499: "CLIENT_CLOSED_REQUEST",
  500: "INTERNAL_SERVER_ERROR",
  501: "NOT_IMPLEMENTED",
  502: "BAD_GATEWAY",
  503: "SERVICE_UNAVAILABLE",
  504: "GATEWAY_TIMEOUT",
};

/**
 * What a v11-only code becomes for tRPC v10: the nearest code v10 knows.
 *
 * @example
 * ```typescript
 * import { TRPC_V11_TO_V10 } from "@wthek/trpc-transformer";
 *
 * const code = TRPC_V11_TO_V10.SERVICE_UNAVAILABLE; // "INTERNAL_SERVER_ERROR"
 * ```
 */
export const TRPC_V11_TO_V10: Record<
  Exclude<TKitTRPCCode, TKitTRPCV10Code>,
  TKitTRPCV10Code
> = {
  PAYMENT_REQUIRED: "BAD_REQUEST",
  UNSUPPORTED_MEDIA_TYPE: "BAD_REQUEST",
  PRECONDITION_REQUIRED: "PRECONDITION_FAILED",
  BAD_GATEWAY: "INTERNAL_SERVER_ERROR",
  SERVICE_UNAVAILABLE: "INTERNAL_SERVER_ERROR",
  GATEWAY_TIMEOUT: "INTERNAL_SERVER_ERROR",
};
