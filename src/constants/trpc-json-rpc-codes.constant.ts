import type { TKitTRPCCode } from "./trpc-status-map.constant";

/**
 * The JSON-RPC error number tRPC sends as `error.code` for each tRPC code, as in
 * tRPC's own `TRPC_ERROR_CODES_BY_KEY` (v10 and v11 agree on every code they share).
 * Kept here because the package doesn't import `@trpc/server`.
 *
 * @internal
 */
export const TRPC_JSON_RPC_CODES: Record<TKitTRPCCode, number> = {
  PARSE_ERROR: -32700,
  BAD_REQUEST: -32600,
  INTERNAL_SERVER_ERROR: -32603,
  NOT_IMPLEMENTED: -32603,
  BAD_GATEWAY: -32603,
  SERVICE_UNAVAILABLE: -32603,
  GATEWAY_TIMEOUT: -32603,
  UNAUTHORIZED: -32001,
  PAYMENT_REQUIRED: -32002,
  FORBIDDEN: -32003,
  NOT_FOUND: -32004,
  METHOD_NOT_SUPPORTED: -32005,
  TIMEOUT: -32008,
  CONFLICT: -32009,
  PRECONDITION_FAILED: -32012,
  PAYLOAD_TOO_LARGE: -32013,
  UNSUPPORTED_MEDIA_TYPE: -32015,
  UNPROCESSABLE_CONTENT: -32022,
  PRECONDITION_REQUIRED: -32028,
  TOO_MANY_REQUESTS: -32029,
  CLIENT_CLOSED_REQUEST: -32099,
};
