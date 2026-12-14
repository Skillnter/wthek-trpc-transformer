import { isKitError } from "http-error-kit";
import { TRPC_JSON_RPC_CODES } from "../constants";
import type {
  IKitTRPCErrorFormatterInput,
  IKitTRPCErrorShapeOptions,
  IKitTRPCFormattableShape,
} from "../interfaces";
import { toTRPCErrorShape } from "./to-trpc-error-shape.lib";

/**
 * Whether tRPC built this `TRPCError` around an unknown thrown value. tRPC turns
 * anything a procedure throws that isn't a `TRPCError` into an
 * `INTERNAL_SERVER_ERROR` whose message is copied from what was thrown, which is
 * the text to keep from the client. A `TRPCError` you throw yourself, input
 * validation errors and tRPC's own errors are not matched.
 *
 * @param {IKitTRPCErrorFormatterInput["error"]} error The `TRPCError`.
 * @returns {boolean} `true` for an unknown thrown value.
 */
function isUnknownThrown(
  error: IKitTRPCErrorFormatterInput<IKitTRPCFormattableShape>["error"],
): boolean {
  const { cause } = error;
  return (
    error.code === "INTERNAL_SERVER_ERROR" &&
    typeof cause === "object" &&
    cause !== null &&
    (cause as { message?: unknown }).message === error.message
  );
}

/**
 * Creates a tRPC `errorFormatter` that sends `http-error-kit` errors with their
 * exact HTTP status, tRPC code, JSON-RPC code and message. With
 * `handleUnknownErrors`, errors your procedures throw that are not kit errors are
 * sent without their text (and without the stack tRPC adds in development).
 * Anything else, such as a `TRPCError` you throw yourself or an input validation
 * error, is left as tRPC built it.
 *
 * Send the kit error's headers with `responseMeta` (see `toTRPCErrorShape`).
 *
 * @param {IKitTRPCErrorShapeOptions} [options] `trpcVersion: 10` for tRPC v10 codes;
 * `handleUnknownErrors` to mask errors that are not kit errors.
 * @returns The `errorFormatter` to pass to `initTRPC.create()`.
 *
 * @example
 * ```typescript
 * import { initTRPC } from "@trpc/server";
 * import { createKitErrorFormatter } from "@wthek/trpc-transformer";
 *
 * const t = initTRPC.create({
 *   errorFormatter: createKitErrorFormatter({ handleUnknownErrors: true }),
 * });
 * ```
 */
export function createKitErrorFormatter(
  options: IKitTRPCErrorShapeOptions = {},
): <TShape extends IKitTRPCFormattableShape>(
  input: IKitTRPCErrorFormatterInput<TShape>,
) => TShape {
  return function kitErrorFormatter<TShape extends IKitTRPCFormattableShape>({
    shape,
    error,
  }: IKitTRPCErrorFormatterInput<TShape>): TShape {
    const kit = isKitError(error.cause);
    if (!kit && !(options.handleUnknownErrors && isUnknownThrown(error))) {
      return shape;
    }

    const converted = toTRPCErrorShape(error.cause, {
      handleUnknownErrors: true,
      trpcVersion: options.trpcVersion,
    });
    const data: Record<string, unknown> = {
      ...shape.data,
      code: converted.code,
      httpStatus: converted.httpStatus,
    };
    if (!kit) delete data.stack;

    return {
      ...shape,
      code: TRPC_JSON_RPC_CODES[converted.code],
      message: converted.message,
      data,
    };
  };
}
