import type { LoaderFunctionArgs } from "react-router";
import { redirect, Form, useLoaderData } from "react-router";

import { login } from "../../shopify.server";

import styles from "./styles.module.css";

// Parámetros que Shopify añade al abrir la app embebida desde el admin.
// Si aparece cualquiera de ellos, la petición viene del admin y hay que
// redirigir a /app preservando TODO el query string (regla B4): sin esto
// la app se ve en blanco al abrirla desde /apps/<handle>.
const EMBEDDED_PARAMS = ["shop", "host", "embedded", "id_token"] as const;

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);

  if (EMBEDDED_PARAMS.some((param) => url.searchParams.has(param))) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  return { showForm: Boolean(login) };
};

export default function App() {
  const { showForm } = useLoaderData<typeof loader>();

  return (
    <div className={styles.index}>
      <div className={styles.content}>
        <h1 className={styles.heading}>Contacto con Pango Studio</h1>
        <p className={styles.text}>
          Escribe a tu Shopify Partner sin salir del admin de tu tienda.
        </p>
        {showForm && (
          <Form className={styles.form} method="post" action="/auth/login">
            <label className={styles.label}>
              <span>Dominio de la tienda</span>
              <input className={styles.input} type="text" name="shop" />
              <span>ej: mi-tienda.myshopify.com</span>
            </label>
            <button className={styles.button} type="submit">
              Entrar
            </button>
          </Form>
        )}
      </div>
    </div>
  );
}
