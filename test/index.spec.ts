import {
  KitHttpError,
  KitGeneralError,
  KitHttpErrorConfig,
  problemDetailsFormatter,
} from "http-error-kit";
import {
  httpStatusToTRPCCode,
  trpcCodeToHttpStatus,
  toTRPCErrorShape,
  fromTRPCError,
  KitTRPCTransformer,
  TRPC_TO_HTTP_STATUS,
  HTTP_STATUS_TO_TRPC,
  isTRPCErrorLike,
} from "../src";

describe("@wthek/trpc-transformer", () => {
  afterEach(() => {
    KitHttpErrorConfig.configureFormatter(null as any);
  });

  it("maps HTTP status codes to tRPC codes and back including fallbacks", () => {
    expect(httpStatusToTRPCCode(400)).toBe("BAD_REQUEST");
    expect(httpStatusToTRPCCode(404)).toBe("NOT_FOUND");
    expect(httpStatusToTRPCCode(418)).toBe("BAD_REQUEST");
    expect(httpStatusToTRPCCode(422)).toBe("UNPROCESSABLE_CONTENT");
    expect(httpStatusToTRPCCode(503)).toBe("SERVICE_UNAVAILABLE");
    expect(httpStatusToTRPCCode(599)).toBe("INTERNAL_SERVER_ERROR");

    expect(trpcCodeToHttpStatus("NOT_FOUND")).toBe(404);
    expect(trpcCodeToHttpStatus("UNAUTHORIZED")).toBe(401);
    expect(trpcCodeToHttpStatus("UNKNOWN_CODE")).toBe(500);
    expect(TRPC_TO_HTTP_STATUS.NOT_FOUND).toBe(404);
    expect(HTTP_STATUS_TO_TRPC[404]).toBe("NOT_FOUND");
    expect(isTRPCErrorLike({ code: "NOT_FOUND", message: "x" })).toBe(true);
  });

  it("converts KitHttpError and KitGeneralError via toTRPCErrorShape including fallbacks", () => {
    const shape = toTRPCErrorShape(new KitHttpError(404, "Post missing"));
    expect(shape).not.toBeNull();
    expect(shape?.code).toBe("NOT_FOUND");
    expect(shape?.httpStatus).toBe(404);
    expect(shape?.message).toBe("Post missing");

    const generalShape = toTRPCErrorShape(new KitGeneralError(409, "Conflict"));
    expect(generalShape?.code).toBe("CONFLICT");
    expect(generalShape?.httpStatus).toBe(409);

    KitHttpErrorConfig.configureFormatter(problemDetailsFormatter);
    const pdShape = toTRPCErrorShape(new KitHttpError(400, ""));
    expect(pdShape?.message).toBeTruthy();

    const fallbackErr = new KitGeneralError(500, "");
    (fallbackErr as any).getInputs = () => undefined;
    (fallbackErr as any).toJSON = undefined;
    const fallbackShape = toTRPCErrorShape(fallbackErr);
    expect(fallbackShape?.httpStatus).toBe(500);
    expect(fallbackShape?.message).toBe("Internal Server Error");

    const customMsgErr = new KitGeneralError(400, "Direct message");
    (customMsgErr as any).toJSON = () => ({});
    expect(toTRPCErrorShape(customMsgErr)?.message).toBe("Direct message");

    expect(toTRPCErrorShape(new Error("plain"))).toBeNull();
  });

  it("converts TRPCError-like objects to KitHttpError via fromTRPCError", () => {
    const err = fromTRPCError({ code: "BAD_REQUEST", message: "Invalid input" });
    expect(err).not.toBeNull();
    expect(err?.statusCode).toBe(400);
    expect(err?.message).toBe("Invalid input");

    const causeErr = new KitHttpError(400, "Root cause");
    expect(
      fromTRPCError({ code: "BAD_REQUEST", message: "Wrapped", cause: causeErr }),
    ).toBe(causeErr);

    expect(fromTRPCError(null)).toBeNull();
    expect(fromTRPCError(new Error("Not tRPC"))).toBeNull();
    expect(fromTRPCError({ code: "NOT_A_TRPC_CODE", message: "x" })).toBeNull();
  });

  it("throws KitHttpError for tRPC errors and rethrows non-tRPC errors", () => {
    expect(() =>
      KitTRPCTransformer({ code: "FORBIDDEN", message: "Denied" }),
    ).toThrow("Denied");

    const plain = new Error("Plain error");
    expect(() => KitTRPCTransformer(plain)).toThrow(plain);
  });
});
