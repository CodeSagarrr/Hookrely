/*
 * Sends session authentication requests through the shared same-origin client.
 * Request and response shapes match the backend auth contract.
 * Feature hooks own caching, mutations and navigation behavior.
 */
import { api } from "@/lib/api";

export type AuthResponse = {
  user: { id: string; email: string };
  tenant: { id: string; name: string };
};

export type LoginInput = { email: string; password: string };
export type SignupInput = LoginInput & { organization_name: string };

export async function signup(input: SignupInput): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>("/v1/auth/signup", input);
  return response.data;
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>("/v1/auth/login", input);
  return response.data;
}

export async function logout(): Promise<void> {
  await api.post("/v1/auth/logout");
}

export async function getMe(): Promise<AuthResponse> {
  const response = await api.get<AuthResponse>("/v1/auth/me");
  return response.data;
}
