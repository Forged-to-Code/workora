const allowedOrigins = new Set(
  (Deno.env.get('APP_ORIGINS')?.trim() || Deno.env.get('APP_ORIGIN')?.trim() || 'http://localhost:5173')
    .split(',')
    .map(value => value.trim())
    .filter(Boolean),
);

export function corsHeaders(request: Request): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
  const origin = request.headers.get('Origin');
  if (origin && allowedOrigins.has(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}
