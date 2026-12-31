/*
 * Renders the login or signup form and owns its validation and field errors.
 * Credentials are submitted through auth mutations and never stored in cache.
 * The desktop hero and shared form controls complete the two-column auth view.
 */
"use client";

import React, { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/shared/form-field";
import { useLogin } from "../hooks/use-login";
import { useSignup } from "../hooks/use-signup";
import { loginSchema, signupSchema } from "../schema";
import { AuthHero } from "./auth-hero";

type AuthField = "tenantName" | "email" | "password";
type AuthFormProps = { mode: "login" | "signup" };

function validationErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const errors: Partial<Record<AuthField, string>> = {};
  for (const issue of issues) {
    const field = String(issue.path[0]) as AuthField;
    errors[field] = issue.message;
  }
  return errors;
}

function apiFieldErrors(details: unknown): Partial<Record<AuthField, string>> {
  if (!Array.isArray(details)) return {};
  const errors: Partial<Record<AuthField, string>> = {};
  for (const item of details) {
    if (typeof item !== "object" || item === null) continue;
    const row = item as { field?: unknown; message?: unknown };
    if (typeof row.field === "string" && typeof row.message === "string") {
      errors[row.field as AuthField] = row.message;
    }
  }
  return errors;
}

export function AuthForm({ mode }: AuthFormProps) {
  const loginMutation = useLogin();
  const signupMutation = useSignup();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<AuthField, string>>
  >({});
  const [formError, setFormError] = useState("");
  const [retryUntil, setRetryUntil] = useState<number | null>(null);
  const [retrySeconds, setRetrySeconds] = useState(0);
  const isPending =
    mode === "login" ? loginMutation.isPending : signupMutation.isPending;

  useEffect(() => {
    if (!retryUntil) return;
    const update = () => {
      const remaining = Math.max(
        0,
        Math.ceil((retryUntil - Date.now()) / 1000),
      );
      setRetrySeconds(remaining);
      if (remaining === 0) setRetryUntil(null);
    };
    const timer = window.setInterval(update, 1000);
    update();
    return () => window.clearInterval(timer);
  }, [retryUntil]);

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.isPropagationStopped();
    event.preventDefault();
    setFormError("");
    setFieldErrors({});
    const values = new FormData(event.currentTarget);
    try {
      if (mode === "login") {
        const input = loginSchema.safeParse({
          email: values.get("email"),
          password: values.get("password"),
        });
        if (!input.success)
          return setFieldErrors(validationErrors(input.error.issues));
        await loginMutation.mutateAsync(input.data);
      } else {
        const input = signupSchema.safeParse({
          tenantName : values.get("tenantName") ,
          email: values.get("email"),
          password: values.get("password"),
        });
        if (!input.success)
          return setFieldErrors(validationErrors(input.error.issues));
        await signupMutation.mutateAsync(input.data);
      }
    } catch (error) {
      if (!(error instanceof ApiError))
        return setFormError("Unable to submit your request.");
      if (error.code === "invalid_credentials")
        return setFormError("Email or password is wrong.");
      if (error.code === "email_taken")
        return setFieldErrors({ email: error.message });
      if (error.status === 429) {
        const seconds = error.retryAfter ?? 0;
        setRetrySeconds(seconds);
        setRetryUntil(seconds > 0 ? Date.now() + seconds * 1000 : null);
        return setFormError(
          `Too many attempts. Try again in ${seconds} seconds.`,
        );
      }
      setFieldErrors(apiFieldErrors(error.details));
      setFormError(apiFieldErrors(error.details).email ? "" : error.message);
    }
  }

  return (
    <main className="grid min-h-screen bg-background p-6 lg:grid-cols-2 lg:gap-6">
      <section className="flex items-center justify-center">
        <Card className="w-full max-w-md p-6">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-base font-semibold tracking-tight"
          >
            <span
              className="h-3 w-3 rounded-full bg-brand"
              aria-hidden="true"
            />
            Hookrelay
          </Link>
          <p className="mt-2 text-sm text-muted-foreground">
            Reliable delivery, clearly in view.
          </p>
          <h1 className="mt-8 text-2xl font-semibold">
            {mode === "login" ? "Sign in" : "Create your account"}
          </h1>
          <form
            className="mt-5 grid gap-4"
            onSubmit={(event) => void submit(event)}
            noValidate
          >
            {mode === "signup" && (
              <FormField
                id="tenantName"
                name="tenantName"
                label="Tenant Name"
                autoComplete="Tenant Name"
                autoFocus
                error={fieldErrors.tenantName}
              />
            )}
            <FormField
              id="email"
              name="email"
              type="email"
              label="Email"
              autoComplete="email"
              autoFocus={mode === "login"}
              error={fieldErrors.email}
            />
            <div className="relative">
              <FormField
                id="password"
                name="password"
                type={passwordVisible ? "text" : "password"}
                label="Password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                error={fieldErrors.password}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-1 top-7 px-2"
                aria-label={passwordVisible ? "Hide password" : "Show password"}
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                {passwordVisible ? <EyeOff size={16} /> : <Eye size={16} />}
              </Button>
            </div>
            {formError && (
              <p
                role="alert"
                aria-live="polite"
                className="text-sm text-danger"
              >
                {retrySeconds > 0
                  ? `Too many attempts. Try again in ${retrySeconds} seconds.`
                  : formError}
              </p>
            )}
            <Button type="submit" disabled={isPending || retrySeconds > 0}>
              {isPending && (
                <LoaderCircle
                  size={16}
                  className="animate-spin"
                  aria-hidden="true"
                />
              )}
              {isPending
                ? "Please wait"
                : mode === "login"
                  ? "Sign in"
                  : "Create account"}
            </Button>
          </form>
          <p className="mt-5 text-center text-sm text-muted-foreground">
            {mode === "login"
              ? "New to Hookrelay? "
              : "Already have an account? "}
            <Link
              className="font-medium text-foreground underline"
              href={mode === "login" ? "/signup" : "/login"}
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </Link>
          </p>
        </Card>
      </section>
      <AuthHero />
    </main>
  );
}
