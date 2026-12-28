<?php

declare(strict_types=1);

/**
 * Ejemplo mínimo en PHP 8+ para recibir y verificar webhooks HMAC-SHA256 de Firux Pay.
 * Documentación: https://developers.firux.co/webhooks
 */

$secret    = getenv('FIRUX_WEBHOOK_SECRET') ?: '';
$rawBody   = (string) file_get_contents('php://input');
$timestamp = $_SERVER['HTTP_FIRUX_TIMESTAMP'] ?? '';
$signature = $_SERVER['HTTP_FIRUX_SIGNATURE'] ?? '';
$eventId   = $_SERVER['HTTP_FIRUX_EVENT_ID'] ?? '';

if ($secret === '') {
    http_response_code(500);
    exit('Falta FIRUX_WEBHOOK_SECRET');
}

// 1. Validar ventana de 300 segundos contra replay attacks.
if (! ctype_digit($timestamp) || abs(time() - (int) $timestamp) > 300) {
    http_response_code(400);
    exit('Timestamp invalido');
}

// 2. Verificar firma HMAC-SHA256 en tiempo constante (soporta rotación con varias firmas v1=).
$esperada = hash_hmac('sha256', $timestamp . '.' . $rawBody, $secret);
$valida   = false;
foreach (explode(',', $signature) as $parte) {
    $parte = trim($parte);
    if (str_starts_with($parte, 'v1=') && hash_equals($esperada, substr($parte, 3))) {
        $valida = true;
        break;
    }
}

if (! $valida) {
    http_response_code(401);
    exit('Firma invalida');
}

$evento = json_decode($rawBody, true);
if (($evento['type'] ?? '') === 'charge.paid') {
    $referencia  = $evento['data']['external_reference'] ?? null;
    $monto       = $evento['data']['amount'] ?? null;
    $pagador     = $evento['data']['payer_name'] ?? null;
    $banco       = $evento['data']['payer_bank'] ?? null;
    $documento   = $evento['data']['payer_document'] ?? null; // enmascarado
    $comprobante = $evento['data']['receipt_url'] ?? null;

    // Importante: guarda $eventId con índice único en tu base de datos para no procesar
    // dos veces el mismo pago en caso de reintento del webhook.
    error_log(sprintf('[Firux] Pago confirmado event=%s ref=%s amount=%s payer=%s bank=%s doc=%s receipt=%s',
        $eventId, (string) $referencia, (string) $monto, (string) $pagador, (string) $banco, (string) $documento, (string) $comprobante));
}

http_response_code(200);
header('Content-Type: application/json');
echo json_encode(['received' => true]);
