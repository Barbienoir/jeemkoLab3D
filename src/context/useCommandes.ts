import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as serveur from '../serveur';
import type { Fiche, NouvelleCommande } from '../serveur';
import type { CustomizationConfig, NotificationItem, Order, PaymentMethod } from '../types/jeemko';
import { nowShortFr } from '../utils/format';

/**
 * Commandes enregistrées sur le serveur.
 * - Boutique : l’appareil garde les commandes du client, avec leur lien secret, et les relit.
 * - Atelier : toutes les commandes, gardées en mémoire seulement, relues toutes les 20 secondes.
 */
const PAGES_SUIVI = /^#\/(suivi|confirmation|recu|compte|paiement|notifications)(\/|\?|$)/;
const lireHash = () => {
  const h = window.location.hash;
  return { h, admin: /^#\/atelier(\/|\?|$)/.test(h), cle: PAGES_SUIVI.test(h) ? new URLSearchParams(h.split('?')[1] || '').get('cle') || '' : '' };
};
const sessionGardee = () => { try { return !!localStorage.getItem(serveur.SESSION_ATELIER); } catch { return false; } };

/** Relit tout de suite et à chaque changement de page, puis à intervalle régulier et au retour sur l’onglet. */
function useRelecture(actif: boolean, fn: () => void, delai: number, page = '') {
  useEffect(() => {
    if (!actif) return;
    fn();
    const relire = () => { if (!document.hidden) fn(); };
    const t = window.setInterval(relire, delai);
    document.addEventListener('visibilitychange', relire);
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', relire); };
  }, [actif, fn, delai, page]);
}

/** Images d’un article, absentes de la réponse du serveur au client. */
const images = (c: CustomizationConfig): Partial<CustomizationConfig> => ({
  ...(c.customLogoDataUrl ? { customLogoDataUrl: c.customLogoDataUrl } : {}),
  ...(c.ideaPhotoUrl ? { ideaPhotoUrl: c.ideaPhotoUrl } : {}),
});

/** Ajoute les commandes lues à celles de l’appareil. Le serveur ne renvoie pas les images : on garde celles de l’appareil. */
function fusionner(avant: Order[], lues: Order[]): Order[] {
  const parJeton = new Map(lues.map((o) => [o.trackingToken, o]));
  const complete = (o: Order, a?: Order): Order => ({
    ...o,
    items: o.items.map((it, i) => {
      const c = a?.items[i]?.config;
      return c ? { ...it, config: { ...it.config, ...images(c) } } : it;
    }),
  });
  const connues = new Set(avant.map((o) => o.trackingToken));
  const suite = [
    ...lues.filter((o) => !connues.has(o.trackingToken)),
    ...avant.map((a) => { const o = parJeton.get(a.trackingToken); return o ? complete(o, a) : a; }),
  ];
  return JSON.stringify(suite) === JSON.stringify(avant) ? avant : suite;
}

interface Options {
  miennes: Order[];
  setMiennes: (fn: (l: Order[]) => Order[]) => void;
  erreur: (texte: string) => void;
}

export function useCommandes({ miennes, setMiennes, erreur }: Options) {
  const [route, setRoute] = useState(lireHash);
  useEffect(() => {
    const on = () => setRoute(lireHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  /* ---------- Client ---------- */
  const refMiennes = useRef(miennes);
  refMiennes.current = miennes;
  const [lien, setLien] = useState({ cle: '', lu: false });
  const { cle } = route;
  const relireMiennes = useCallback(async () => {
    const jetons = [...new Set([cle, ...refMiennes.current.map((o) => o.trackingToken)])].filter(Boolean).slice(0, 50);
    if (!jetons.length) return;
    try {
      const lues = await serveur.suivreCommandes(jetons);
      setMiennes((l) => fusionner(l, lues));
      setLien({ cle, lu: true });
    } catch {
      setLien((x) => (x.cle === cle && x.lu ? x : { cle, lu: false }));
    }
  }, [cle, setMiennes]);
  useRelecture(PAGES_SUIVI.test(route.h), relireMiennes, 45_000, route.h);

  const recevoir = useCallback((o: Order) => { setMiennes((l) => fusionner(l, [o])); return o; }, [setMiennes]);

  /* ---------- Atelier ---------- */
  const [session, setSession] = useState<boolean | null>(null); // null : pas encore vérifiée
  const [fiches, setFiches] = useState<Map<string, Fiche> | null>(null); // null : pas encore lues
  const [panne, setPanne] = useState(false);
  const carte = useRef<Map<string, Fiche> | null>(null);
  const version = useRef(0);
  const lecture = useRef<Promise<void> | null>(null);
  const file = useRef<Promise<void>>(Promise.resolve());
  const enAttente = useRef(0);
  const poser = useCallback((m: Map<string, Fiche> | null) => { carte.current = m; setFiches(m); }, []);

  const verifier = route.admin || sessionGardee();
  useEffect(() => {
    if (!verifier || session !== null) return;
    if (!sessionGardee()) return setSession(false);
    serveur.sessionAtelier().then(setSession, () => setSession(false));
  }, [verifier, session]);
  const fermer = useCallback(() => { version.current++; poser(null); setPanne(false); setSession(false); }, [poser]);
  useEffect(() => {
    if (!session) return;
    let fin: (() => void) | undefined;
    let arrete = false;
    void serveur.surDeconnexion(fermer).then((f) => { if (arrete) f(); else fin = f; }, () => undefined);
    return () => { arrete = true; fin?.(); };
  }, [session, fermer]);

  const relireAtelier = useCallback((): Promise<void> => {
    if (enAttente.current) return Promise.resolve(); // une modification part : on relira au prochain tour
    lecture.current ??= (async () => {
      const v = version.current;
      try {
        const lues = await serveur.lireCommandes(carte.current || new Map());
        if (v === version.current) poser(lues); // sinon l’atelier a modifié une commande entre-temps
        setPanne(false);
      } catch {
        if (v === version.current) setPanne(true);
      } finally {
        lecture.current = null;
      }
    })();
    return lecture.current;
  }, [poser]);
  const relire = useCallback(() => void relireAtelier(), [relireAtelier]);
  useRelecture(session === true, relire, 20_000);

  /** Affiche la modification tout de suite, puis l’envoie. Le serveur ajoute lui-même historique et messages. */
  const modifier = useCallback(
    (code: string, fn: (o: Order) => Partial<Order>, historique?: string, message?: string) => {
      const f = carte.current?.get(code);
      if (!f) return;
      const champs = fn(f.commande);
      const now = nowShortFr();
      const o = f.commande;
      const commande: Order = {
        ...o,
        ...champs,
        history: historique ? [{ id: `h-${Date.now()}`, text: historique, actor: 'atelier', timestamp: now }, ...o.history] : o.history,
        messages: message ? [...o.messages, { id: `msg-${Date.now()}`, sender: 'atelier', text: message, timestamp: now }] : o.messages,
      };
      version.current++;
      enAttente.current++;
      poser(new Map(carte.current!).set(code, { ...f, commande }));
      file.current = file.current.then(async () => {
        try {
          const lue = await serveur.modifierCommande(code, champs, historique, message);
          enAttente.current--;
          // Une autre modification attend encore : son affichage reste, le serveur donnera la suite.
          if (!enAttente.current && carte.current) poser(new Map(carte.current).set(code, lue));
        } catch {
          enAttente.current--;
          erreur('Modification non enregistrée. Vérifiez votre connexion, puis recommencez.');
          if (carte.current) {
            poser(new Map([...carte.current].map(([k, x]) => [k, { ...x, maj: '' }])));
            await relireAtelier();
          }
        }
      });
    },
    [erreur, poser, relireAtelier],
  );

  const connecter = useCallback(async (email: string, motDePasse: string) => {
    const r = await serveur.connecterAtelier(email, motDePasse);
    if (r === 'ok') setSession(true);
    return r;
  }, []);
  const deconnecter = useCallback(() => { fermer(); serveur.deconnecterAtelier().catch(() => undefined); }, [fermer]);

  /* ---------- Commander ---------- */
  const { admin } = route;
  const commander = useCallback(
    async (p: NouvelleCommande): Promise<Order> => {
      const o = await serveur.passerCommande(p);
      if (admin) {
        if (lecture.current) await lecture.current;
        await relireAtelier();
        return o;
      }
      return recevoir({ ...o, items: o.items.map((it, i) => ({ ...it, config: { ...it.config, ...images(p.items[i].config) } })) });
    },
    [admin, recevoir, relireAtelier],
  );

  const toutes = useMemo(() => [...(fiches || new Map<string, Fiche>()).values()].map((f) => f.commande), [fiches]);
  const orders = useMemo(() => {
    if (admin) return toutes;
    if (!toutes.length) return miennes;
    const connues = new Set(miennes.map((o) => o.code));
    return [...miennes, ...toutes.filter((o) => !connues.has(o.code))]; // un reçu ouvert depuis l’atelier
  }, [admin, toutes, miennes]);

  const jetonDe = useCallback((code: string) => refMiennes.current.find((o) => o.code === code)?.trackingToken || carte.current?.get(code)?.commande.trackingToken || '', []);
  const actions = useMemo(
    () => ({
      message: async (code: string, texte: string, jeton?: string) => { recevoir(await serveur.ecrireMessage(jeton || jetonDe(code), texte)); },
      acompte: async (code: string, moyen: PaymentMethod) => recevoir(await serveur.annoncerAcompte(jetonDe(code), moyen)),
      avis: async (code: string, note: number, texte: string) => { recevoir(await serveur.laisserAvis(jetonDe(code), note, texte)); },
      retrouver: async (tel: string, code: string) => {
        const r = await serveur.retrouverCommande(tel, code);
        if (r.commande) recevoir(r.commande);
        return r.etat;
      },
    }),
    [jetonDe, recevoir],
  );

  return {
    orders,
    toutes,
    lireAtelier: carte,
    modifier,
    commander,
    actions,
    connecter,
    deconnecter,
    relireAtelier: relire,
    relireMiennes,
    session,
    atelierPret: fiches !== null,
    panne,
    /** La commande demandée peut encore arriver : lien secret en cours de lecture, ou atelier en cours d’ouverture. */
    recherche: (cle && !(lien.cle === cle)) || (!admin && verifier && session !== false && fiches === null && !panne) ? 'lecture' : cle && !lien.lu ? 'panne' : 'fini',
  } as const;
}

/* ---------- Notifications, déduites des commandes ---------- */
const instant = (id: string) => Number(id.split('-').pop()) || 0;
export function notificationsCommandes(orders: Order[], audience: 'client' | 'atelier', lues: Set<string>): NotificationItem[] {
  const out: { t: number; n: NotificationItem }[] = [];
  for (const o of orders) {
    if (audience === 'atelier' && o.archived) continue;
    const link: NotificationItem['link'] = audience === 'atelier' ? { space: 'admin', view: 'order-detail', entityId: o.code } : { space: 'client', view: 'track-detail', entityId: o.code };
    const add = (ev: { id: string; timestamp: string }, title: string, message: string) => {
      const id = `${audience}:${o.code}:${ev.id}`;
      out.push({ t: instant(ev.id), n: { id, audience, title: `${title} · ${o.code}`, message, createdAt: ev.timestamp, read: lues.has(id), link } });
    };
    o.history.forEach((h, i) => {
      const premiere = i === o.history.length - 1;
      if (audience === 'atelier') {
        if (h.actor === 'atelier') return;
        if (premiere) add(h, 'Nouvelle commande', `${o.customerName} · ${o.items.map((x) => `${x.quantity} × ${x.productName}`).join(' + ')}`);
        else add(h, /^Acompte/.test(h.text) ? 'Acompte à vérifier' : 'Paiement à la livraison', `${o.customerName} · ${h.text}`);
      } else if (premiere) add(h, 'Commande reçue', h.text);
      else if (h.actor === 'atelier') add(h, /^Paiement/.test(h.text) ? 'Mise à jour paiement' : 'Suivi mis à jour', 'Consultez votre lien de suivi pour voir l’avancement en direct.');
    });
    o.messages.forEach((m) => {
      if (m.sender === audience) return;
      add(m, audience === 'atelier' ? 'Message client' : 'Réponse de l’atelier', m.text);
    });
  }
  return out.sort((a, b) => b.t - a.t).slice(0, 100).map((x) => x.n);
}
