/*
 * Token-styled button primitive used by shared dashboard controls.
 * It accepts native button attributes and a small set of visual variants.
 * Shared components supply labels, icons and action handlers.
 */
import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive";
  size?: "default" | "sm";
};

const variants = {
  default: "bg-primary text-primary-foreground hover:opacity-90",
  secondary: "bg-secondary text-foreground hover:bg-muted",
  outline: "border border-input bg-card text-foreground hover:bg-muted",
  ghost: "text-foreground hover:bg-accent",
  destructive: "bg-destructive text-primary-foreground hover:opacity-90",
};

export function Button({ variant = "default", size = "default", className = "", ...props }: ButtonProps) {
  const sizing = size === "sm" ? "h-8 px-3" : "h-10 px-4";
  return <button className={`inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 ${sizing} ${variants[variant]} ${className}`} {...props} />;
}
