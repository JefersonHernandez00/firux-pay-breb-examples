<?php

declare(strict_types=1);

/**
 * Ejemplo mínimo en PHP 8+ para crear un cobro Bre-B en Firux Pay.
 * Documentación: https://developers.firux.co/api-bre-b
 */

$apiKey = getenv('FIRUX_API_KEY') ?: '';
if ($apiKey === '') {
    fwrite(STDERR, "Define la variable de entorno FIRUX_API_KEY (firux_test_... o firux_live_...).\n");
    exit(1);
}

$pedidoId = 'PED-' . date('Ymd-His');

$payload = json_encode([
    'amount'             => 50000, // Pesos colombianos enteros ($50.000 COP)
    'external_reference' => $pedidoId,
    'description'        => 'Pedido de ejemplo ' . $pedidoId,
    // Patrón recomendado: usa "llave" si el comprador está en celular (vigencia 15 min);
    // en computador omite payment_method para mostrar QR (24 h).
    'payment_method'     => 'llave',
    // Opcional si el comprador en computador pide cambiar de QR a llave (enlaza ambos intentos):
    // 'replaces_charge_id' => 'chg_id_del_qr_anterior',
    // Opcional para POS con segunda pantalla (firux.co/pantalla): saca el UUID con GET /v1/points-of-sale
    // 'point_of_sale_id'   => 'UUID_DE_LA_CAJA',
], JSON_THROW_ON_ERROR);

$ch = curl_init('https://api.firux.co/v1/charges');
curl_setopt_array($ch, [
    CURLOPT_POST           => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 15,
    CURLOPT_HTTPHEADER     => [
        'Authorization: Bearer ' . $apiKey,
        'Content-Type: application/json',
        'Idempotency-Key: charge-' . $pedidoId,
    ],
    CURLOPT_POSTFIELDS     => $payload,
]);

$respuesta = curl_exec($ch);
$httpCode  = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

$data = json_decode((string) $respuesta, true);
if ($httpCode !== 201) {
    fwrite(STDERR, 'Error creando cobro (' . $httpCode . '): ' . ($data['error']['message'] ?? $respuesta) . "\n");
    exit(1);
}

echo "Cobro creado: " . ($data['id'] ?? '') . "\n";
echo "URL de pago:  " . ($data['payment_url'] ?? '') . "\n";
if (! empty($data['breb_key'])) {
    echo "Llave Bre-B:  " . $data['breb_key'] . "\n";
} else {
    echo "Motivo QR:    " . ($data['llave_no_disponible'] ?? 'qr_por_defecto') . "\n";
}
