import { cookies } from "next/headers";

export type SessionUser = {
  user_id: number;
  full_name: string;
  email: string;
  created_at: string;
};

const backendUrl = process.env.BACKEND_API_URL ||
  (process.env.NODE_ENV === "development"
    ? process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
    : undefined);

export async function getServerSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get("stocksense_session")?.value;
  if (!token) return null;
  if (!backendUrl) {
    throw new Error("BACKEND_API_URL must be configured to validate server-side sessions.");
  }

  const response = await fetch(`${backendUrl}/api/auth/me`, {
    headers: { Cookie: `stocksense_session=${encodeURIComponent(token)}` },
    cache: "no-store",
  });
  if (response.status === 401) return null;
  if (!response.ok) {
    throw new Error(`Could not validate the current session (${response.status}).`);
  }
  const result = (await response.json()) as { user: SessionUser };
  return result.user;
}
