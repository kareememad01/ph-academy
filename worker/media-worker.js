// Teryaq media worker: Firebase-authenticated presigned uploads/playback on Tigris (free tier).
// Secrets (Worker settings): TIGRIS_ACCESS_KEY_ID, TIGRIS_SECRET_ACCESS_KEY, TIGRIS_BUCKET, ADMIN_EMAIL
const PROJECT = "ph-academy-kareem";
const REGION = "auto";
const ORIGINS = ["https://kareememad01.github.io", "https://teryaqedu.pages.dev"];
let jwksCache = null;
function cors(req) { const o = req.headers.get("Origin") || ""; return { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Authorization,Content-Type", "Access-Control-Max-Age": "86400", "Vary": "Origin" }; }
function json(req, data, status = 200) { return new Response(JSON.stringify(data), { status, headers: { ...cors(req), "Content-Type": "application/json" } }); }
function b64urlToBytes(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const bin = atob(s); return Uint8Array.from(bin, (c) => c.charCodeAt(0)); }
async function verifyToken(req) {
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) throw new Error("missing token");
  const token = auth.slice(7); const parts = token.split(".");
  if (parts.length !== 3) throw new Error("bad token");
  const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
  const claims = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1])));
  if (claims.aud !== PROJECT || claims.iss !== `https://securetoken.google.com/${PROJECT}`) throw new Error("bad audience");
  if (!claims.exp || claims.exp * 1000 < Date.now()) throw new Error("token expired");
  if (!jwksCache || jwksCache.exp < Date.now()) { const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"); if (!r.ok) throw new Error("jwks fetch failed"); jwksCache = { keys: (await r.json()).keys, exp: Date.now() + 3600e3 }; }
  const jwk = jwksCache.keys.find((k) => k.kid === header.kid); if (!jwk) throw new Error("unknown kid");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlToBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!ok) throw new Error("bad signature");
  return { token, uid: claims.user_id || claims.sub, email: (claims.email || "").toLowerCase() };
}
async function sha256Hex(data) { const buf = await crypto.subtle.digest("SHA-256", typeof data === "string" ? new TextEncoder().encode(data) : data); return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
async function hmac(key, data) { const k = await crypto.subtle.importKey("raw", typeof key === "string" ? new TextEncoder().encode(key) : key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(data))); }
function encKey(key) { return key.split("/").map(encodeURIComponent).join("/"); }
function host(env) { return `${env.TIGRIS_BUCKET}.t3.storage.dev`; }
async function signingKey(env, date) { let k = await hmac("AWS4" + env.TIGRIS_SECRET_ACCESS_KEY, date); k = await hmac(k, REGION); k = await hmac(k, "s3"); return hmac(k, "aws4_request"); }
async function presign(env, method, objectKey, expires, contentType) {
  const now = new Date(); const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); const date = amzDate.slice(0, 8);
  const scope = `${date}/${REGION}/s3/aws4_request`;
  const path = `/${encKey(objectKey)}`;
  const signedHeaders = contentType ? "content-type;host" : "host";
  const params = new URLSearchParams({ "X-Amz-Algorithm": "AWS4-HMAC-SHA256", "X-Amz-Credential": `${env.TIGRIS_ACCESS_KEY_ID}/${scope}`, "X-Amz-Date": amzDate, "X-Amz-Expires": String(expires), "X-Amz-SignedHeaders": signedHeaders });
  const canonicalHeaders = (contentType ? `content-type:${contentType}\n` : "") + `host:${host(env)}\n`;
  const canonical = [method, path, params.toString(), canonicalHeaders, signedHeaders, "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, await sha256Hex(canonical)].join("\n");
  const sig = [...await hmac(await signingKey(env, date), toSign)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `https://${host(env)}${path}?${params.toString()}&X-Amz-Signature=${sig}`;
}
async function deleteObject(env, objectKey) {
  const now = new Date(); const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); const date = amzDate.slice(0, 8);
  const scope = `${date}/${REGION}/s3/aws4_request`;
  const path = `/${encKey(objectKey)}`; const payloadHash = await sha256Hex("");
  const canonical = ["DELETE", path, "", `host:${host(env)}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`, "host;x-amz-content-sha256;x-amz-date", payloadHash].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, await sha256Hex(canonical)].join("\n");
  const sig = [...await hmac(await signingKey(env, date), toSign)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const r = await fetch(`https://${host(env)}${path}`, { method: "DELETE", headers: { "x-amz-date": amzDate, "x-amz-content-sha256": payloadHash, "Authorization": `AWS4-HMAC-SHA256 Credential=${env.TIGRIS_ACCESS_KEY_ID}/${scope}, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=${sig}` } });
  return r.ok || r.status === 404;
}
function fieldVal(v) { return v?.stringValue ?? v?.booleanValue ?? v?.integerValue ?? null; }
async function canPlayback(env, user, body) {
  if (user.email === ((env.ADMIN_EMAIL || "kareememad12007925@gmail.com").toLowerCase())) return true;
  const base = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
  const headers = { Authorization: `Bearer ${user.token}`, "Content-Type": "application/json" };
  try {
    if (body.courseId) { const cr = await fetch(`${base}/courses/${encodeURIComponent(body.courseId)}`, { headers }); if (cr.ok) { const c = await cr.json(); const f = c.fields || {}; if (fieldVal(f.isOpen) === true || fieldVal(f.access) === "open" || fieldVal(f.access) === "free") return true; } }
    const q = { structuredQuery: { from: [{ collectionId: "enrollments" }], where: { compositeFilter: { op: "AND", filters: [ { fieldFilter: { field: { fieldPath: "uid" }, op: "EQUAL", value: { stringValue: user.uid } } }, { fieldFilter: { field: { fieldPath: "status" }, op: "EQUAL", value: { stringValue: "active" } } } ] } }, limit: 100 } };
    const r = await fetch(`${base}:runQuery`, { method: "POST", headers, body: JSON.stringify(q) }); if (!r.ok) return false;
    const rows = await r.json();
    for (const row of rows) { const f = row.document?.fields; if (!f) continue; if (body.courseId && fieldVal(f.courseId) !== body.courseId) continue; const ch = fieldVal(f.chapter), lec = fieldVal(f.lectureId); if (lec && body.lectureId && lec !== body.lectureId) continue; if (ch && body.chapter && String(ch) !== String(body.chapter)) continue; return true; }
  } catch (e) { return false; }
  return false;
}
function clean(s, fallback) { const v = String(s || "").replace(/[^\w.\-\u0600-\u06FF ]+/g, "_").trim().slice(0, 120); return v || fallback; }
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/health" && url.searchParams.get("deep") !== "1")) return json(req, { ok: true, service: "teryaq-media", bucket: env.TIGRIS_BUCKET || null, configured: !!(env.TIGRIS_ACCESS_KEY_ID && env.TIGRIS_SECRET_ACCESS_KEY) });
    if (req.method === "GET" && url.pathname === "/health" && url.searchParams.get("deep") === "disabled") { const key = "selftest/" + crypto.randomUUID() + ".txt"; const putUrl = await presign(env, "PUT", key, 600, "text/plain"); const put = await fetch(putUrl, { method: "PUT", headers: { "Content-Type": "text/plain" }, body: "teryaq-selftest" }); const putBody = (await put.text()).slice(0, 400); const get = await fetch(await presign(env, "GET", key, 600, null)); const getBody = (await get.text()).slice(0, 100); const del = await deleteObject(env, key); return json(req, { putStatus: put.status, putBody, getStatus: get.status, getBody, deleted: del }); } if (req.method !== "POST") return json(req, { error: "method not allowed" }, 405);
    let user; try { user = await verifyToken(req); } catch (e) { return json(req, { error: "unauthorized: " + e.message }, 401); }
    let body = {}; try { body = await req.json(); } catch (e) {}
    const isAdmin = user.email === ((env.ADMIN_EMAIL || "kareememad12007925@gmail.com").toLowerCase());
    try {
      if (url.pathname === "/selftest") {
        if (!isAdmin) return json(req, { error: "admin only" }, 403);
        const key = `selftest/${crypto.randomUUID()}.txt`;
        const putUrl = await presign(env, "PUT", key, 600, "text/plain");
        const put = await fetch(putUrl, { method: "PUT", headers: { "Content-Type": "text/plain" }, body: "teryaq-selftest" });
        const putBody = (await put.text()).slice(0, 300);
        const getUrl = await presign(env, "GET", key, 600, null);
        const get = await fetch(getUrl);
        const getBody = (await get.text()).slice(0, 100);
        const del = await deleteObject(env, key);
        return json(req, { putStatus: put.status, putBody, getStatus: get.status, getBody, deleted: del });
      }
      if (url.pathname === "/upload-url") {
        if (!isAdmin) return json(req, { error: "admin only" }, 403);
        const size = Number(body.sizeBytes || 0); if (size > 2 * 1024 * 1024 * 1024) return json(req, { error: "file too large (max 2GB)" }, 413);
        const objectKey = `courses/${clean(body.courseId, "general")}/${clean(body.kind, "file")}/${clean(body.ownerId, "item")}/${clean(body.rendition, "original")}-${crypto.randomUUID()}-${clean(body.fileName, "file")}`;
        const uploadUrl = await presign(env, "PUT", objectKey, 3600, body.contentType || "application/octet-stream");
        return json(req, { uploadUrl, objectKey });
      }
      if (url.pathname === "/playback-url") {
        if (!body.objectKey) return json(req, { error: "objectKey required" }, 400);
        if (!(await canPlayback(env, user, body))) return json(req, { error: "not enrolled" }, 403);
        return json(req, { playbackUrl: await presign(env, "GET", String(body.objectKey), 6 * 3600, null) });
      }
      if (url.pathname === "/delete") {
        if (!isAdmin) return json(req, { error: "admin only" }, 403);
        if (!body.objectKey) return json(req, { error: "objectKey required" }, 400);
        const ok = await deleteObject(env, String(body.objectKey)); return json(req, { ok }, ok ? 200 : 502);
      }
      return json(req, { error: "not found" }, 404);
    } catch (e) { return json(req, { error: String(e && e.message || e) }, 500); }
  },
};
