"""Ejemplo mínimo en Python 3.10+ (FastAPI + requests) para API Bre-B y webhooks de Firux Pay.

Documentación oficial: https://developers.firux.co
"""

import hashlib
import hmac
import json
import os
import time
import requests
from fastapi import FastAPI, Header, HTTPException, Request

app = FastAPI(title="Firux Pay Bre-B Example")


def crear_cobro_breb(
    monto_cop: int,
    referencia: str,
    descripcion: str,
    metodo: str = "llave",  # Buena practica: "llave" en celular, "qr" en computador
    point_of_sale_id: str | None = None,  # Opcional: proyecta el cobro en firux.co/pantalla
    replaces_charge_id: str | None = None,  # Opcional: enlaza intento previo si cambio de QR a llave
) -> dict:
    api_key = os.environ["FIRUX_API_KEY"]
    payload: dict = {
        "amount": monto_cop,  # Pesos colombianos enteros
        "external_reference": referencia,
        "description": descripcion,
        "payment_method": metodo,
    }
    if point_of_sale_id:
        payload["point_of_sale_id"] = point_of_sale_id
    if replaces_charge_id:
        payload["replaces_charge_id"] = replaces_charge_id

    resp = requests.post(
        "https://api.firux.co/v1/charges",
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Idempotency-Key": f"charge-{referencia}",
        },
        json=payload,
        timeout=15,
    )
    resp.raise_for_status()
    return resp.json()


@app.post("/webhooks/firux")
async def webhook_firux(
    request: Request,
    firux_timestamp: str = Header(default=""),
    firux_signature: str = Header(default=""),
    firux_event_id: str = Header(default=""),
):
    secret = os.environ.get("FIRUX_WEBHOOK_SECRET", "")
    if not secret:
        raise HTTPException(status_code=500, detail="Falta FIRUX_WEBHOOK_SECRET")

    raw_body = (await request.body()).decode("utf-8")
    if not firux_timestamp.isdigit() or abs(int(time.time()) - int(firux_timestamp)) > 300:
        raise HTTPException(status_code=400, detail="Timestamp invalido")

    esperada = hmac.new(
        secret.encode("utf-8"),
        f"{firux_timestamp}.{raw_body}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    firmas = [p.strip()[3:] for p in firux_signature.split(",") if p.strip().startswith("v1=")]
    if not any(hmac.compare_digest(esperada, firma) for firma in firmas):
        raise HTTPException(status_code=401, detail="Firma invalida")

    evento = json.loads(raw_body)
    if evento.get("type") == "charge.paid":
        # Guarda firux_event_id con índice único en tu BD para evitar reprocesos.
        # Campos útiles en data: external_reference, amount, payer_name, payer_bank, receipt_url.
        datos = evento.get("data", {})
        _ = (firux_event_id, datos.get("external_reference"), datos.get("payer_name"), datos.get("receipt_url"))

    return {"received": True}
