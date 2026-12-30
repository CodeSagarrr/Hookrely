import { Suspense } from "react";
import { AuthForm } from "@/features/auth/components/auth-form";
export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AuthForm mode="signup" />
    </Suspense>
  );
}
