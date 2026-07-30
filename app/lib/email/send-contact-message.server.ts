import {
  createMessage,
  markFailed,
  markSent,
  type AttachmentMeta,
} from "../../models/message.server";
import type { ContactMessage, MessageContext } from "../message-engine";
import { emailConfig, emailSender, type EmailSender } from "./sender.server";
import { buildOutboundEmail, redactSecrets } from "./outbound";

/**
 * Orquesta el envío de un mensaje de contacto: persistir → enviar → marcar el resultado.
 *
 * **Nunca lanza** (regla D4). Un fallo de Resend deja el `Message` en `failed` con el
 * motivo guardado y devuelve `ok: false`, para que la ruta de F06 pinte un aviso en vez
 * de un 500.
 */

export interface SendContactMessageInput {
  /** Mensaje ya validado por el motor puro de F04. Aquí no se re-valida. */
  message: ContactMessage;
  /** Contexto automático del envío (tienda, staff, plan, locale). */
  context: Omit<MessageContext, "sentAt">;
  /**
   * Reloj del envío, inyectado por la ruta. Se usa para la fecha del email y para
   * `Message.sentAt`, así lo que se lee en el correo y lo que hay en BD coinciden.
   */
  sentAt: Date;
  /** Metadata de adjuntos. Solo nombre y tamaño llegan a BD (regla C3). F07 la rellena. */
  attachments?: AttachmentMeta[];
}

export type SendContactMessageResult =
  | { ok: true; messageId: string; providerId: string }
  | { ok: false; messageId: string | null; errorMessage: string };

// El motivo del fallo se pinta en el historial (F08): un stack trace entero no aporta.
const MAX_ERROR_LENGTH = 1000;

/** Texto de error apto para persistir: sin secretos (C2) y de longitud acotada. */
function toStoredError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const safe = redactSecrets(raw, [
    emailConfig.driver === "resend" ? emailConfig.apiKey : undefined,
  ]);
  return safe.slice(0, MAX_ERROR_LENGTH);
}

export async function sendContactMessage(
  input: SendContactMessageInput,
  sender: EmailSender = emailSender,
): Promise<SendContactMessageResult> {
  const { message, context, sentAt, attachments } = input;

  // 1. Persistir en `pending` ANTES de enviar: si el envío falla, el mensaje del merchant
  //    ya está guardado y F08 puede reintentarlo.
  let messageId: string;
  try {
    const created = await createMessage({
      shop: context.shop,
      subject: message.subject,
      category: message.category,
      body: message.body,
      replyToEmail: message.replyToEmail,
      senderName: context.staffName,
      senderEmail: context.staffEmail,
      attachments,
    });
    messageId = created.id;
  } catch (error) {
    // Sin fila en BD no hay nada que marcar: se informa y se sale.
    const errorMessage = toStoredError(error);
    console.error(`[email] could not persist message: ${errorMessage}`);
    return { ok: false, messageId: null, errorMessage };
  }

  // 2. Enviar.
  try {
    const email = buildOutboundEmail({
      message,
      context: { ...context, sentAt },
      from: emailConfig.from,
      to: emailConfig.inbox,
    });

    const { id: providerId } = await sender.send(email);
    await markSent(messageId, sentAt);
    return { ok: true, messageId, providerId };
  } catch (error) {
    const errorMessage = toStoredError(error);
    console.error(`[email] send failed for message ${messageId}: ${errorMessage}`);

    // 3. Marcar el fallo. Si incluso esto falla, se devuelve `ok: false` igualmente:
    //    hacia arriba nunca sale una excepción.
    try {
      await markFailed(messageId, errorMessage);
    } catch (markError) {
      console.error(
        `[email] could not mark message ${messageId} as failed: ${toStoredError(markError)}`,
      );
    }

    return { ok: false, messageId, errorMessage };
  }
}
