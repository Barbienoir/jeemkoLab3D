import type { PaymentMethod } from './types/jeemko';

/**
 * Serveur des commandes (Supabase). La clé « publishable » est faite pour être lue par tous :
 * ce sont les règles de supabase/commandes.sql qui protègent les commandes.
 */
export const SERVEUR_URL: string = import.meta.env.VITE_SUPABASE_URL || 'https://rhjphikdfpqureoujrhe.supabase.co';
export const SERVEUR_CLE: string = import.meta.env.VITE_SUPABASE_CLE || 'sb_publishable_DU0tC3bckSp1xi40imvzsA_AJHtvkm5';

/** Numéros qui reçoivent les acomptes. Vide : l’atelier donne le numéro par WhatsApp. */
export const NUMEROS_PAIEMENT: Partial<Record<PaymentMethod, string>> = {
  wave: '76 267 73 52',
  orange_money: '76 267 73 52',
};
