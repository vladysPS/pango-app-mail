import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";

import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  return null;
};

export default function Index() {
  // El formulario de contacto llega en F06; aquí solo queda la pantalla vacía.
  return (
    <s-page heading="Contacto">
      <s-section heading="Escríbenos">
        <s-paragraph>
          Desde aquí podrás enviar un mensaje a Pango Studio con el asunto, la
          categoría y las capturas que necesites.
        </s-paragraph>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
