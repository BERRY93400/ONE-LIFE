const defaultOrigins = ['http://127.0.0.1:5173', 'http://localhost:5173', 'http://127.0.0.1:4173', 'http://localhost:4173'];

export function allowedOrigins(): string[] {
  const configured = Deno.env.get('ALLOWED_ORIGINS');
  if (!configured) return defaultOrigins;
  return configured.split(',').map((origin) => origin.trim()).filter(Boolean);
}

export function corsHeadersFor(req: Request): HeadersInit {
  const origin = req.headers.get('Origin') ?? '';
  const allowed = allowedOrigins().includes(origin) ? origin : '';
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin'
  };
}

export function handleOptions(req: Request): Response | null {
  if (req.method !== 'OPTIONS') return null;
  const origin = req.headers.get('Origin') ?? '';
  if (origin && !allowedOrigins().includes(origin)) {
    return new Response(JSON.stringify({ error: 'Origine non autorisée' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  return new Response('ok', { headers: corsHeadersFor(req) });
}

export function isOriginAllowed(req: Request): boolean {
  const origin = req.headers.get('Origin');
  return !origin || allowedOrigins().includes(origin);
}
