import {
  buildEmailBody,
  buildEmailSubject,
  type ContactMessage,
  type MessageContext,
} from "../message-engine";

/**
 * El email listo para entregar a un `EmailSender`, y las utilidades puras que lo rodean.
 *
 * Este fichero NO tiene sufijo `.server` a propósito: no hace I/O ni lee `process.env`
 * (regla B9), así que los tests lo cubren sin arrancar nada. El transporte —Resend o
 * consola— vive en `sender.server.ts`.
 */

export interface OutboundEmail {
  from: string;
  to: string;
  /** Dirección que el merchant escribió en el formulario: al responder, se le responde a él. */
  replyTo: string;
  subject: string;
  text: string;
  html: string;
}

export interface BuildOutboundEmailInput {
  message: ContactMessage;
  context: MessageContext;
  from: string;
  to: string;
}

/**
 * Compone el email a partir del mensaje ya validado. El asunto y el cuerpo los genera el
 * motor de F04; aquí solo se le añade el sobre (from / to / replyTo).
 */
export function buildOutboundEmail({
  message,
  context,
  from,
  to,
}: BuildOutboundEmailInput): OutboundEmail {
  const { text, html } = buildEmailBody({ message, context });

  return {
    from,
    to,
    // Criterio 4 de F05: "Responder" en el correo debe escribir al merchant, no a nosotros.
    replyTo: message.replyToEmail,
    subject: buildEmailSubject({
      category: message.category,
      subject: message.subject,
      shop: context.shop,
    }),
    text,
    html,
  };
}

/** Las API keys de Resend tienen este formato. Se borran de cualquier texto que se loguee. */
const RESEND_API_KEY_PATTERN = /re_[A-Za-z0-9_-]{8,}/g;

const REDACTED = "[REDACTED]";

// Por debajo de esto un "secreto" sería un fragmento tan común que redactarlo destrozaría
// el mensaje de error sin proteger nada.
const MIN_SECRET_LENGTH = 8;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Quita secretos de un texto antes de loguearlo o de persistirlo (regla C2).
 *
 * Dos capas: los valores concretos que se le pasan (la API key en uso) y, por si el
 * proveedor devuelve en su error una key que no es la nuestra, cualquier cosa con forma
 * de API key de Resend.
 */
export function redactSecrets(
  text: string,
  secrets: Array<string | undefined | null> = [],
): string {
  let output = text;

  for (const secret of secrets) {
    const trimmed = secret?.trim();
    if (!trimmed || trimmed.length < MIN_SECRET_LENGTH) continue;
    output = output.replace(new RegExp(escapeRegExp(trimmed), "g"), REDACTED);
  }

  return output.replace(RESEND_API_KEY_PATTERN, REDACTED);
}

/**
 * Volcado legible para `ConsoleEmailSender`. Solo el cuerpo en texto: el HTML en consola
 * es ruido, y el texto es lo que permite comprobar de un vistazo lo que recibiría Pango
 * Studio (verificación manual de F05).
 */
export function formatOutboundEmailForConsole(
  email: OutboundEmail,
  providerId: string,
): string {
  return [
    "",
    "┌─ EMAIL (ConsoleEmailSender) ─────────────────────────────────",
    `│ id:       ${providerId}`,
    `│ from:     ${email.from}`,
    `│ to:       ${email.to}`,
    `│ replyTo:  ${email.replyTo}`,
    `│ subject:  ${email.subject}`,
    "├──────────────────────────────────────────────────────────────",
    ...email.text.split("\n").map((line) => `│ ${line}`),
    "└──────────────────────────────────────────────────────────────",
    "",
  ].join("\n");
}
