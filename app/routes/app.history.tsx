import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";

import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);

  return null;
};

export default function History() {
  // Placeholder para que el enlace del NavMenu no dé 404. El listado real es F08.
  return (
    <s-page heading="Historial">
      <s-section heading="Próximamente">
        <s-paragraph>
          Aquí aparecerán los mensajes que hayas enviado y su estado de envío.
        </s-paragraph>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
