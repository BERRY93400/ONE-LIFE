import { corsHeadersFor } from './cors.ts';

export function jsonOk(req: Request, data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeadersFor(req), 'Content-Type': 'application/json' }
  });
}

export function jsonError(req: Request, status: number, message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...corsHeadersFor(req), 'Content-Type': 'application/json' }
  });
}
