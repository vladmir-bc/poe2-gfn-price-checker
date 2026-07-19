import { describe, expect, it } from "vitest";
import { isTrustedLocalRequest } from "@ipc/local-request-trust";

describe("isTrustedLocalRequest", () => {
  it("allows same-origin localhost and loopback renderer requests", () => {
    expect(
      isTrustedLocalRequest({
        host: "localhost:62000",
        origin: "http://localhost:62000",
        "sec-fetch-site": "same-origin",
      }),
    ).toBe(true);
    expect(
      isTrustedLocalRequest({
        host: "127.0.0.1:62000",
        origin: "http://127.0.0.1:62000",
        "sec-fetch-site": "same-origin",
      }),
    ).toBe(true);
  });

  it("allows trusted local clients that do not send browser metadata", () => {
    expect(isTrustedLocalRequest({ host: "localhost:62000" })).toBe(true);
  });

  it("rejects cross-site browser requests even when they target localhost", () => {
    expect(
      isTrustedLocalRequest({
        host: "127.0.0.1:62000",
        origin: "https://malicious.example",
        "sec-fetch-site": "cross-site",
      }),
    ).toBe(false);
    expect(
      isTrustedLocalRequest({
        host: "127.0.0.1:62000",
        "sec-fetch-site": "cross-site",
      }),
    ).toBe(false);
  });

  it("rejects DNS-rebinding hosts and malformed origins", () => {
    expect(
      isTrustedLocalRequest({
        host: "malicious.example:62000",
        origin: "http://malicious.example:62000",
      }),
    ).toBe(false);
    expect(
      isTrustedLocalRequest({
        host: "localhost:62000",
        origin: "not a URL",
      }),
    ).toBe(false);
  });
});
