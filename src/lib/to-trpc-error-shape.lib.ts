import { isKitError, serializeKitError } from "http-error-kit";
import { getStatusDescription } from "http-response-status-code";
import type { TKitTRPCV10Code } from "../constants";
import type {
  IKitTRPCErrorShape,
  IKitTRPCErrorShapeOptions,
} from "../interfaces";
import { httpStatusToTRPCCode, toTRPCV10Code } from "../utils";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/**
 * The message for an error that is not a kit error: the one the masked body
 * carries (`detail`, `message` or `title`), never the error's own text unless the
 * kit kept it (an exposed 4xx).
 *
 * @param {unknown} body The serialized body.
 * @param {number} status The status code.
 * @returns {string} The message.
 */
function unknownErrorMessage(body: unknown, status: number): string {
  if (isRecord(body)) {
    for (const key of ["detail", "message", "title"]) {
      const value = body[key];
      if (typeof value === "string" && value) return value;
    }
  }
  return getStatusDescription(status) ?? "Error";
}

/**
 * Converts an `http-error-kit` error into the parts of a `TRPCError`: code, message,
 * HTTP status, headers and the serialized body. Use it in tRPC's `errorFormatter`, or
 * to build a `TRPCError` yourself.
 *
 * With `handleUnknownErrors`, other errors are converted too, without their text: a
 * 4xx `status` is kept (with its message only when `expose` is set), anything else
 * becomes `INTERNAL_SERVER_ERROR` "Internal Server Error".
 *
 * @param {unknown} error The thrown error.
 * @param {IKitTRPCErrorShapeOptions} [options] `trpcVersion: 10` for tRPC v10 codes;
 * `handleUnknownErrors` to convert errors that are not kit errors.
 * @returns {IKitTRPCErrorShape | null} The shape, or `null` if `error` is not a kit
 * error and `handleUnknownErrors` is off.
 *
 * @example
 * ```typescript
 * import { TRPCError } from "@trpc/server";
 * import { toTRPCErrorShape } from "@wthek/trpc-transformer";
 *
 * const shape = toTRPCErrorShape(error, { handleUnknownErrors: true });
 * throw new TRPCError({ code: shape.code, message: shape.message, cause: error });
 * ```
 */
export function toTRPCErrorShape(
  error: unknown,
  options: IKitTRPCErrorShapeOptions & {
    trpcVersion: 10;
    handleUnknownErrors: true;
  },
): IKitTRPCErrorShape<TKitTRPCV10Code>;
export function toTRPCErrorShape(
  error: unknown,
  options: IKitTRPCErrorShapeOptions & { trpcVersion: 10 },
): IKitTRPCErrorShape<TKitTRPCV10Code> | null;
export function toTRPCErrorShape(
  error: unknown,
  options: IKitTRPCErrorShapeOptions & { handleUnknownErrors: true },
): IKitTRPCErrorShape;
export function toTRPCErrorShape(
  error: unknown,
  options?: IKitTRPCErrorShapeOptions,
): IKitTRPCErrorShape | null;
export function toTRPCErrorShape(
  error: unknown,
  options?: IKitTRPCErrorShapeOptions,
): IKitTRPCErrorShape<string> | null {
  const kit = isKitError(error);
  if (!kit && !options?.handleUnknownErrors) return null;

  const { status, headers, body } = serializeKitError(error, {
    handleUnknownErrors: true,
  });
  const kitError = isRecord(body) ? body : {};
  const code = httpStatusToTRPCCode(status);

  return {
    code: options?.trpcVersion === 10 ? toTRPCV10Code(code) : code,
    message: kit
      ? error.message || getStatusDescription(status) || "Error"
      : unknownErrorMessage(body, status),
    httpStatus: status,
    headers,
    kitError,
  };
}
