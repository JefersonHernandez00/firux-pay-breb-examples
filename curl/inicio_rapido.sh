#!/usr/bin/env bash
# Comandos curl listos para copiar y pegar con la API REST de Firux Pay (Bre-B Colombia).
# Usa tu llave de prueba (firux_test_...) generada en Ajustes > Conexiones API.
# Documentación completa: https://developers.firux.co

set -euo pipefail

FIRUX_API_KEY="${FIRUX_API_KEY:-firux_test_reemplaza_con_tu_llave}"
REF="PED-$(date +%Y%m%d%H%M%S)"

echo "1) Crear cobro Bre-B de $50.000 COP con llave dinámica (15 min)..."
curl -sS -X POST https://api.firux.co/v1/charges \
  -H "Authorization: Bearer ${FIRUX_API_KEY}" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: charge-${REF}" \
  -d "{
    \"amount\": 50000,
    \"external_reference\": \"${REF}\",
    \"description\": \"Pedido de prueba ${REF}\",
    \"payment_method\": \"llave\"
  }"
echo -e "\n"

echo "2) Consultar estado de la cuenta (verificación, tope por cobro y plan)..."
curl -sS https://api.firux.co/v1/account \
  -H "Authorization: Bearer ${FIRUX_API_KEY}"
echo -e "\n"

echo "3) Listar cajas activas (para enviar point_of_sale_id y proyectar QR en /pantalla)..."
curl -sS https://api.firux.co/v1/points-of-sale \
  -H "Authorization: Bearer ${FIRUX_API_KEY}"
echo -e "\n"

echo "4) Consultar cobro por tu referencia externa..."
curl -sS "https://api.firux.co/v1/charges?external_reference=${REF}" \
  -H "Authorization: Bearer ${FIRUX_API_KEY}"
echo -e "\n"

echo "5) Consultar estado en vivo de la red Bre-B (público, sin credenciales)..."
curl -sS https://developers.firux.co/estado.json
echo -e "\n"

# 6) Simular pago en modo prueba (reemplaza CHARGE_ID por el id devuelto en el paso 1):
# curl -sS -X POST "https://api.firux.co/v1/charges/CHARGE_ID/simulate_payment" \
#   -H "Authorization: Bearer ${FIRUX_API_KEY}"
