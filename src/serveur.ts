import type { SupabaseClient } from '@supabase/supabase-js';
import { SERVEUR_CLE, SERVEUR_URL } from './config';
import type { CartItem, NotifyChannel, Order, PaymentMethod } from './types/jeemko';

/* ---------- Client : aucune connexion, le lien secret de la commande suffit ---------- */
async function appeler<T>(nom: string, args: object): Promise<T> {
  const r = await fetch(`${SERVEUR_URL}/rest/v1/rpc/${nom}`, {
    method: 'POST',
    headers: { apikey: SERVEUR_CLE, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout?.(25_000),
  });
  if (!r.ok) throw new Error(((await r.json().catch(() => null)) as { message?: string } | null)?.message || `serveur ${r.status}`);
  return r.json() as Promise<T>;
}

export interface NouvelleCommande {
  nom: string; tel: string; adresse: string; zone: string; canal: NotifyChannel; moyen: PaymentMethod;
  etat: 'sent' | 'unpaid' | 'on_delivery'; cadeau?: boolean; devis?: string; delaiHeures: number; items: CartItem[];
}

const ENVOI = 'jeemko.envoi';
/** Un nouvel essai de la même commande garde la même clé : le serveur ne l’enregistre qu’une fois. */
export async function passerCommande(p: NouvelleCommande): Promise<Order> {
  const texte = JSON.stringify(p);
  let empreinte = 5381;
  for (let i = 0; i < texte.length; i++) empreinte = (empreinte * 33 + texte.charCodeAt(i)) | 0;
  const marque = `${texte.length}.${empreinte}`;
  let cle = '';
  try {
    const [m, c] = (sessionStorage.getItem(ENVOI) || '').split('|');
    if (m === marque) cle = c;
  } catch { /* stockage bloqué */ }
  if (!cle) {
    cle = crypto.randomUUID();
    try { sessionStorage.setItem(ENVOI, `${marque}|${cle}`); } catch { /* stockage bloqué */ }
  }
  const o = await appeler<Order>('passer_commande', { p_cle: cle, p });
  try { sessionStorage.removeItem(ENVOI); } catch { /* stockage bloqué */ }
  return o;
}
export const suivreCommandes = (jetons: string[]) => appeler<Order[]>('suivre_commandes', { p_jetons: jetons });
export const retrouverCommande = (tel: string, code: string) =>
  appeler<{ etat: 'trouvee' | 'inconnue' | 'bloquee'; commande?: Order }>('retrouver_commande', { p_tel: tel, p_code: code });
export const ecrireMessage = (jeton: string, texte: string) => appeler<Order>('ecrire_message', { p_jeton: jeton, p_texte: texte });
export const annoncerAcompte = (jeton: string, moyen: PaymentMethod) => appeler<Order>('annoncer_acompte', { p_jeton: jeton, p_moyen: moyen });
export const laisserAvis = (jeton: string, note: number, texte: string) => appeler<Order>('laisser_avis', { p_jeton: jeton, p_note: note, p_texte: texte });

/* ---------- Atelier : compte Supabase, chargé seulement ici ---------- */
export const SESSION_ATELIER = 'jeemko.atelier';
let client: Promise<SupabaseClient> | undefined;
const connexion = () =>
  (client ??= import('@supabase/supabase-js')
    .then(({ createClient }) => createClient(SERVEUR_URL, SERVEUR_CLE, { auth: { storageKey: SESSION_ATELIER, detectSessionInUrl: false } }))
    .catch((e) => { client = undefined; throw e; }));

/** « refus » : identifiants incorrects. « membre » : compte sans accès à l’atelier. */
export async function connecterAtelier(email: string, motDePasse: string): Promise<'ok' | 'refus' | 'membre'> {
  const s = await connexion();
  const { error } = await s.auth.signInWithPassword({ email, password: motDePasse });
  if (error) {
    if (error.status === 400) return 'refus';
    throw error;
  }
  const { data, error: e } = await s.rpc('est_atelier');
  if (!e && data) return 'ok';
  await s.auth.signOut({ scope: 'local' });
  if (e) throw e;
  return 'membre';
}
export const deconnecterAtelier = async () => { await (await connexion()).auth.signOut({ scope: 'local' }); };
export const sessionAtelier = async () => !!(await (await connexion()).auth.getSession()).data.session;
export const surDeconnexion = async (fn: () => void) => {
  const { data } = (await connexion()).auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') fn(); });
  return () => data.subscription.unsubscribe();
};

export interface Fiche { maj: string; commande: Order }
interface Ligne { code: string; jeton: string; maj: string; donnees: Order }
const fiche = (l: Ligne): Fiche => ({ maj: l.maj, commande: { ...l.donnees, code: l.code, trackingToken: l.jeton } });

export async function modifierCommande(code: string, champs: Partial<Order>, historique?: string, message?: string): Promise<Fiche> {
  const { data, error } = await (await connexion()).rpc('modifier_commande', { p_code: code, p_champs: champs, p_historique: historique ?? null, p_message: message ?? null });
  if (error) throw error;
  return fiche(data as Ligne);
}

const PAGE = 1000; // le serveur renvoie 1 000 lignes au plus par appel
const LOT = 50;
/** Lit la liste légère (code et version), puis seulement les commandes nouvelles ou modifiées. */
export async function lireCommandes(connues: Map<string, Fiche>): Promise<Map<string, Fiche>> {
  const s = await connexion();
  const liste: { code: string; maj: string }[] = [];
  for (let i = 0; ; i += PAGE) {
    const { data, error } = await s.from('commandes').select('code,maj').order('cree_le', { ascending: false }).order('code').range(i, i + PAGE - 1);
    if (error) throw error;
    liste.push(...data);
    if (data.length < PAGE) break;
  }
  const neuves = new Map<string, Fiche>();
  const aLire = liste.filter((v) => connues.get(v.code)?.maj !== v.maj).map((v) => v.code);
  for (let i = 0; i < aLire.length; i += LOT) {
    const { data, error } = await s.from('commandes').select('code,jeton,maj,donnees').in('code', aLire.slice(i, i + LOT));
    if (error) throw error;
    (data as Ligne[]).forEach((l) => neuves.set(l.code, fiche(l)));
  }
  const suite = new Map<string, Fiche>();
  for (const { code } of liste) {
    const f = neuves.get(code) || connues.get(code);
    if (f) suite.set(code, f);
  }
  return suite;
}
