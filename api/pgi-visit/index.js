const { createHmac } = process.getBuiltinModule("node:crypto");

const origin = "https://www.boreal.insure";
const destinations = ["/", "/us-lenders", "/questions", "/us-brokers", "/lenders", "/brokers"]
  .flatMap(path => [origin + path, origin + path + "#how"]);
const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");

function authorize(secret) {
  const iat = Math.floor(Date.now() / 1000);
  const claims = { kind: "service", iss: "bi-website", source: "bi-website", aud: "bi-server",
    scope: "bi:pgi:visit", silo: "BI", iat, exp: iat + 60 };
  const input = encode({ alg: "HS256", typ: "JWT" }) + "." + encode(claims);
  return input + "." + createHmac("sha256", secret).update(input).digest("base64url");
}

module.exports = async function visit(context, req) {
  const finish = status => { context.res = { status, headers: { "Cache-Control": "no-store" } }; };
  const { PGI_WEBSITE_SECRET: secret, BI_SERVER_URL: server, PGI_VISITS_ENABLED } = process.env;
  if (PGI_VISITS_ENABLED !== "true" || !secret || secret.length < 32 || !/^https:\/\/[\w.-]+$/.test(server)) return finish(404);
  const h = req.headers;
  if (req.method !== "POST" || h.origin !== origin || h["content-type"] !== "application/json") return finish(403);
  const { token, page, externalId, consent } = req.body || {};
  if (consent !== true || typeof token !== "string" || !/^[\w-]{43}$/.test(token) ||
      typeof externalId !== "string" || !/^[a-f0-9-]{36}$/i.test(externalId) || !destinations.includes(page)) return finish(400);
  // No independent contact authentication exists on a public landing page.
  // BI alone resolves the digest, expiry and revocation for verified events.
  const body = { token, page, externalId, consent, occurredAt: new Date().toISOString(),
    bot: /bot|crawler|spider|preview|scanner|headless/i.test(h["user-agent"] || ""),
    prefetch: /prefetch|prerender/i.test([h.purpose, h["sec-purpose"]].join(" ")),
    forwarded: true, identityVerified: false };
  try {
    const res = await fetch(server + "/api/v1/bi/internal/pgi/v1/visit", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(5000),
      headers: { Authorization: "Bearer " + authorize(secret), "X-Silo": "BI", "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    finish(res.status === 204 ? 204 : 502);
  } catch { finish(502); }
};
