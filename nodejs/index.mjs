import crypto from 'node:crypto';
import express from 'express';

/**
 * Ejemplo en Node.js 18+ para crear cobros Bre-B y validar webhooks HMAC-SHA256 de Firux Pay.
 * Documentación: https://developers.firux.co
 */

export async function crearCobroBreB({
  amount,
  externalReference,
  description,
  paymentMethod = 'llave', // Buena practica: 'llave' en celular, 'qr' en computador
  pointOfSaleId = null, // Opcional: proyecta el cobro en firux.co/pantalla
  replacesChargeId = null, // Opcional: enlaza el intento previo si el cliente cambio de QR a llave
}) {
  const apiKey = process.env.FIRUX_API_KEY;
  if (!apiKey) {
    throw new Error('Define FIRUX_API_KEY en tu entorno (firux_test_... o firux_live_...).');
  }

  const payload = {
    amount, // Pesos colombianos enteros
    external_reference: externalReference,
    description,
    payment_method: paymentMethod,
  };
  if (pointOfSaleId) payload.point_of_sale_id = pointOfSaleId;
  if (replacesChargeId) payload.replaces_charge_id = replacesChargeId;

  const res = await fetch('https://api.firux.co/v1/charges', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `charge-${externalReference}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `Error HTTP ${res.status}`);
  }
  return data;
}

export function verificarFirmaFirux({ rawBody, timestamp, signatureHeader, secret }) {
  if (!/^\d+$/.test(timestamp)) return false;
  const diff = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (diff > 300) return false;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');

  return signatureHeader
    .split(',')
    .map((p) => p.trim())
    .some((parte) => {
      if (!parte.startsWith('v1=')) return false;
      const a = Buffer.from(parte.slice(3), 'utf8');
      const b = Buffer.from(expected, 'utf8');
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    });
}

// Servidor Express de ejemplo leyendo el cuerpo crudo para no alterar el HMAC.
if (process.argv[1]?.endsWith('index.mjs')) {
  const app = express();

  app.post('/webhooks/firux', express.raw({ type: 'application/json' }), (req, res) => {
    const rawBody = req.body.toString('utf8');
    const ok = verificarFirmaFirux({
      rawBody,
      timestamp: req.header('Firux-Timestamp') || '',
      signatureHeader: req.header('Firux-Signature') || '',
      secret: process.env.FIRUX_WEBHOOK_SECRET || '',
    });

    if (!ok) {
      return res.status(401).send('Firma invalida');
    }

    const eventId = req.header('Firux-Event-Id') || '';
    const event = JSON.parse(rawBody);
    if (event.type === 'charge.paid') {
      // Guarda eventId con índice único en tu BD antes de entregar el pedido.
      // Campos útiles en event.data: external_reference, amount, payer_name, payer_bank, receipt_url.
      console.log('Pago Bre-B confirmado:', eventId, event.data?.external_reference, event.data?.amount, event.data?.payer_bank);
    }

    return res.status(200).json({ received: true });
  });

  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => console.log(`Escuchando webhooks Firux Pay en puerto ${port}`));
}
