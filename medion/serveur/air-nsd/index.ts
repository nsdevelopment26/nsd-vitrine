/* Purificateur d'air Govee sur l'Écran NSD (25/12/2026) : fonction Supabase « air-nsd », projet Pilotage.
   L'écran ne parle jamais à Govee directement : la clé Govee reste ici, en secret, jamais dans la page (dépôt public).
   Mise en place :
     1. secret GOVEE_API_KEY (appli Govee Home : Profil > Réglages > Demander une clé API, reçue par mail) ;
     2. publier cette fonction sous le nom « air-nsd », vérification JWT désactivée (l'accès est protégé par le code de l'écran).
     Facultatif : GOVEE_APPAREIL = identifiant de l'appareil, s'il y a plusieurs purificateurs sur le compte.
   Accès : même code que l'écran, vérifié auprès de « ecran-vitrine » (en-tête x-ecran-cle).
   Requêtes (POST, JSON) : {action:"etat"} · {action:"marche", valeur:true|false} · {action:"mode", id:"1:2"}
   Les modes viennent de ce que l'appareil déclare : rien n'est propre à un modèle.
   Limite Govee : 10 000 requêtes par jour ; l'écran en fait environ 1 500. */

const GOVEE = "https://openapi.api.govee.com/router/api/v1";
const ORIGINE = "https://nsdevelopment26.github.io";
const TRAVAIL = "devices.capabilities.work_mode";
const MARCHE = "devices.capabilities.on_off";

class Erreur extends Error {
  code: number;
  constructor(code: number, message: string) { super(message); this.code = code; }
}

const ENTETES = {
  "Access-Control-Allow-Origin": ORIGINE,
  "Access-Control-Allow-Headers": "content-type, x-ecran-cle",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const repondre = (corps: unknown, status = 200) => new Response(JSON.stringify(corps), { status, headers: ENTETES });

// ---- code de l'écran : « ecran-vitrine » le connaît déjà, on lui demande (réponse positive gardée 5 min)
const valides = new Map<string, number>();
async function verifierCode(cle: string) {
  if (!cle) throw new Erreur(401, "code manquant");
  if ((valides.get(cle) || 0) > Date.now()) return;
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/ecran-vitrine?evenements=1&cle=${encodeURIComponent(cle)}`,
    { signal: AbortSignal.timeout(10000) });
  await r.body?.cancel();
  if (r.status === 401) throw new Erreur(401, "code refusé");
  if (!r.ok) throw new Erreur(502, "vérification du code impossible");
  valides.clear();
  valides.set(cle, Date.now() + 5 * 60000);
}

// ---- Govee
async function govee(chemin: string, payload?: unknown) {
  const cle = Deno.env.get("GOVEE_API_KEY");
  if (!cle) throw new Erreur(503, "clé Govee absente");
  const r = await fetch(GOVEE + chemin, {
    method: payload ? "POST" : "GET",
    headers: { "Govee-API-Key": cle, "Content-Type": "application/json" },
    body: payload ? JSON.stringify({ requestId: crypto.randomUUID(), payload }) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) console.error("govee", chemin, r.status, (await r.clone().text().catch(() => "")).slice(0, 300));   // jamais la clé
  if (r.status === 401 || r.status === 403) throw new Erreur(502, "clé Govee refusée");
  if (r.status === 429) throw new Erreur(429, "trop de demandes à Govee");
  const d = await r.json().catch(() => null);
  if (!r.ok || !d || (d.code && d.code !== 200)) {
    console.error("govee", chemin, r.status, d?.code, d?.message ?? d?.msg);
    throw new Erreur(502, "Govee ne répond pas");
  }
  // Govee peut accepter la requête et refuser l'ordre : c'est alors écrit dans capability.state
  if (d.capability?.state?.status === "failure") throw new Erreur(409, "ordre refusé par le purificateur");
  return d;
}

// deno-lint-ignore no-explicit-any
type Objet = any;
let appareil: Objet = null, appareilJusqua = 0;
async function trouverAppareil() {
  if (appareil && appareilJusqua > Date.now()) return appareil;
  const d = await govee("/user/devices");
  const liste: Objet[] = (d.data || []).filter((a: Objet) => a.type === "devices.types.air_purifier" || /^H712/.test(a.sku || ""));
  const voulu = Deno.env.get("GOVEE_APPAREIL");
  const a = voulu ? liste.find((x) => x.device === voulu) : liste[0];
  if (!a) throw new Erreur(404, "aucun purificateur sur ce compte Govee");
  console.info("appareil", a.sku, JSON.stringify((a.capabilities || []).filter((c: Objet) => /property/.test(c.type || ""))));
  appareil = a; appareilJusqua = Date.now() + 3600000;
  return a;
}

const NOMS: Record<string, string> = { low: "Doux", medium: "Moyen", high: "Fort", sleep: "Nuit", auto: "Auto", turbo: "Turbo",
  "1": "Doux", "2": "Moyen", "3": "Fort" };
const nommer = (n: unknown) => NOMS[String(n).toLowerCase()] || String(n);

type Mode = { id: string; nom: string; workMode: number; modeValue: number };
function modesDe(a: Objet): Mode[] {
  const champs = (a.capabilities || []).find((c: Objet) => c.instance === "workMode")?.parameters?.fields || [];
  const options = (nom: string): Objet[] => champs.find((f: Objet) => f.fieldName === nom)?.options || [];
  const niveaux = options("modeValue"), modes: Mode[] = [];
  for (const m of options("workMode")) {
    if (/^custom$/i.test(m.name)) continue;   // programme réglé dans l'appli Govee : pas un bouton
    const g = niveaux.find((n) => n.name === m.name);
    if (g?.options?.length) {
      for (const n of g.options) modes.push({ id: `${m.value}:${n.value}`, nom: nommer(n.name ?? n.value), workMode: m.value, modeValue: n.value });
    } else {
      const v = g?.defaultValue ?? 0;
      modes.push({ id: `${m.value}:${v}`, nom: nommer(m.name), workMode: m.value, modeValue: v });
    }
  }
  return modes;
}

// valeur nue, ou rangée dans {value: …} selon les modèles
function nombre(v: Objet): number | null {
  if (v && typeof v === "object") v = v.value;
  if (v === null || v === undefined || v === "") return null;
  return Number.isFinite(Number(v)) ? Number(v) : null;
}

async function etat() {
  const a = await trouverAppareil();
  const d = await govee("/device/state", { sku: a.sku, device: a.device });
  const lire = (i: string) => (d.payload?.capabilities || []).find((c: Objet) => c.instance === i)?.state?.value;
  console.info("indice", a.sku, JSON.stringify(lire("airQuality")), "marche", JSON.stringify(lire("powerSwitch")));   // suivi de l'échelle Govee
  const w = lire("workMode"), modes = modesDe(a), enLigne = lire("online");
  const memes = modes.filter((m) => m.workMode === w?.workMode);
  const actif = memes.length > 1 ? memes.find((m) => m.modeValue === w?.modeValue) : memes[0];
  return {
    modele: a.sku,
    en_ligne: enLigne !== false && enLigne !== 0 && enLigne !== "false",
    allume: nombre(lire("powerSwitch")) === 1,
    air: nombre(lire("airQuality")),        // indice Govee, pas des µg/m³ : plus bas = plus pur ; null = pas de capteur
    filtre: nombre(lire("filterLifeTime")), // % restant ; null = non communiqué
    mode: actif?.id ?? null,
    modes: modes.map(({ id, nom }) => ({ id, nom })),
  };
}

async function commander(type: string, instance: string, value: unknown) {
  const a = await trouverAppareil();
  await govee("/device/control", { sku: a.sku, device: a.device, capability: { type, instance, value } });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: ENTETES });
  if (req.method !== "POST") return repondre({ erreur: "méthode refusée" }, 405);
  try {
    await verifierCode(req.headers.get("x-ecran-cle") || "");
    const q = await req.json().catch(() => null);
    if (q?.action === "etat") return repondre(await etat());
    if (q?.action === "marche" && typeof q.valeur === "boolean") {
      await commander(MARCHE, "powerSwitch", q.valeur ? 1 : 0);
      return repondre({ ok: true });
    }
    if (q?.action === "mode") {
      const m = modesDe(await trouverAppareil()).find((x) => x.id === q.id);
      if (!m) throw new Erreur(400, "mode inconnu");
      await commander(TRAVAIL, "workMode", { workMode: m.workMode, modeValue: m.modeValue });
      return repondre({ ok: true });
    }
    throw new Erreur(400, "demande inconnue");
  } catch (e) {
    if (e instanceof Erreur && e.code !== 401) console.error("air-nsd", e.code, e.message);
    if (e instanceof Erreur) return repondre({ erreur: e.message }, e.code);
    console.error("air-nsd", e);
    return repondre({ erreur: "service injoignable" }, 502);
  }
});
