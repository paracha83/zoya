export interface AuthResult {
  authorized: boolean;
  token: string | null;
  error?: string;
}

/**
 * Verifies the Bearer JWT attached from Supabase Auth before forwarding to Cloudflare AI Gateway.
 */
export async function verifySupabaseJwt(
  request: Request,
  env: { SUPABASE_URL?: string; SUPABASE_ANON_KEY?: string }
): Promise<AuthResult> {
  const header = request.headers.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return { authorized: false, token: null, error: 'Missing Authorization Bearer token' };
  }
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    return { authorized: false, token: null, error: 'Supabase server environment not configured' };
  }
  let resp: Response;
  const baseUrl = env.SUPABASE_URL.endsWith('/') ? env.SUPABASE_URL.slice(0, -1) : env.SUPABASE_URL;
  try {
    resp = await fetch(`${baseUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: env.SUPABASE_ANON_KEY,
      },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return { authorized: false, token: null, error: 'Supabase Auth is temporarily unreachable. Check the Supabase URL and try again.' };
  }
  if (resp.status === 401 || resp.status === 403) {
    return { authorized: false, token: null, error: 'Your session has expired. Sign in again.' };
  }
  if (!resp.ok) {
    return { authorized: false, token: null, error: `Supabase Auth validation failed (${resp.status}).` };
  }
  return { authorized: true, token };
}
