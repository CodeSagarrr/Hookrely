/*
 * Validates the auth form fields before sending them to the backend.
 * Rules mirror the backend limits and normalize email and organization name.
 * Login and signup forms use their matching schema at submit time.
 */
import zod from "zod";

const commonFields = {
  email: zod.email({ error: "Email is required!" }).trim(),

  password: zod
    .string({ error: "Password is required!" })
    .trim()
    .min(6, { error: "Password should be atleast 6 chars" })
    .max(20, { error: "Password should be maximum 20 chars" }),
};

export const loginSchema = zod.object(commonFields);
export const signupSchema = zod.object({
  tenantName: zod
    .string({ error: "Invalid tenant name format!" })
    .trim()
    .min(3, { error: "Tenant name should be atleast 3 chars" })
    .max(20, { error: "Tenant name should be maximum 20 chars" }),

  ...commonFields,
});
