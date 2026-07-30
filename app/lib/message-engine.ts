import { z } from "zod";

/**
 * Motor puro del mensaje de contacto (regla B9).
 *
 * PROHIBIDO en este fichero: Prisma, `fetch`, `process.env`, `new Date()` y cualquier
 * import de un `*.server.ts`. Todo lo que dependa del mundo exterior —incluida la fecha—
 * entra como parámetro. Es lo que permite testearlo sin arrancar nada.
 */

// Las mismas cuatro categorías que documenta el modelo `Message` (F03). Aquí es donde
// se validan: la capa de datos las recibe como `string` a propósito (D-018).
export const MESSAGE_CATEGORIES = [
  "incident",
  "question",
  "improvement",
  "billing",
] as const;

export type MessageCategory = (typeof MESSAGE_CATEGORIES)[number];

// Límites de la entrada. Se exportan para que el formulario de F06 muestre el mismo
// contador de caracteres que aplica la validación, sin duplicar números.
export const SUBJECT_MIN_LENGTH = 3;
export const SUBJECT_MAX_LENGTH = 120;
export const BODY_MIN_LENGTH = 10;
export const BODY_MAX_LENGTH = 5000;

/**
 * Etiqueta humana de cada categoría para el asunto del email.
 *
 * En español y NO vía `app/i18n.ts`: este texto no lo lee el merchant en el admin, lo lee
 * el equipo de Pango Studio en su bandeja. El diccionario de F09 traduce la UI, no el
 * correo interno (ver D-020).
 */
export const CATEGORY_EMAIL_LABELS: Record<MessageCategory, string> = {
  incident: "Incidencia",
  question: "Duda",
  improvement: "Mejora",
  billing: "Facturación",
};

// Los mensajes de error son CLAVES de i18n, no texto: las resuelve F09 en la UI.
export const contactMessageSchema = z.object({
  subject: z
    .string({ error: "errors.subject.required" })
    .trim()
    .min(SUBJECT_MIN_LENGTH, { error: "errors.subject.tooShort" })
    .max(SUBJECT_MAX_LENGTH, { error: "errors.subject.tooLong" }),
  category: z.enum(MESSAGE_CATEGORIES, { error: "errors.category.invalid" }),
  body: z
    .string({ error: "errors.body.required" })
    .trim()
    .min(BODY_MIN_LENGTH, { error: "errors.body.tooShort" })
    .max(BODY_MAX_LENGTH, { error: "errors.body.tooLong" }),
  replyToEmail: z
    .string({ error: "errors.replyToEmail.required" })
    .trim()
    .pipe(z.email({ error: "errors.replyToEmail.invalid" })),
});

// El mensaje ya validado: asunto y cuerpo vienen recortados y la categoría es del enum.
export type ContactMessage = z.infer<typeof contactMessageSchema>;

/** Clave de i18n por campo. Un solo error por campo: es lo que pinta Polaris. */
export type ValidationErrors = Record<string, string>;

export type ValidationResult =
  | { ok: true; data: ContactMessage }
  | { ok: false; errors: ValidationErrors };

/**
 * Valida la entrada del formulario. Nunca lanza: devuelve el resultado como dato para que
 * la ruta lo convierta en respuesta y el test lo compruebe sin `try/catch`.
 */
export function validateContactMessage(input: unknown): ValidationResult {
  const parsed = contactMessageSchema.safeParse(input);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }

  const errors: ValidationErrors = {};
  for (const issue of parsed.error.issues) {
    // `path` vacío = error del objeto entero (p.ej. la entrada no es un objeto).
    const field = issue.path.length > 0 ? String(issue.path[0]) : "_form";
    // Se queda el primero: dos claves para el mismo campo no aportan nada a la UI.
    if (!(field in errors)) errors[field] = issue.message;
  }

  return { ok: false, errors };
}

export interface EmailSubjectInput {
  category: MessageCategory;
  subject: string;
  shop: string;
}

/**
 * Asunto del email que recibe Pango Studio.
 * Ejemplo: `[Incidencia] Falla el checkout — mi-tienda.myshopify.com`
 */
export function buildEmailSubject({
  category,
  subject,
  shop,
}: EmailSubjectInput): string {
  return `[${CATEGORY_EMAIL_LABELS[category]}] ${subject.trim()} — ${shop}`;
}

/**
 * Contexto automático del envío. Lo rellena la ruta a partir de la sesión y de la API
 * (regla B8: `plan` y `locale` se leen de Shopify, nunca se hardcodean); el motor solo
 * lo formatea. `sentAt` entra como parámetro para que el motor siga siendo determinista.
 */
export interface MessageContext {
  shop: string;
  staffName?: string | null;
  staffEmail?: string | null;
  plan?: string | null;
  locale?: string | null;
  sentAt?: Date | null;
}

export interface EmailBodyInput {
  message: ContactMessage;
  context: MessageContext;
}

export interface EmailBody {
  text: string;
  html: string;
}

/** Escapa lo que escribe el merchant antes de meterlo en el HTML (criterio 3 de F04). */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Texto del staff: `Nombre <email>`, o solo el que haya. */
function formatStaff(context: MessageContext): string | null {
  const name = context.staffName?.trim();
  const email = context.staffEmail?.trim();
  if (name && email) return `${name} <${email}>`;
  return name || email || null;
}

/**
 * Filas del bloque de contexto, en orden. Solo las que tienen valor: un campo opcional
 * ausente no deja una línea vacía en el email.
 */
function contextRows(context: MessageContext): Array<[string, string]> {
  const candidates: Array<[string, string | null | undefined]> = [
    ["Tienda", context.shop],
    ["Enviado por", formatStaff(context)],
    ["Plan", context.plan],
    ["Idioma", context.locale],
    ["Fecha", context.sentAt ? context.sentAt.toISOString() : null],
  ];

  return candidates
    .map(([label, value]) => [label, value?.trim() ?? ""] as [string, string])
    .filter(([, value]) => value.length > 0);
}

/**
 * Compone el cuerpo del email en texto y HTML. El bloque de contexto se arma aquí y no
 * en la ruta (alcance de F04), así el test cubre el formato sin tocar Shopify.
 */
export function buildEmailBody({ message, context }: EmailBodyInput): EmailBody {
  const rows = contextRows(context);
  const categoryLabel = CATEGORY_EMAIL_LABELS[message.category];

  const text = [
    `Asunto: ${message.subject}`,
    `Categoría: ${categoryLabel}`,
    `Responder a: ${message.replyToEmail}`,
    "",
    "--- Mensaje ---",
    message.body,
    "",
    "--- Contexto ---",
    ...rows.map(([label, value]) => `${label}: ${value}`),
  ].join("\n");

  const html = [
    "<div>",
    `<p><strong>Asunto:</strong> ${escapeHtml(message.subject)}<br />`,
    `<strong>Categoría:</strong> ${escapeHtml(categoryLabel)}<br />`,
    `<strong>Responder a:</strong> ${escapeHtml(message.replyToEmail)}</p>`,
    "<h2>Mensaje</h2>",
    `<p>${escapeHtml(message.body).replace(/\n/g, "<br />")}</p>`,
    "<h2>Contexto</h2>",
    "<ul>",
    ...rows.map(
      ([label, value]) =>
        `<li><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</li>`,
    ),
    "</ul>",
    "</div>",
  ].join("\n");

  return { text, html };
}
