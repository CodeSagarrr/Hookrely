/*
 * Sends session authentication requests through the shared same-origin client.
 * Request and response shapes match the backend auth contract.
 * Feature hooks own caching, mutations and navigation behavior.
 */
import { api } from "@/lib/api";

export type AuthResponse = {
  tenant: string;
  user: { id: string; email: string };
};

export interface User {
  id : string
  email : string
  tenant_name : string;
  user_created_at : string
}

export interface ApiResponse <T extends User | AuthResponse> {
  success : boolean;
  data : T
};

export type LoginInput = { email: string; password: string };
export type SignupInput = & { tenantName: string } & LoginInput;

export async function signup(input: SignupInput): Promise<ApiResponse<AuthResponse>> {
  const response = await api.post<ApiResponse<AuthResponse>>("/v1/auth/signup", input);
  return response.data;
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>("/v1/auth/login", input);
  return response.data;
}

export async function logout(): Promise<void> {
  await api.post("/v1/auth/logout");
}

export async function getMe(): Promise<ApiResponse<User>> {
  const response = await api.get<ApiResponse<User>>("/v1/auth/me");
  return response.data;
}
