# PRODUCT · contact-portal-partner

## Una frase

App embebida en el admin de Shopify que permite al merchant escribirnos (Pango Studio,
su Shopify Partner) un mensaje con **asunto, categoría y texto**, opcionalmente con
capturas adjuntas, y que nos llega por **email**.

## Quién la usa

| Actor | Qué hace |
|-------|----------|
| **Merchant / staff de la tienda** | Abre la app en su admin, escribe un mensaje, lo envía y consulta su historial. |
| **Pango Studio (partner)** | Recibe el email en su bandeja. No tiene backoffice propio en la v1. |

## Cómo se distribuye

**Custom / no listada.** La instalan solo las tiendas que gestionamos, vía enlace directo
del Partner Dashboard. No pasa por revisión del App Store ni tiene listing público.

> ⚠️ Punto abierto: ver `DECISIONS.md` → **D-002**. Una "custom app" de Shopify en sentido
> estricto es de **una sola tienda**. Para varias tiendas hay que usar distribución
> **pública sin listar**. Afecta a `AppDistribution` en `app/shopify.server.ts`.

## Flujo

```
Merchant en el admin
   └─► Formulario (asunto · categoría · mensaje · email respuesta · adjuntos)
         └─► Validación (motor puro)
               └─► Guardado en BD (Message)
                     └─► Envío vía Resend  ──► bandeja de Pango Studio
                           └─► Estado sent/failed visible en el historial
```

Al email le añadimos **siempre** contexto automático que el merchant no escribe:
dominio de la tienda, nombre y email del staff logueado, plan de la tienda, locale y
fecha/hora.

## Alcance v1 (MVP)

- Formulario con asunto, categoría, mensaje, email de respuesta editable y adjuntos.
- Persistencia de cada mensaje con su estado de envío.
- Historial de mensajes enviados por esa tienda.
- Admin en español e inglés.
- Envío por Resend con reintento de los fallidos.

## Fuera de alcance v1

- Hilos de respuesta / conversación bidireccional → **F12**, fase 2 (el modelo de datos
  ya se diseña para soportarlo sin migración destructiva).
- Backoffice propio de Pango Studio para gestionar los mensajes.
- Cualquier superficie en el storefront (Theme App Extension) — la app no pinta nada
  en la tienda pública.
- Billing: la app es gratuita.
- Adjuntos almacenados: viajan dentro del email, no se guardan en ningún bucket.

## Cómo sabemos que salió bien

1. Un merchant puede enviarnos un mensaje en menos de 30 s desde que abre la app.
2. Cero mensajes perdidos: todo envío fallido queda registrado y es reintentable.
3. Recibimos el email con contexto suficiente para responder sin pedir datos de vuelta.
