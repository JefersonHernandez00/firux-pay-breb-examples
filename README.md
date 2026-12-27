# Firux Pay: Ejemplos oficiales de API Bre-B y Servidor MCP (Colombia)

Ejemplos listos para copiar y adaptar en **PHP**, **Node.js** y **Python** para integrar cobros automáticos por **Bre-B** en Colombia con [Firux Pay](https://firux.co): QR, llave dinámica para pagos desde el mismo celular, verificación de webhooks firmados (`HMAC-SHA256`), modo prueba (`firux_test_...`) y conexión al **Servidor MCP remoto** para Claude, ChatGPT y n8n.

## Enlaces oficiales

- **Documentación completa de la API:** https://developers.firux.co
- **Guías técnicas por tema:**
  - [API de cobros Bre-B](https://developers.firux.co/api-bre-b)
  - [Llave dinámica Bre-B (15 min)](https://developers.firux.co/llave-dinamica)
  - [Webhooks y firma HMAC-SHA256](https://developers.firux.co/webhooks)
  - [Dispersiones Bre-B](https://developers.firux.co/dispersiones)
  - [Verificador de Pagos por API](https://developers.firux.co/verificador)
  - [Servidor MCP remoto (OAuth 2.1)](https://developers.firux.co/mcp)
- **Estado en vivo de la red Bre-B:** https://developers.firux.co/estado ([JSON](https://developers.firux.co/estado.json))
- **Especificación OpenAPI:** https://developers.firux.co/openapi.yaml
- **Plugin oficial para WordPress / WooCommerce:** https://firux.co/integraciones/woocommerce
- **Programa de Integradores (POS, ERP, SaaS):** https://firux.co/integradores

## Estructura de este repositorio

```text
firux-pay-breb-examples/
├── php/
│   ├── crear_cobro.php      # Crea un cobro Bre-B (llave dinámica o QR) con Idempotency-Key
│   └── webhook.php          # Verifica firma HMAC-SHA256, ventana de 300s y evento charge.paid
├── nodejs/
│   └── index.mjs            # Cliente Node.js 18+ y endpoint Express con express.raw()
├── python/
│   └── app.py               # Cliente Python + FastAPI con hmac.compare_digest()
└── .env.example             # Variables de entorno de ejemplo (sin credenciales reales)
```

## Prueba rápida en modo sandbox (sin dinero real)

1. Crea una cuenta en [firux.co](https://firux.co) y genera una llave de prueba (`firux_test_...`) junto con tu secreto de webhook (`whsec_...`) en **Ajustes > Conexiones API**.
2. Copia `.env.example` a `.env` y coloca tus credenciales de prueba.
3. Crea un cobro con cualquiera de los ejemplos (`php/crear_cobro.php`, `nodejs/index.mjs` o `python/app.py`).
4. Simula el pago para disparar un webhook `charge.paid` firmado real hacia tu servidor:

```bash
curl -X POST https://api.firux.co/v1/charges/TU_ID_DE_COBRO/simulate_payment \
  -H "Authorization: Bearer firux_test_tu_llave"
```

## Servidor MCP remoto de Firux Pay (Claude, ChatGPT y n8n)

- **Endpoint MCP (Streamable HTTP JSON-RPC 2.0):** `https://api.firux.co/mcp`
- **Autenticación:** OAuth 2.1 con PKCE S256 (autorizado únicamente por el dueño de la cuenta) o llave API con permisos granulares (`Authorization: Bearer`).
- **Herramientas disponibles (7 en total):** `ver_cuenta`, `consultar_saldo`, `listar_movimientos`, `listar_cobros`, `ver_cobro`, `crear_cobro`, `crear_orden_de_pago`.
- **Seguridad por diseño:** solo lectura preseleccionada por defecto y **cero herramientas ni permisos para retirar, dispersar o devolver fondos**.
- **Documentación del conector MCP:** https://developers.firux.co/mcp

---

## English Overview (for MCP Directories & Global Developers)

**Firux Pay** is a Colombian payment platform built on **Bre-B** (Colombia's instant payment rail operated by Banco de la República). This repository provides minimal, zero-bloat integration examples in **PHP**, **Node.js**, and **Python** for the Firux Pay REST API (`https://api.firux.co/v1`), HMAC-SHA256 webhook verification, and documentation links for the **Firux Pay Remote MCP Server** (`https://api.firux.co/mcp`).

- **Remote MCP URL:** `https://api.firux.co/mcp`
- **Auth:** OAuth 2.1 (PKCE S256) or scoped API Keys (`read-only` by default; no withdrawal, payout, or refund tools exist on MCP).
- **Docs:** https://developers.firux.co/mcp | **Status:** https://developers.firux.co/estado

## Licencia

MIT. Copyright (c) 2026 FIRUX PAY S.A.S.
