import { describe, expect, it } from "vitest";
import {
  ConsoleEmailSender,
  createEmailSender,
  ResendEmailSender,
} from "./sender.server";
import type { OutboundEmail } from "./outbound";

/**
 * Solo el driver `console` y la fábrica: el envío real de `ResendEmailSender` no se testea
 * aquí (haría falta red y una cuenta). Su verificación es manual, ver la spec de F05.
 */

const email: OutboundEmail = {
  from: "portal@pangostudio.com",
  to: "somos@pangostudio.com",
  replyTo: "merchant@mi-tienda.com",
  subject: "[Incidencia] Falla el checkout — mi-tienda.myshopify.com",
  text: "Cuerpo del mensaje",
  html: "<p>Cuerpo del mensaje</p>",
};

describe("ConsoleEmailSender", () => {
  it("logs the email and returns a provider id", async () => {
    const logged: string[] = [];
    const sender = new ConsoleEmailSender((line) => logged.push(line));

    const result = await sender.send(email);

    expect(result.id).toBe("console-1");
    expect(logged).toHaveLength(1);
    expect(logged[0]).toContain("[Incidencia] Falla el checkout");
    expect(logged[0]).toContain("merchant@mi-tienda.com");
  });

  it("gives each email a distinct id", async () => {
    const sender = new ConsoleEmailSender(() => {});

    expect((await sender.send(email)).id).toBe("console-1");
    expect((await sender.send(email)).id).toBe("console-2");
  });
});

describe("createEmailSender", () => {
  it("builds the console sender for the console driver", () => {
    const sender = createEmailSender({
      driver: "console",
      from: "portal@pangostudio.com",
      inbox: "somos@pangostudio.com",
    });

    expect(sender).toBeInstanceOf(ConsoleEmailSender);
  });

  it("builds the resend sender for the resend driver", () => {
    const sender = createEmailSender({
      driver: "resend",
      from: "portal@pangostudio.com",
      inbox: "somos@pangostudio.com",
      apiKey: "re_testkey123456",
    });

    expect(sender).toBeInstanceOf(ResendEmailSender);
  });
});
