/*
 * Validates the auth form fields before sending them to the backend.
 * Rules mirror the backend limits and normalize email and organization name.
 * Login and signup forms use their matching schema at submit time.
 */
import { z } from "zod";

const commonFields = {
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  password: z.string().min(10, "Password must be at least 10 characters.").max(128, "Password must be at most 128 characters."),
};

export const loginSchema = z.object(commonFields);
export const signupSchema = z.object({
  ...commonFields,
  organization_name: z.string().trim().min(1, "Enter your organization name.").max(100, "Organization name must be 100 characters or fewer."),
});
