export function apiError(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

export function withApi<T extends (...args: any[]) => Promise<Response>>(handler: T): T {
  return handler;
}
