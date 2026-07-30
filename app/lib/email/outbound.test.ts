import { describe, expect, it } from "vitest";
import type { ContactMessage, MessageContext } from "../message-engine";
import {
  buildOutboundEmail,
  formatOutboundEmailForConsole,
  redactSecrets,
} from "./outbound";

const message: ContactMessage = {
  subject: "Falla el checkout",
  category: "incident",
  body: "Al pagar con tarjeta se queda cargando.",
  replyToEmail: "merchant@mi-tienda.com",
};

const context: MessageContext = {
  shop: "mi-tienda.myshopify.com",
  staffName: "Ana",
  staffEmail: "ana@mi-tienda.com",
  plan: "basic",
  locale: "es",
  sentAt: new Date("2026-07-30T10:00:00.000Z"),
};

describe("buildOutboundEmail", () => {
  it("addresses the email from the config and replies to the merchant (criterio 4)", () => {
    const email = buildOutboundEmail({
      message,
      context,
      from: "portal@pangostudio.com",
      to: "somos@pangostudio.com",
    });

    expect(email.from).toBe("portal@pangostudio.com");
    expect(email.to).toBe("somos@pangostudio.com");
    expect(email.replyTo).toBe("merchant@mi-tienda.com");
  });

  it("uses the engine subject, with category label and shop domain", () => {
    const email = buildOutboundEmail({
      message,
      context,
      from: "portal@pangostudio.com",
      to: "somos@pangostudio.com",
    });

    expect(email.subject).toBe(
      "[Incidencia] Falla el checkout — mi-tienda.myshopify.com",
    );
  });

  it("carries both the text and html bodies with the context block", () => {
    const email = buildOutboundEmail({
      message,
      context,
      from: "portal@pangostudio.com",
      to: "somos@pangostudio.com",
    });

    expect(email.text).toContain("Al pagar con tarjeta se queda cargando.");
    expect(email.text).toContain("Tienda: mi-tienda.myshopify.com");
    expect(email.text).toContain("Enviado por: Ana <ana@mi-tienda.com>");
    expect(email.html).toContain("<strong>Responder a:</strong>");
  });
});

describe("redactSecrets", () => {
  it("removes the API key it is given", () => {
    const output = redactSecrets("failed with key re_supersecret123456", [
      "re_supersecret123456",
    ]);

    expect(output).not.toContain("re_supersecret123456");
    expect(output).toContain("[REDACTED]");
  });

  it("removes anything shaped like a Resend key, even one it was not given", () => {
    const output = redactSecrets("Unauthorized: re_anotherkey987654", []);

    expect(output).toBe("Unauthorized: [REDACTED]");
  });

  it("ignores undefined secrets and short fragments that would ruin the message", () => {
    const output = redactSecrets("timeout after 5s", [undefined, null, "5s"]);

    expect(output).toBe("timeout after 5s");
  });

  it("replaces every occurrence, not just the first", () => {
    const output = redactSecrets("re_key12345678 and re_key12345678 again", [
      "re_key12345678",
    ]);

    expect(output).toBe("[REDACTED] and [REDACTED] again");
  });

  it("treats the secret as literal text, not as a regular expression", () => {
    const output = redactSecrets("token a.b+c(d) leaked", ["a.b+c(d)"]);

    expect(output).toBe("token [REDACTED] leaked");
  });
});

describe("formatOutboundEmailForConsole", () => {
  it("dumps the envelope and the text body so it can be read at a glance", () => {
    const email = buildOutboundEmail({
      message,
      context,
      from: "portal@pangostudio.com",
      to: "somos@pangostudio.com",
    });

    const dump = formatOutboundEmailForConsole(email, "console-1");

    expect(dump).toContain("console-1");
    expect(dump).toContain("somos@pangostudio.com");
    expect(dump).toContain("merchant@mi-tienda.com");
    expect(dump).toContain(
      "[Incidencia] Falla el checkout — mi-tienda.myshopify.com",
    );
    expect(dump).toContain("Al pagar con tarjeta se queda cargando.");
    // El HTML en consola sería ruido: solo se vuelca el texto.
    expect(dump).not.toContain("<strong>");
  });
});
