/*
 * Configures the browser API client and normalizes every failed response.
 * Feature API modules call this client and receive one consistent ApiError shape.
 * Requests use the same-origin /api path and include the session cookie.
 */
import axios, { type AxiosError } from "axios";

export type ApiErrorDetails = unknown;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetails;
  readonly retryAfter: number | null;

  constructor(input: {
    status: number;
    code: string;
    message: string;
    details?: ApiErrorDetails;
    retryAfter?: number | null;
  }) {
    super(input.message);
    this.name = "ApiError";
    this.status = input.status;
    this.code = input.code;
    this.details = input.details;
    this.retryAfter = input.retryAfter ?? null;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function retryAfterSeconds(error: AxiosError): number | null {
  const value = error.response?.headers?.["retry-after"];
  if (typeof value !== "string" && typeof value !== "number") return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds);
  const retryAt = Date.parse(String(value));
  return Number.isNaN(retryAt)
    ? null
    : Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
}

function toApiError(error: unknown): ApiError {
  if (!axios.isAxiosError(error)) {
    return new ApiError({
      status: 0,
      code: "network_error",
      message: "Network request failed.",
    });
  }
  const body = asRecord(error.response?.data);
  const nestedError = asRecord(body?.error);
  const status = error.response?.status ?? 0;
  const codeValue = nestedError?.code ?? body?.code;
  const messageValue = nestedError?.message ?? body?.message;
  return new ApiError({
    status,
    code:
      typeof codeValue === "string"
        ? codeValue
        : status
          ? "request_failed"
          : "network_error",
    message:
      typeof messageValue === "string"
        ? messageValue
        : error.message || "Network request failed.",
    details: nestedError?.details ?? body?.details,
    retryAfter: retryAfterSeconds(error),
  });
}

export const api = axios.create({ baseURL: "http://localhost:8080", withCredentials: true });

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(toApiError(error)),
);
