import { createUserClient } from './supabase.ts';

export async function requireUser(req: Request): Promise<{ id: string; email?: string } | null> {
  const authorization = req.headers.get('Authorization') ?? '';
  if (!authorization.toLowerCase().startsWith('bearer ')) return null;
  const token = authorization.slice('bearer '.length).trim();
  if (!token) return null;
  const supabase = createUserClient(req);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? undefined };
}
