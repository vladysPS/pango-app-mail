import { Resend } from "resend";
import {
  describeEmailConfig,
  resolveEmailConfig,
  type EmailConfig,
} from "./config";
import { formatOutboundEmailForConsole, type OutboundEmail } from "./outbound";

/**
 * Transporte del email, detrás de una interfaz (D-005).
 *
 * Dos implementaciones: `ConsoleEmailSender` (desarrollo, cero credenciales) y
 * `ResendEmailSender` (producción). La elige `EMAIL_SENDER`. Este es el único fichero de
 * la feature que toca `process.env` y la red.
 */

export type { OutboundEmail } from "./outbound";

export interface EmailSender {
  /**
   * Entrega el email y devuelve el id del proveedor.
   * Lanza si no ha podido entregarlo: el que decide qué hacer con el fallo es
   * `send-contact-message.server.ts` (regla D4), no el transporte.
   */
  send(email: OutboundEmail): Promise<{ id: string }>;
}

/** Vuelca el email a consola. Default en desarrollo: no necesita cuenta ni dominio. */
export class ConsoleEmailSender implements EmailSender {
  private counter = 0;

  // El logger entra por constructor para poder capturarlo en un test sin espiar `console`.
  constructor(private readonly log: (message: string) => void = console.log) {}

  async send(email: OutboundEmail): Promise<{ id: string }> {
    this.counter += 1;
    const id = `console-${this.counter}`;
    this.log(formatOutboundEmailForConsole(email, id));
    return { id };
  }
}

/** Envío real. Requiere `RESEND_API_KEY` y un `EMAIL_FROM` de dominio verificado. */
export class ResendEmailSender implements EmailSender {
  private readonly client: Resend;

  constructor(apiKey: string) {
    this.client = new Resend(apiKey);
  }

  async send(email: OutboundEmail): Promise<{ id: string }> {
    // El SDK no lanza en los errores de la API: los devuelve en `error`.
    const { data, error } = await this.client.emails.send({
      from: email.from,
      to: email.to,
      replyTo: email.replyTo,
      subject: email.subject,
      text: email.text,
      html: email.html,
    });

    if (error) {
      throw new Error(`Resend rejected the email: ${error.message}`);
    }

    if (!data?.id) {
      throw new Error("Resend accepted the email but returned no id");
    }

    return { id: data.id };
  }
}

export function createEmailSender(config: EmailConfig): EmailSender {
  return config.driver === "resend"
    ? new ResendEmailSender(config.apiKey)
    : new ConsoleEmailSender();
}

/**
 * Config y transporte del proceso, resueltos **al importar el módulo**.
 *
 * Es deliberado: si `EMAIL_SENDER=resend` y falta la API key, la app cae al arrancar con un
 * mensaje que dice qué variable falta, en vez de aceptar mensajes del merchant y perderlos
 * uno a uno en tiempo de ejecución (alcance de F05).
 */
export const emailConfig: EmailConfig = resolveEmailConfig(process.env);

export const emailSender: EmailSender = createEmailSender(emailConfig);

// Traza de arranque sin secretos: solo el driver activo y las direcciones (reglas C1, C2).
// En los tests no se imprime: ensuciaría la salida de Vitest sin aportar nada.
if (process.env.NODE_ENV !== "test") {
  console.log(`[email] ${describeEmailConfig(emailConfig)}`);
}
