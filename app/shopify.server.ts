import "@shopify/shopify-app-react-router/adapters/node";
import {
  ApiVersion,
  AppDistribution,
  shopifyApp,
} from "@shopify/shopify-app-react-router/server";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import prisma from "./db.server";

// La app no pide scopes (ver D-013), así que SCOPES suele venir vacío. `"".split(",")`
// devolvería `[""]` — un scope vacío que ensucia la comparación de scopes_update.
const scopes = (process.env.SCOPES ?? "")
  .split(",")
  .map((scope) => scope.trim())
  .filter(Boolean);

const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET || "",
  apiVersion: ApiVersion.July26,
  scopes,
  appUrl: process.env.SHOPIFY_APP_URL || "",
  authPathPrefix: "/auth",
  sessionStorage: new PrismaSessionStorage(prisma),
  // Distribución pública sin listar: instalable en N tiendas cliente sin revisión de
  // Shopify mientras no se liste en el App Store. D-002, cerrada por Vlad el 2026-07-30.
  distribution: AppDistribution.AppStore,
  future: {
    // Tokens offline expirantes: los permanentes están deprecados (regla B1).
    expiringOfflineAccessTokens: true,
    // Regla B2 (token exchange + managed install): NO hay flag que activar aquí.
    // `unstable_newEmbeddedAuthStrategy` era un flag de la era Remix; en
    // @shopify/shopify-app-react-router es el único comportamiento posible
    // (la librería solo trae las estrategias token-exchange y merchant-custom-app).
    // Ver DECISIONS.md D-010.
  },
  ...(process.env.SHOP_CUSTOM_DOMAIN
    ? { customShopDomains: [process.env.SHOP_CUSTOM_DOMAIN] }
    : {}),
});

export default shopify;
export const apiVersion = ApiVersion.July26;
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders;
export const authenticate = shopify.authenticate;
export const unauthenticated = shopify.unauthenticated;
export const login = shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
export const sessionStorage = shopify.sessionStorage;
