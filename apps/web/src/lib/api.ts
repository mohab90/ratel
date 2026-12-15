const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const request = (accessToken: string | null | undefined) => fetch(`${apiUrl}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...options.headers
    }
  });
  let response = await request(token);
  if (response.status === 401 && typeof window !== 'undefined' && !path.startsWith('/auth/')) {
    const refreshToken = window.localStorage.getItem('retel.web.refresh');
    if (refreshToken) {
      const refresh = await fetch(`${apiUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      });
      if (refresh.ok) {
        const refreshed = await refresh.json() as { data: { accessToken: string } };
        window.localStorage.setItem('retel.web.access', refreshed.data.accessToken);
        response = await request(refreshed.data.accessToken);
      }
    }
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string } | null;
    throw new Error(body?.message ?? 'تعذر الاتصال بالخادم');
  }
  return await response.json() as T;
}

export function getToken(): string | null {
  return typeof window === 'undefined' ? null : window.localStorage.getItem('retel.web.access');
}

export async function uploadFile(url: string, file: Blob, contentType: string): Promise<void> {
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: file
  });
  if (!response.ok) throw new Error('تعذر رفع الملف');
}

