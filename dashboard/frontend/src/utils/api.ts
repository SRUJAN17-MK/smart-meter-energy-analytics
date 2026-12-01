export const API_BASE = 'http://localhost:8000';

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem('grid_token');
  } catch {
    return null;
  }
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = getAuthToken();
  const headers = new Headers(init.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const url = input.startsWith('http') ? input : `${API_BASE}${input}`;
  return fetch(url, { ...init, headers });
}
