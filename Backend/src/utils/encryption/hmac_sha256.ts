// signed_payload = "{t}.{raw_body}"
// v1 = hex( HMAC_SHA256( signing_secret, signed_payload ) )

// t is Unix time in seconds, created fresh for every attempt (including retries and replays).
// signing_secret is the endpoint's secret string, for example whsec_... (32 random bytes, base64url), used as-is as the HMAC key.
// The body is the exact bytes sent.

// POST {endpoint.url}
// Content-Type: application/json
// User-Agent: Hookrelay/1.0
// Hookrelay-Event-Id: <event uuid>
// Hookrelay-Delivery-Id: <delivery uuid>
// Hookrelay-Event-Type: order.created
// Hookrelay-Attempt: 3
// Hookrelay-Signature: t=1767225600,v1=5257a869e7ec...

// {"id":"<event uuid>","type":"order.created","created_at":"2026-11-01T10:00:00.000Z","data":{...}}

// Signing secret generation + whsec_ prefix + HMAC
import crypto from "crypto";

export function sign(secret : string, timestamp: string, body : Buffer): string | null{
  const prefix = Buffer.from(`${timestamp}.` , "utf-8");
  const signedPayload = Buffer.concat([prefix , body])

  const v1 = crypto.createHmac("sha256" , secret).update(signedPayload).digest("hex");

  return `t=${timestamp},v1=${v1}`
}

export function verify(rawBody : string , header : any, secret : string , toleranceSec : number = 300){
  const parts = Object.fromEntries(header.split(",").map((p : string) => p.split("=")));
  const t = Number(parts.t);

  if(!t || Math.abs(Date.now() / 1000) > toleranceSec) return false;

  const expected = crypto.createHmac("sha256" , secret).update(`${t}.${rawBody}`).digest("hex");

  const a = Buffer.from(expected);
  const b = Buffer.from(parts.v1 ?? "");

  return a.length === b.length && crypto.timingSafeEqual(a , b);
}