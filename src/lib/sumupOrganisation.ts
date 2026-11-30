// ═══════════════════════════════════════════════════════════
// SumUp par ENTREPRISE — outils SERVEUR uniquement.
// • Chaque organisation a ses propres jetons OAuth, chiffrés (AES-256-GCM) avec PAIEMENTS_CLE_CHIFFREMENT,
//   stockés dans paiement_secrets (table sans aucune politique : lisible par le seul rôle serveur).
// • Aucun repli vers les identifiants SumUp de Bella'Studio (variables SUMUP_* de src/lib/sumup.ts) :
//   ce module ne les lit jamais.
// • Les identifiants de l'APPLICATION OAuth (SUMUP_OAUTH_CLIENT_ID / SECRET) identifient Bellaïa auprès de SumUp ;
//   ils ne donnent accès à aucun compte marchand sans l'autorisation de la marchande.
// • Le mot de passe SumUp n'est jamais demandé : la connexion se fait sur la page d'autorisation de SumUp.
// Documentation : developer.sumup.com (OAuth 2.0, Checkouts, Transactions, Payouts, Refunds, Webhooks).
// ═══════════════════════════════════════════════════════════
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

export const SUMUP_API = "https://api.sumup.com";
export type Fetch = (url: string, init?: any) => Promise<{ ok: boolean; status: number; json(): Promise<any>; text(): Promise<string> }>;

// ── Chiffrement des jetons ──
export function cleChiffrement(env = process.env): Buffer | null {
  const b = env.PAIEMENTS_CLE_CHIFFREMENT ? Buffer.from(env.PAIEMENTS_CLE_CHIFFREMENT, "base64") : null;
  return b && b.length === 32 ? b : null;
}
export function chiffrer(clair: string, cle: Buffer): string {
  const iv = randomBytes(12); const c = createCipheriv("aes-256-gcm", cle, iv);
  const corps = Buffer.concat([c.update(clair, "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), corps.toString("base64")].join(".");
}
export function dechiffrer(paquet: string, cle: Buffer): string {
  const [v, iv, tag, corps] = paquet.split(".");
  if (v !== "v1") throw new Error("format de jeton inconnu");
  const d = createDecipheriv("aes-256-gcm", cle, Buffer.from(iv, "base64")); d.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(corps, "base64")), d.final()]).toString("utf8");
}
/** L'état OAuth n'est conservé qu'en empreinte (l'original circule seulement dans l'URL de SumUp). */
export const empreinte = (s: string) => createHash("sha256").update(s).digest("hex");
export const nouvelEtat = () => randomBytes(32).toString("base64url");

// ── Application OAuth Bellaïa ──
export function applicationOAuth(env = process.env): { client_id: string; client_secret: string; redirect_uri: string } | null {
  const id = env.SUMUP_OAUTH_CLIENT_ID, secret = env.SUMUP_OAUTH_CLIENT_SECRET, base = env.NEXT_PUBLIC_APP_URL;
  if (!id || !secret || !base) return null;
  return { client_id: id, client_secret: secret, redirect_uri: `${base.replace(/\/$/, "")}/api/paiements/organisation/sumup-retour` };
}
export function urlAutorisation(app: { client_id: string; redirect_uri: string }, etat: string, portees: string[]): string {
  const q = new URLSearchParams({ response_type: "code", client_id: app.client_id, redirect_uri: app.redirect_uri, scope: portees.join(" "), state: etat });
  return `${SUMUP_API}/authorize?${q.toString()}`;
}

export type Jetons = { access_token: string; refresh_token: string | null; expire_le: string; portees: string[] };

async function jetonsDepuis(r: Awaited<ReturnType<Fetch>>, ancienRefresh: string | null, maintenant: number = Date.now()): Promise<{ ok: true; jetons: Jetons } | { ok: false; erreur: string }> {
  let j: any = null; try { j = await r.json(); } catch { /* corps vide */ }
  if (!r.ok || !j?.access_token) return { ok: false, erreur: String(j?.error || `http_${r.status}`) };
  return { ok: true, jetons: {
    access_token: j.access_token,
    // Doc : conserver le dernier refresh_token renvoyé ; à défaut, garder l'ancien.
    refresh_token: j.refresh_token || ancienRefresh,
    expire_le: new Date(maintenant + (Number(j.expires_in) || 3599) * 1000).toISOString(), // même horloge que le contrôle d'expiration
    portees: String(j.scope || "").split(/\s+/).filter(Boolean),
  } };
}
export async function echangerCode(f: Fetch, app: { client_id: string; client_secret: string; redirect_uri: string }, code: string, maintenant: number = Date.now()) {
  const body = new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: app.redirect_uri, client_id: app.client_id, client_secret: app.client_secret });
  return jetonsDepuis(await f(`${SUMUP_API}/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: body.toString() }), null, maintenant);
}
export async function rafraichir(f: Fetch, app: { client_id: string; client_secret: string }, refresh: string, maintenant: number = Date.now()) {
  const body = new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh, client_id: app.client_id, client_secret: app.client_secret });
  return jetonsDepuis(await f(`${SUMUP_API}/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: body.toString() }), refresh, maintenant);
}

// ── Appels API, toujours avec le jeton de l'organisation concernée ──
async function get(f: Fetch, jeton: string, chemin: string) {
  const r = await f(`${SUMUP_API}${chemin}`, { headers: { Authorization: `Bearer ${jeton}` } });
  if (!r.ok) return { ok: false as const, status: r.status };
  return { ok: true as const, data: await r.json() };
}
/** Comptes marchands accessibles avec ce jeton (GET /v0.1/memberships, ressources de type merchant). */
export async function marchands(f: Fetch, jeton: string): Promise<{ ok: true; codes: { code: string; nom: string | null; sandbox: boolean }[] } | { ok: false; status: number }> {
  const r = await get(f, jeton, "/v0.1/memberships");
  if (r.ok === false) return { ok: false, status: r.status };
  const items: any[] = Array.isArray(r.data?.items) ? r.data.items : Array.isArray(r.data) ? r.data : [];
  return { ok: true, codes: items.filter(m => (m?.resource?.type || m?.type) === "merchant" && (m?.status ?? "accepted") !== "disabled")
    .map(m => ({ code: String(m?.resource?.id || m?.resource_id || ""), nom: m?.resource?.name ?? null, sandbox: m?.resource?.attributes?.sandbox === true })).filter(m => m.code) };
}
export const lireMarchand = (f: Fetch, jeton: string, code: string) => get(f, jeton, `/v1/merchants/${encodeURIComponent(code)}`);
export const lireCheckout = (f: Fetch, jeton: string, id: string) => get(f, jeton, `/v0.1/checkouts/${encodeURIComponent(id)}`);
export const historiqueTransactions = (f: Fetch, jeton: string, code: string, depuis: string, limite = 100) =>
  get(f, jeton, `/v2.1/merchants/${encodeURIComponent(code)}/transactions/history?${new URLSearchParams({ oldest_time: depuis, limit: String(limite), order: "ascending" })}`);
export const versements = (f: Fetch, jeton: string, code: string, du: string, au: string) =>
  get(f, jeton, `/v1.0/merchants/${encodeURIComponent(code)}/payouts?${new URLSearchParams({ start_date: du, end_date: au, format: "json" })}`);

export async function creerCheckout(f: Fetch, jeton: string, p: { checkout_reference: string; montant_centimes: number; merchant_code: string; description: string; return_url: string; redirect_url: string }) {
  const r = await f(`${SUMUP_API}/v0.1/checkouts`, { method: "POST", headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" }, body: JSON.stringify({
    checkout_reference: p.checkout_reference, amount: p.montant_centimes / 100, currency: "EUR", merchant_code: p.merchant_code,
    description: p.description.slice(0, 200), return_url: p.return_url, redirect_url: p.redirect_url, hosted_checkout: { enabled: true },
    valid_until: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
  }) });
  if (!r.ok) return { ok: false as const, status: r.status };
  return { ok: true as const, data: await r.json() };
}
export async function rembourser(f: Fetch, jeton: string, code: string, transactionId: string, centimes: number | null) {
  const r = await f(`${SUMUP_API}/v1.0/merchants/${encodeURIComponent(code)}/payments/${encodeURIComponent(transactionId)}/refunds`, {
    method: "POST", headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" }, body: centimes == null ? undefined : JSON.stringify({ amount: centimes }) });
  return { ok: r.ok, status: r.status };
}
