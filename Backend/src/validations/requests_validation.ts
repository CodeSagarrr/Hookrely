import zod from "zod";

// Recursive JSON-compatible value so functions, undefined, or non-serializable objects are rejected
const jsonValueSchema: zod.ZodType<unknown> = zod.lazy(() =>
  zod.union([
    zod.string(),
    zod.number().finite(),
    zod.boolean(),
    zod.null(),
    zod.array(jsonValueSchema),
    zod.record(zod.string(), jsonValueSchema),
  ])
);

export const SignUpAuthSchema = zod.object({
  tenantName: zod
    .string({ error: "Invalid tenant name format!" })
    .trim()
    .min(3, { error: "Tenant name should be atleast 3 chars" })
    .max(20, { error: "Tenant name should be maximum 20 chars" }),

  email: zod.email({ error: "Email is required!" }).trim(),

  password: zod
    .string({ error: "Password is required!" })
    .trim()
    .min(6, { error: "Password should be atleast 6 chars" })
    .max(20, { error: "Password should be maximum 20 chars" }),
});

export const SignInAuthSchema = zod.object({
  email: zod.email({ error: "Email is required!" }).trim(),

  password: zod
    .string({ error: "Password is required!" })
    .trim()
    .min(6, { error: "Password should be atleast 6 chars" })
    .max(20, { error: "Password should be maximum 20 chars" }),
});

export const EndpointRequests = zod.object({
  //   url: zod.url({
  //     protocol: /^https|http$/,
  //     normalize: true,
  //     error: "Enter a valid https:// URL",
  //   }), // strict web URL (HTTPS only) + normalization

  // local

  url: zod.union([
    zod.httpUrl(),
    zod.url({ protocol: /^https?$/, hostname: /^localhost(?::\d+)?$/ }),
  ]),

  description: zod
    .string()
    .trim()
    .max(50, { error: "Description should be maximum 50 chars" })
    .optional(),
});

export const EventsRequest = zod.object({
    endpoint_id : zod.uuid({ error : "Invalid endpoint_id format!"})
    .trim()
    .max(20 , { error : "Endpoint should be maximum 20 chars"}),

    event_type : zod.string()
    .trim()
    .toLowerCase()
    .min(1, { error: "event_type is required" })
    .max(100, { error: "event_type must be 100 characters or fewer" })
    .regex(/^[a-z0-9]+([._-][a-z0-9]+)*$/i, {
      error: "event_type must use alphanumeric segments separated by ., _, or -",
    }),

    // Webhook payloads are almost always top-level JSON objects (not raw primitives/arrays)
    payload : zod.record(zod.string(), jsonValueSchema, {
      error: "payload must be a JSON object",
    })
    .refine((obj) => Buffer.byteLength(JSON.stringify(obj), "utf8") <= 256 * 1024, {
      error: "payload exceeds 256 KB limit",
    }),
})
