export async function postJson<T = unknown>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });

  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;

  if (!response.ok) {
    throw new Error(data?.error ?? "Something went wrong");
  }

  return (data ?? ({} as T)) as T;
}

export async function patchJson<T = unknown>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });

  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;

  if (!response.ok) {
    throw new Error(data?.error ?? "Something went wrong");
  }

  return (data ?? ({} as T)) as T;
}

export async function deleteJson<T = unknown>(url: string): Promise<T> {
  const response = await fetch(url, { method: "DELETE" });
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;

  if (!response.ok) {
    throw new Error(data?.error ?? "Something went wrong");
  }

  return (data ?? ({} as T)) as T;
}
