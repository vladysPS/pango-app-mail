/// <reference types="@shopify/app-bridge-types" />
// Los elementos de App Bridge (`s-app-nav`) se declaran en @shopify/app-bridge-types,
// que solo entra en el programa de TS si algún fichero importa @shopify/app-bridge-react.
// Al retirar la demo del scaffold desapareció esa importación y `s-app-nav` dejó de
// tipar. La referencia explícita lo desacopla de qué ruta importe qué. Ver D-011.

declare module "*.css";
