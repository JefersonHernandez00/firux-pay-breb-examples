import crypto from 'node:crypto';

/**
 * Ejemplo en Node.js 18+ para "Conectar con Firux Pay" (OAuth 2.0 + PKCE S256).
 * Permite que plataformas (POS, ERP, SaaS, tiendas) conecten cuentas de comercios con un botón.
 *
 * Documentación: https://developers.firux.co/#plataformas
 * Colección Postman: https://developers.firux.co/postman/conectar-con-firux-pay.json
 */

function base64Url(buffer) {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/** 1. Genera el par PKCE S256 (guarda codeVerifier en la sesión del usuario). */
export function generarPkce() {
  const codeVerifier = base64Url(crypto.randomBytes(32));
  const codeChallenge = base64Url(
    crypto.createHash('sha256').update(codeVerifier).digest(),
  );
  return { codeVerifier, codeChallenge };
}

/** 2. Construye la URL para redirigir al dueño del comercio a autorizar tu plataforma. */
export function construirUrlAutorizacion({
  clientId,
  redirectUri,
  state,
  codeChallenge,
  scopes = ['charges:write', 'charges:read', 'account:read'],
}) {
  const url = new URL('https://firux.co/oauth/authorize');
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('scope', scopes.join(' '));
  url.searchParams.set('state', state);
  url.searchParams.set('code_challenge', codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return url.toString();
}

/** 3. Cambia el authorization code por access_token (1 h) y refresh_token. */
export async function intercambiarCodigoPorToken({
  clientId,
  clientSecret,
  code,
  redirectUri,
  codeVerifier,
}) {
  const res = await fetch('https://api.firux.co/v1/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
      code_verifier: codeVerifier,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error_description || data?.error?.message || `Error HTTP ${res.status}`);
  }
  return data; // { access_token: "firux_oat_...", refresh_token: "...", expires_in: 3600 }
}

/** 4. Renueva el access_token cuando venza usando el refresh_token. */
export async function renovarToken({ clientId, clientSecret, refreshToken }) {
  const res = await fetch('https://api.firux.co/v1/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'refresh_token',
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error_description || data?.error?.message || `Error HTTP ${res.status}`);
  }
  return data;
}

// Ejecución directa de demostración: imprime una URL de autorización lista para probar.
if (process.argv[1]?.endsWith('pkce_oauth.mjs')) {
  const { codeVerifier, codeChallenge } = generarPkce();
  const state = base64Url(crypto.randomBytes(16));
  const authUrl = construirUrlAutorizacion({
    clientId: process.env.FIRUX_OAUTH_CLIENT_ID || 'fxapp_test_tu_client_id',
    redirectUri: process.env.FIRUX_OAUTH_REDIRECT_URI || 'https://tu-plataforma.com/callback/firux',
    state,
    codeChallenge,
  });

  console.log('Guarda en sesión -> state:', state);
  console.log('Guarda en sesión -> code_verifier:', codeVerifier);
  console.log('Redirige al comercio a:\n', authUrl);
}
