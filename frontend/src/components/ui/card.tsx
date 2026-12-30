/*
 * Shared card surface for auth and dashboard content.
 * Callers provide their own children and layout spacing through className.
 * The component applies only the established card token and radius.
 */
import type { HTMLAttributes } from "react";

export function Card({ className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={`rounded-xl bg-card ${className}`} {...props} />;
}
