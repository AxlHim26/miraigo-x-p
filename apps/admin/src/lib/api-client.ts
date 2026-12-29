import type { ApiResponse } from "@/lib/types";

export class RequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "RequestError";
  }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("X-MiraiGo-Admin", "1");
  if (init?.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");

  const response = await fetch(path, { ...init, headers, cache: "no-store" });
  if (response.status === 204) return undefined as T;
  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/api/v1/auth/")) {
      window.location.replace("/login");
    }
    throw new RequestError(body?.message || "Yêu cầu thất bại. Vui lòng thử lại.", response.status);
  }
  if (!body) throw new RequestError("Phản hồi không hợp lệ.", 502);
  return body.data;
}
