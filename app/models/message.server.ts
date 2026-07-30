import type { Message } from "@prisma/client";
import prisma from "../db.server";

// Estados del envío. `pending` al crear; `sent` o `failed` los fija F05.
// Un fallo de Resend nunca se lanza al usuario: se persiste como `failed` (regla D4).
export type MessageStatus = "pending" | "sent" | "failed";

// D-004: el MVP solo escribe `outbound`. `inbound` queda reservado para F12.
export type MessageDirection = "outbound" | "inbound";

// Metadatos del adjunto que SÍ se guardan. El contenido del archivo viaja en el email
// y se descarta: en BD jamás entra (regla C3, D-003).
export interface AttachmentMeta {
  filename: string;
  size: number;
}

export interface CreateMessageInput {
  shop: string;
  subject: string;
  // La validación de la categoría es del motor puro de F04, no de la capa de datos.
  category: string;
  body: string;
  replyToEmail: string;
  senderName?: string | null;
  senderEmail?: string | null;
  attachments?: AttachmentMeta[];
  // Solo para respuestas dentro de un hilo existente (F12). Si se omite, el mensaje
  // abre hilo y su `threadId` acaba siendo su propio `id`.
  threadId?: string;
  direction?: MessageDirection;
}

// Copia defensiva: se serializan filename y size y NADA más, aunque quien llame pase
// un objeto con el buffer dentro. Es la garantía de la regla C3 en el punto de escritura.
function serializeAttachments(attachments?: AttachmentMeta[]): string | null {
  if (!attachments || attachments.length === 0) return null;
  const meta = attachments.map(({ filename, size }) => ({ filename, size }));
  return JSON.stringify(meta);
}

export function parseAttachments(serialized: string | null): AttachmentMeta[] {
  if (!serialized) return [];
  try {
    const parsed: unknown = JSON.parse(serialized);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is AttachmentMeta =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as AttachmentMeta).filename === "string" &&
          typeof (item as AttachmentMeta).size === "number",
      )
      .map(({ filename, size }) => ({ filename, size }));
  } catch {
    // Una fila con JSON corrupto no debe tumbar el historial (F08).
    return [];
  }
}

/**
 * Guarda un mensaje en estado `pending`.
 *
 * Si no se pasa `threadId`, el mensaje abre hilo y se rellena con su propio `id`
 * (convención de F03; evita el backfill en F12). Como el `id` lo genera la inserción,
 * hacen falta dos sentencias, dentro de una transacción para que no quede ninguna fila
 * con el `threadId` a medias.
 */
export async function createMessage(
  input: CreateMessageInput,
): Promise<Message> {
  const data = {
    shop: input.shop,
    subject: input.subject,
    category: input.category,
    body: input.body,
    replyToEmail: input.replyToEmail,
    senderName: input.senderName ?? null,
    senderEmail: input.senderEmail ?? null,
    attachments: serializeAttachments(input.attachments),
    direction: input.direction ?? "outbound",
  };

  if (input.threadId) {
    return prisma.message.create({ data: { ...data, threadId: input.threadId } });
  }

  return prisma.$transaction(async (tx) => {
    const created = await tx.message.create({ data: { ...data, threadId: "" } });
    return tx.message.update({
      where: { id: created.id },
      data: { threadId: created.id },
    });
  });
}

/** Marca el mensaje como enviado. Lo llama F05 tras el OK del adaptador de email. */
export function markSent(id: string, sentAt: Date): Promise<Message> {
  return prisma.message.update({
    where: { id },
    data: { status: "sent", sentAt, errorMessage: null },
  });
}

/** Marca el mensaje como fallido guardando el motivo, nunca lanzándolo (regla D4). */
export function markFailed(id: string, errorMessage: string): Promise<Message> {
  return prisma.message.update({
    where: { id },
    data: { status: "failed", errorMessage },
  });
}

/**
 * Mensajes de UNA tienda, del más reciente al más antiguo.
 * El filtro por `shop` es obligatorio: una tienda no puede ver los mensajes de otra.
 */
export function listMessages(shop: string): Promise<Message[]> {
  return prisma.message.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Borra todos los mensajes de una tienda y devuelve cuántos.
 * La usa el webhook `shop/redact` de F10 para cumplir GDPR (regla C4).
 */
export async function deleteByShop(shop: string): Promise<number> {
  const { count } = await prisma.message.deleteMany({ where: { shop } });
  return count;
}
