type MaybeAxiosError = {
  message?: string;
  config?: { method?: string; url?: string; baseURL?: string };
  response?: { status?: number; data?: unknown };
};

export function logApiError(error: unknown, context: string): void {
  const e = error as MaybeAxiosError;
  const method = (e?.config?.method ?? 'GET').toUpperCase();
  const baseURL = e?.config?.baseURL ?? '';
  const url = e?.config?.url ?? '';
  const fullUrl = `${baseURL}${url}`;
  const status = e?.response?.status ?? 'NO_RESPONSE';
  const data = e?.response?.data ?? null;

  console.error(`[${context}] ${method} ${fullUrl} -> ${status}`);
  if (data !== null) console.error(`[${context}] response`, data);
  if (e?.message) console.error(`[${context}] message`, e.message);
}
