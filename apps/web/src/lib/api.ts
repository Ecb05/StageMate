export type TokenProvider = () => Promise<string | null>;

export interface ApiErrorBody {
  success?: false;
  error?: { code?: string; message?: string };
}

export interface Song {
  id: string;
  title: string;
  artist: string | null;
  album: string | null;
  language_code: string;
  source_type: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

interface ApiEnvelope<T> {
  success: true;
  data: T;
}

export function createApiClient(getToken: TokenProvider) {
  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = await getToken();
    if (!token) throw new Error("Your session has expired. Please sign in again.");

    const response = await fetch(`/api/v1${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
        Authorization: `Bearer ${token}`,
      },
    });

    const body = await response.json().catch(() => null) as ApiEnvelope<T> | ApiErrorBody | null;
    if (!response.ok) {
      const message = body && "error" in body ? body.error?.message : undefined;
      throw new Error(message || `Request failed (${response.status}).`);
    }
    if (!body || !("data" in body)) throw new Error("The API returned an unexpected response.");
    return body.data;
  }

  return {
    me: () => request<{ clerkUserId: string }>("/me"),
    songs: () => request<{ songs: Song[] }>("/songs"),
    createSong: (input: { title: string; artist?: string; language_code?: string }) =>
      request<{ song: Song }>("/songs", { method: "POST", body: JSON.stringify(input) }),
  };
}
