# Firux Pay: Ejemplos oficiales de API Bre-B, OAuth 2.0, WooCommerce y Servidor MCP (Colombia)

Repositorio oficial con ejemplos mínimos listos para copiar y pegar en **cURL**, **PHP**, **Node.js** y **Python** para integrar cobros automáticos por **Bre-B** en Colombia con [Firux Pay](https://firux.co): QR, llave dinámica para celular, webhooks firmados (`HMAC-SHA256`), **Conectar con Firux Pay (OAuth 2.0 + PKCE)**, plugin oficial de **WooCommerce** y **Servidor MCP remoto** para Claude, ChatGPT y n8n.

## Inicio rápido en 30 segundos (copiar y pegar)

Genera una llave de prueba (`firux_test_...`) en **Ajustes > Conexiones API** dentro de [firux.co](https://firux.co) y prueba tu primer cobro Bre-B sin mover dinero real:

```bash
# 1. Crear un cobro Bre-B de $50.000 COP con llave dinámica (pesos enteros, sin centavos)
curl -X POST https://api.firux.co/v1/charges \
  -H "Authorization: Bearer firux_test_tu_llave" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: charge-FACT-1001" \
  -d '{
    "amount": 50000,
    "external_reference": "FACT-1001",
    "description": "Pedido #1001",
    "payment_method": "llave"
  }'

# 2. Simular el pago en sandbox (cambia chg_... por el id recibido arriba)
# Marca el cobro como PAID y dispara un webhook charge.paid firmado real hacia tu servidor
curl -X POST https://api.firux.co/v1/charges/chg_tu_id_de_prueba/simulate_payment \
  -H "Authorization: Bearer firux_test_tu_llave"
```

## Estructura de este repositorio

```text
firux-pay-breb-examples/
├── curl/
│   └── inicio_rapido.sh     # Comandos cURL listos: crear cobro, cuenta, cajas, consulta y estado
├── php/
│   ├── crear_cobro.php      # Crea cobro Bre-B (llave dinámica o QR) con Idempotency-Key
│   └── webhook.php          # Verifica firma HMAC-SHA256, ventana de 300s y evento charge.paid
├── nodejs/
│   └── index.mjs            # Cliente Node.js 18+ y endpoint Express con express.raw()
├── python/
│   └── app.py               # Cliente Python + FastAPI con hmac.compare_digest()
├── oauth/
│   └── pkce_oauth.mjs       # Flujo completo "Conectar con Firux Pay" (OAuth 2.0 + PKCE S256)
├── mcp/
│   └── server.json          # Manifiesto oficial verificado en el MCP Registry (co.firux/mcp)
├── n8n/
│   └── firux-mcp-cobro-breb.json  # Flujo importable en n8n para crear cobros Bre-B vía MCP
└── .env.example             # Variables de entorno de ejemplo (sin credenciales reales)
```

## Plugin oficial gratis para WordPress y WooCommerce (sin programar)

Si usas **WordPress + WooCommerce**, no necesitas escribir código: instala el plugin gratuito oficial directamente desde el directorio de WordPress.org y conéctalo con un botón:

- **Directorio oficial de WordPress.org:** https://wordpress.org/plugins/firux-pay-for-woocommerce/
- **Página e instrucciones paso a paso:** https://firux.co/integraciones/woocommerce
- **Qué hace:** muestra QR Bre-B en computador y llave dinámica en celular dentro del checkout de WooCommerce, y marca cada pedido como pagado automáticamente cuando el pago se confirma en el riel.

## Conectar con Firux Pay (OAuth 2.0 + PKCE S256 para plataformas, POS, ERP y SaaS)

Si construyes software usado por múltiples comercios (POS, ERP, reservas, domicilios, SaaS), cada negocio conecta su cuenta con un botón sin copiar llaves API manualmente:

- **Autorización:** `https://firux.co/oauth/authorize` (PKCE S256 obligatorio)
- **Intercambio y renovación de token:** `POST https://api.firux.co/v1/oauth/token` (`firux_oat_live_...`, vigencia 1 hora + `refresh_token`)
- **Permisos (scopes):** `charges:write`, `charges:read`, `account:read`, `balance:read`, `payment_orders:write` (**ningún permiso mueve saldo ni permite retiros**)
- **Ejemplo listo en este repo:** [`oauth/pkce_oauth.mjs`](oauth/pkce_oauth.mjs)
- **Colección oficial de Postman:** https://developers.firux.co/postman/conectar-con-firux-pay.json
- **Programa de Integradores:** https://firux.co/integradores

## Regla de oro para mejorar tu conversión (móvil vs. computador)

Si tu checkout detecta el dispositivo del cliente, crea **un solo cobro** en lugar de generar QR y llave a la vez:

- **En celular:** envía `"payment_method": "llave"` primero (la llave dinámica Bre-B se copia con 1 toque sin escanear).
- **En computador:** envía `"payment_method": "qr"` primero.
- **Si el comprador pide cambiar de método:** crea el nuevo intento enviando `"replaces_charge_id": "chg_id_anterior"` (o el sufijo `-2` en `external_reference`). Firux los vincula como hermanos sin cancelar el intento previo y sin castigar tu tasa de conversión.

## Otros endpoints útiles de la API

| Endpoint | Para qué sirve |
|---|---|
| `POST /v1/charges` | Crea un cobro Bre-B con QR (`24 h`) o llave dinámica (`15 min`, `"payment_method": "llave"`). Acepta `point_of_sale_id` (para proyectar en `firux.co/pantalla`) y `replaces_charge_id` (al cambiar entre QR y llave). |
| `GET /v1/charges/{id}` | Consulta estado (`PENDING`, `PAID`, `EXPIRED`, `FAILED`), pagador, banco y `receipt_url`. |
| `GET /v1/points-of-sale` | Lista las cajas activas del comercio para atribuir ventas y usar pantallas del cliente. |
| `POST /v1/payment_orders` | Crea una orden del **Verificador de Pagos** (`unique_amount`, `expected_payer_name`) que dispara `payment_order.paid` o `payment_order.review_required`. |
| `GET /v1/account` | Verifica si el comercio está validado, su tope por cobro, llave dinámica y plan. |
| `GET https://developers.firux.co/estado.json` | Estado público en vivo de la red Bre-B, API y webhooks (sin credenciales). |

## Códigos HTTP y reintentos de webhooks

- **Códigos HTTP:** `400` falta `Idempotency-Key`, `401` credenciales inválidas, `409` referencia ya pagada o en curso, `422` error de validación, `503` intermitencia temporal del riel Bre-B (reintenta con la misma `Idempotency-Key`).
- **Verificación de webhooks:** valida `Firux-Timestamp` (<= 300 s), firma `HMAC-SHA256` sobre `{timestamp}.{cuerpo_crudo}` con `whsec_...` en tiempo constante y deduplica por `Firux-Event-Id`.
- **Reintentos automáticos:** a los `1 min`, `5 min`, `30 min`, `2 h` y `6 h` si tu servidor no responde HTTP 200.

## Servidor MCP remoto de Firux Pay (Claude, ChatGPT y n8n)

[![Firux Pay MCP connector](https://glama.ai/mcp/connectors/co.firux/mcp/badges/score.svg)](https://glama.ai/mcp/connectors/co.firux/mcp)

- **Identificador oficial (Official MCP Registry):** [`co.firux/mcp`](https://registry.modelcontextprotocol.io/?q=firux) · **Glama Connectors:** [glama.ai/mcp/connectors/co.firux/mcp](https://glama.ai/mcp/connectors/co.firux/mcp) · **AI Catalog:** `https://firux.co/.well-known/ai-catalog.json`
- **Endpoint MCP (Streamable HTTP JSON-RPC 2.0):** `https://api.firux.co/mcp`
- **Autenticación:** OAuth 2.1 con PKCE S256 (solo el dueño de la cuenta autoriza) o llave API con permisos granulares (`Authorization: Bearer`).
- **7 herramientas disponibles:** `ver_cuenta`, `consultar_saldo`, `listar_movimientos`, `listar_cobros`, `ver_cobro`, `crear_cobro`, `crear_orden_de_pago`.
- **Seguridad por diseño:** solo lectura preseleccionada por defecto y **cero herramientas ni permisos para retirar, dispersar o devolver fondos**.
- **Flujo listo para n8n:** importa [`n8n/firux-mcp-cobro-breb.json`](n8n/firux-mcp-cobro-breb.json) y define la variable `FIRUX_API_KEY`.
- **Documentación técnica:** https://developers.firux.co/mcp

## Documentación y guías oficiales

- **Portal de desarrolladores:** https://developers.firux.co
- **Guías técnicas:** [API Bre-B](https://developers.firux.co/api-bre-b) · [Llave dinámica](https://developers.firux.co/llave-dinamica) · [Webhooks HMAC](https://developers.firux.co/webhooks) · [Dispersiones](https://developers.firux.co/dispersiones) · [Verificador por API](https://developers.firux.co/verificador) · [Servidor MCP](https://developers.firux.co/mcp)
- **Especificación OpenAPI:** [YAML](https://developers.firux.co/openapi.yaml) · [JSON](https://developers.firux.co/openapi.json)
- **Estado de Bre-B hoy en tiempo real:** https://developers.firux.co/estado
- **Guías prácticas en el blog:**
  - [Integrar pagos Bre-B en PHP, Node.js y Python con webhooks HMAC](https://firux.co/blog/integrar-bre-b-php-nodejs-python-webhooks-qr-llave-dinamica)
  - [Pasarela Bre-B para plataformas tecnológicas, SaaS, ERPs y POS](https://firux.co/blog/pasarela-bre-b-plataformas-tecnologicas-saas-erp-software-colombia)
  - [Alternativa a pasarelas tradicionales con Bre-B al 1 % en Colombia](https://firux.co/blog/alternativa-wompi-bold-epayco-payu-cobrar-bre-b-colombia)
  - [Pagos automáticos Bre-B para tiendas de recargas y pines 24/7](https://firux.co/blog/pasarela-pagos-bre-b-tiendas-recargas-videojuegos-pines-colombia)

---

## English Overview (for MCP Directories & Global Developers)

**Firux Pay** is a Colombian payment platform built on **Bre-B** (Colombia's instant payment rail operated by Banco de la República). This repository provides clean integration examples in **cURL**, **PHP**, **Node.js**, and **Python** for the Firux Pay REST API (`https://api.firux.co/v1`), **OAuth 2.0 + PKCE S256** (`Connect with Firux Pay`), **WooCommerce** ([WordPress.org plugin](https://wordpress.org/plugins/firux-pay-for-woocommerce/)), HMAC-SHA256 webhooks, and the **Firux Pay Remote MCP Server** (`https://api.firux.co/mcp`).

- **Remote MCP URL:** `https://api.firux.co/mcp` (Streamable HTTP, OAuth 2.1 PKCE S256 or scoped API key; read-only by default; zero withdrawal/payout/refund tools).
- **Docs:** https://developers.firux.co | **MCP Docs:** https://developers.firux.co/mcp | **Status:** https://developers.firux.co/estado

## Licencia

MIT. Copyright (c) 2026 FIRUX PAY S.A.S.
