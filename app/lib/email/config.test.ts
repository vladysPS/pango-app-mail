import { describe, expect, it } from "vitest";
import {
  CONSOLE_FROM_FALLBACK,
  DEFAULT_CONTACT_INBOX_EMAIL,
  describeEmailConfig,
  EmailConfigError,
  resolveEmailConfig,
} from "./config";

describe("resolveEmailConfig", () => {
  it("defaults to the console driver when EMAIL_SENDER is missing (D-005)", () => {
    const config = resolveEmailConfig({});

    expect(config.driver).toBe("console");
    expect(config.from).toBe(CONSOLE_FROM_FALLBACK);
    expect(config.inbox).toBe(DEFAULT_CONTACT_INBOX_EMAIL);
  });

  it("treats an empty or whitespace EMAIL_SENDER as console", () => {
    expect(resolveEmailConfig({ EMAIL_SENDER: "" }).driver).toBe("console");
    expect(resolveEmailConfig({ EMAIL_SENDER: "   " }).driver).toBe("console");
  });

  it("accepts the driver name in any case and with surrounding spaces", () => {
    expect(
      resolveEmailConfig({
        EMAIL_SENDER: " Resend ",
        EMAIL_FROM: "portal@pangostudio.com",
        RESEND_API_KEY: "re_testkey123456",
      }).driver,
    ).toBe("resend");
  });

  it("rejects an unknown driver instead of falling back silently", () => {
    expect(() => resolveEmailConfig({ EMAIL_SENDER: "sendgrid" })).toThrow(
      EmailConfigError,
    );
    expect(() => resolveEmailConfig({ EMAIL_SENDER: "sendgrid" })).toThrow(
      /Valid values: console, resend/,
    );
  });

  it("does not require credentials for the console driver", () => {
    const config = resolveEmailConfig({ EMAIL_SENDER: "console" });

    expect(config).toEqual({
      driver: "console",
      from: CONSOLE_FROM_FALLBACK,
      inbox: DEFAULT_CONTACT_INBOX_EMAIL,
    });
  });

  it("still honours EMAIL_FROM and CONTACT_INBOX_EMAIL on the console driver", () => {
    const config = resolveEmailConfig({
      EMAIL_SENDER: "console",
      EMAIL_FROM: "portal@pangostudio.com",
      CONTACT_INBOX_EMAIL: "soporte@pangostudio.com",
    });

    expect(config.from).toBe("portal@pangostudio.com");
    expect(config.inbox).toBe("soporte@pangostudio.com");
  });

  it("resolves the resend driver when every variable is present", () => {
    const config = resolveEmailConfig({
      EMAIL_SENDER: "resend",
      EMAIL_FROM: "portal@pangostudio.com",
      RESEND_API_KEY: "re_testkey123456",
      CONTACT_INBOX_EMAIL: "soporte@pangostudio.com",
    });

    expect(config).toEqual({
      driver: "resend",
      from: "portal@pangostudio.com",
      inbox: "soporte@pangostudio.com",
      apiKey: "re_testkey123456",
    });
  });

  it("fails with a clear message when the resend driver has no API key", () => {
    expect(() =>
      resolveEmailConfig({
        EMAIL_SENDER: "resend",
        EMAIL_FROM: "portal@pangostudio.com",
      }),
    ).toThrow(/RESEND_API_KEY/);
  });

  it("fails when the resend driver has no verified from address", () => {
    expect(() =>
      resolveEmailConfig({
        EMAIL_SENDER: "resend",
        RESEND_API_KEY: "re_testkey123456",
      }),
    ).toThrow(/EMAIL_FROM/);
  });

  it("treats a blank credential as missing", () => {
    expect(() =>
      resolveEmailConfig({
        EMAIL_SENDER: "resend",
        EMAIL_FROM: "portal@pangostudio.com",
        RESEND_API_KEY: "   ",
      }),
    ).toThrow(/RESEND_API_KEY/);
  });

  it("never leaks the API key in the config error message (C2)", () => {
    try {
      resolveEmailConfig({
        EMAIL_SENDER: "resend",
        RESEND_API_KEY: "re_supersecret123456",
      });
      expect.unreachable("should have thrown");
    } catch (error) {
      expect((error as Error).message).not.toContain("re_supersecret123456");
    }
  });
});

describe("describeEmailConfig", () => {
  it("reports the console driver without inventing credentials", () => {
    const line = describeEmailConfig(resolveEmailConfig({}));

    expect(line).toBe(
      `driver=console from=${CONSOLE_FROM_FALLBACK} inbox=${DEFAULT_CONTACT_INBOX_EMAIL} apiKey=n/a`,
    );
  });

  it("never includes the API key value (C2)", () => {
    const line = describeEmailConfig(
      resolveEmailConfig({
        EMAIL_SENDER: "resend",
        EMAIL_FROM: "portal@pangostudio.com",
        RESEND_API_KEY: "re_supersecret123456",
      }),
    );

    expect(line).not.toContain("re_supersecret123456");
    expect(line).toContain("apiKey=yes");
  });
});
