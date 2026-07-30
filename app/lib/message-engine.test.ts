import { describe, expect, it } from "vitest";

import {
  BODY_MAX_LENGTH,
  BODY_MIN_LENGTH,
  SUBJECT_MAX_LENGTH,
  SUBJECT_MIN_LENGTH,
  buildEmailBody,
  buildEmailSubject,
  escapeHtml,
  validateContactMessage,
  type ContactMessage,
  type MessageContext,
} from "./message-engine";

// Entrada válida mínima. Cada test la clona cambiando solo el campo que examina.
function validInput(overrides: Record<string, unknown> = {}) {
  return {
    subject: "Falla el checkout",
    category: "incident",
    body: "El checkout devuelve un error al aplicar el descuento.",
    replyToEmail: "merchant@example.com",
    ...overrides,
  };
}

// Atajo para los tests del email: valida y devuelve el dato ya tipado.
function validMessage(overrides: Record<string, unknown> = {}): ContactMessage {
  const result = validateContactMessage(validInput(overrides));
  if (!result.ok) throw new Error(`fixture inválido: ${JSON.stringify(result.errors)}`);
  return result.data;
}

const fullContext: MessageContext = {
  shop: "mi-tienda.myshopify.com",
  staffName: "Ana Pérez",
  staffEmail: "ana@mi-tienda.com",
  plan: "Shopify Plus",
  locale: "es",
  sentAt: new Date("2026-07-30T10:15:00.000Z"),
};

describe("validateContactMessage", () => {
  it("acepta un mensaje válido y recorta los espacios", () => {
    const result = validateContactMessage(
      validInput({ subject: "  Falla el checkout  " }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.subject).toBe("Falla el checkout");
    expect(result.data.category).toBe("incident");
  });

  it("devuelve claves de i18n, no texto, y nunca lanza", () => {
    const result = validateContactMessage(validInput({ subject: "ab" }));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.subject).toBe("errors.subject.tooShort");
  });

  describe("asunto", () => {
    it(`rechaza ${SUBJECT_MIN_LENGTH - 1} caracteres y acepta ${SUBJECT_MIN_LENGTH}`, () => {
      const tooShort = validateContactMessage(
        validInput({ subject: "a".repeat(SUBJECT_MIN_LENGTH - 1) }),
      );
      const exact = validateContactMessage(
        validInput({ subject: "a".repeat(SUBJECT_MIN_LENGTH) }),
      );

      expect(tooShort.ok).toBe(false);
      expect(exact.ok).toBe(true);
    });

    it(`acepta ${SUBJECT_MAX_LENGTH} caracteres y rechaza ${SUBJECT_MAX_LENGTH + 1}`, () => {
      const exact = validateContactMessage(
        validInput({ subject: "a".repeat(SUBJECT_MAX_LENGTH) }),
      );
      const tooLong = validateContactMessage(
        validInput({ subject: "a".repeat(SUBJECT_MAX_LENGTH + 1) }),
      );

      expect(exact.ok).toBe(true);
      expect(tooLong.ok).toBe(false);
      if (tooLong.ok) return;
      expect(tooLong.errors.subject).toBe("errors.subject.tooLong");
    });

    it("un asunto de solo espacios cuenta como demasiado corto", () => {
      const result = validateContactMessage(validInput({ subject: "     " }));

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.errors.subject).toBe("errors.subject.tooShort");
    });

    it("un asunto ausente da la clave de campo obligatorio", () => {
      const result = validateContactMessage(validInput({ subject: undefined }));

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.errors.subject).toBe("errors.subject.required");
    });
  });

  describe("categoría", () => {
    it.each(["incident", "question", "improvement", "billing"])(
      "acepta %s",
      (category) => {
        expect(validateContactMessage(validInput({ category })).ok).toBe(true);
      },
    );

    it("rechaza una categoría fuera del enum", () => {
      const result = validateContactMessage(validInput({ category: "other" }));

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.errors.category).toBe("errors.category.invalid");
    });
  });

  describe("mensaje", () => {
    it(`rechaza ${BODY_MIN_LENGTH - 1} caracteres y acepta ${BODY_MIN_LENGTH}`, () => {
      const tooShort = validateContactMessage(
        validInput({ body: "a".repeat(BODY_MIN_LENGTH - 1) }),
      );
      const exact = validateContactMessage(
        validInput({ body: "a".repeat(BODY_MIN_LENGTH) }),
      );

      expect(tooShort.ok).toBe(false);
      if (tooShort.ok) return;
      expect(tooShort.errors.body).toBe("errors.body.tooShort");
      expect(exact.ok).toBe(true);
    });

    it(`acepta ${BODY_MAX_LENGTH} caracteres y rechaza ${BODY_MAX_LENGTH + 1}`, () => {
      const exact = validateContactMessage(
        validInput({ body: "a".repeat(BODY_MAX_LENGTH) }),
      );
      const tooLong = validateContactMessage(
        validInput({ body: "a".repeat(BODY_MAX_LENGTH + 1) }),
      );

      expect(exact.ok).toBe(true);
      expect(tooLong.ok).toBe(false);
      if (tooLong.ok) return;
      expect(tooLong.errors.body).toBe("errors.body.tooLong");
    });
  });

  describe("replyToEmail", () => {
    it.each([
      "sin-arroba",
      "dos@@arrobas.com",
      "espacio en@medio.com",
      "",
    ])("rechaza %j", (replyToEmail) => {
      const result = validateContactMessage(validInput({ replyToEmail }));

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.errors.replyToEmail).toBe("errors.replyToEmail.invalid");
    });

    it("acepta un email con espacios alrededor y lo recorta", () => {
      const result = validateContactMessage(
        validInput({ replyToEmail: "  merchant@example.com " }),
      );

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.data.replyToEmail).toBe("merchant@example.com");
    });
  });

  it("acumula un error por cada campo inválido", () => {
    const result = validateContactMessage({
      subject: "ab",
      category: "other",
      body: "corto",
      replyToEmail: "nope",
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual([
      "body",
      "category",
      "replyToEmail",
      "subject",
    ]);
  });

  it("una entrada que no es un objeto falla sin lanzar", () => {
    const result = validateContactMessage(null);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).length).toBeGreaterThan(0);
  });
});

describe("buildEmailSubject", () => {
  it("incluye la etiqueta de la categoría, el asunto y el dominio", () => {
    const subject = buildEmailSubject({
      category: "incident",
      subject: "Falla el checkout",
      shop: "mi-tienda.myshopify.com",
    });

    expect(subject).toBe("[Incidencia] Falla el checkout — mi-tienda.myshopify.com");
  });

  it.each([
    ["incident", "[Incidencia]"],
    ["question", "[Duda]"],
    ["improvement", "[Mejora]"],
    ["billing", "[Facturación]"],
  ] as const)("etiqueta %s como %s", (category, label) => {
    const subject = buildEmailSubject({
      category,
      subject: "Hola",
      shop: "mi-tienda.myshopify.com",
    });

    expect(subject.startsWith(`${label} `)).toBe(true);
  });
});

describe("buildEmailBody", () => {
  it("incluye el bloque de contexto completo en texto", () => {
    const { text } = buildEmailBody({
      message: validMessage(),
      context: fullContext,
    });

    expect(text).toContain("--- Contexto ---");
    expect(text).toContain("Tienda: mi-tienda.myshopify.com");
    expect(text).toContain("Enviado por: Ana Pérez <ana@mi-tienda.com>");
    expect(text).toContain("Plan: Shopify Plus");
    expect(text).toContain("Idioma: es");
    expect(text).toContain("Fecha: 2026-07-30T10:15:00.000Z");
    expect(text).toContain("El checkout devuelve un error al aplicar el descuento.");
  });

  it("omite las filas de contexto opcionales que faltan", () => {
    const { text, html } = buildEmailBody({
      message: validMessage(),
      context: { shop: "mi-tienda.myshopify.com" },
    });

    expect(text).toContain("Tienda: mi-tienda.myshopify.com");
    expect(text).not.toContain("Enviado por:");
    expect(text).not.toContain("Plan:");
    expect(text).not.toContain("Idioma:");
    expect(text).not.toContain("Fecha:");
    expect(html).not.toContain("Enviado por");
  });

  it("con solo el email del staff, lo pone sin nombre ni corchetes vacíos", () => {
    const { text } = buildEmailBody({
      message: validMessage(),
      context: { shop: "mi-tienda.myshopify.com", staffEmail: "ana@mi-tienda.com" },
    });

    expect(text).toContain("Enviado por: ana@mi-tienda.com");
    expect(text).not.toContain("<");
  });

  it("escapa el HTML del texto que escribe el merchant", () => {
    const { html, text } = buildEmailBody({
      message: validMessage({
        subject: "<script>alert(1)</script>",
        body: 'Se rompe con <img src=x onerror="alert(1)"> & compañía',
      }),
      context: fullContext,
    });

    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(html).toContain("&amp; compañía");
    // El texto plano no se escapa: ahí las etiquetas no ejecutan nada.
    expect(text).toContain("<script>alert(1)</script>");
  });

  it("convierte los saltos de línea del mensaje en <br /> en el HTML", () => {
    const { html } = buildEmailBody({
      message: validMessage({ body: "Primera línea\nSegunda línea" }),
      context: fullContext,
    });

    expect(html).toContain("Primera línea<br />Segunda línea");
  });

  it("escapa también el contexto que viene de fuera", () => {
    const { html } = buildEmailBody({
      message: validMessage(),
      context: { ...fullContext, staffName: "<b>Ana</b>" },
    });

    expect(html).not.toContain("<b>Ana</b>");
    expect(html).toContain("&lt;b&gt;Ana&lt;/b&gt;");
  });
});

describe("escapeHtml", () => {
  it("escapa los cinco caracteres peligrosos y no dobla el ampersand", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;",
    );
  });
});
