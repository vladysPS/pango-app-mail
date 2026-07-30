/**
 * Resolución de la configuración de email a partir del entorno.
 *
 * Módulo puro (regla B9): el entorno **entra como parámetro**, no se lee de `process.env`.
 * Quien lo lee de verdad es `sender.server.ts`, y así esta lógica —que es la que decide si
 * la app arranca o no— se puede testear con Vitest sin tocar variables globales.
 */

// D-005: `console` es el default de desarrollo y no necesita credenciales.
export const EMAIL_DRIVERS = ["console", "resend"] as const;

export type EmailDriver = (typeof EMAIL_DRIVERS)[number];

/** Buzón de Pango Studio. Confirmado por Vlad en F05 — cierra D-008. */
export const DEFAULT_CONTACT_INBOX_EMAIL = "somos@pangostudio.com";

/**
 * Remitente de mentira para el driver `console`. Nunca sale a la red: solo rellena la
 * cabecera `from` del volcado para que el email de consola se lea igual que el real.
 */
export const CONSOLE_FROM_FALLBACK = "contact-portal@localhost";

export type EmailConfig =
  | { driver: "console"; from: string; inbox: string }
  | { driver: "resend"; from: string; inbox: string; apiKey: string };

/**
 * Configuración inválida. Se lanza al arrancar, nunca durante un envío: un `EMAIL_SENDER`
 * mal puesto es un error de despliegue, no algo que deba degradarse en silencio.
 */
export class EmailConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailConfigError";
  }
}

export type EmailEnv = Record<string, string | undefined>;

function isEmailDriver(value: string): value is EmailDriver {
  return (EMAIL_DRIVERS as readonly string[]).includes(value);
}

function read(env: EmailEnv, key: string): string | undefined {
  const value = env[key]?.trim();
  return value ? value : undefined;
}

function requireValue(env: EmailEnv, key: string): string {
  const value = read(env, key);
  if (!value) {
    throw new EmailConfigError(
      `EMAIL_SENDER=resend requires ${key}. Set it in .env, or use EMAIL_SENDER=console for local development.`,
    );
  }
  return value;
}

/**
 * Traduce el entorno a una config utilizable, o revienta con un mensaje que dice qué falta.
 *
 * Nunca incluye el valor de un secreto en el mensaje de error (regla C2): solo el nombre
 * de la variable que hay que rellenar.
 */
export function resolveEmailConfig(env: EmailEnv): EmailConfig {
  // Sin variable = desarrollo recién clonado: `console`, y sin credenciales (D-005).
  const requested = env.EMAIL_SENDER?.trim().toLowerCase() || "console";

  if (!isEmailDriver(requested)) {
    throw new EmailConfigError(
      `Unknown EMAIL_SENDER "${requested}". Valid values: ${EMAIL_DRIVERS.join(", ")}.`,
    );
  }

  const driver = requested;

  const inbox = read(env, "CONTACT_INBOX_EMAIL") ?? DEFAULT_CONTACT_INBOX_EMAIL;

  if (driver === "console") {
    return {
      driver,
      from: read(env, "EMAIL_FROM") ?? CONSOLE_FROM_FALLBACK,
      inbox,
    };
  }

  return {
    driver,
    // En Resend el `from` tiene que ser de un dominio verificado: no hay default posible.
    from: requireValue(env, "EMAIL_FROM"),
    inbox,
    apiKey: requireValue(env, "RESEND_API_KEY"),
  };
}

/** Resumen de la config apto para loguear: dice el driver y si hay key, nunca su valor. */
export function describeEmailConfig(config: EmailConfig): string {
  const apiKey = config.driver === "resend" ? "yes" : "n/a";
  return `driver=${config.driver} from=${config.from} inbox=${config.inbox} apiKey=${apiKey}`;
}
