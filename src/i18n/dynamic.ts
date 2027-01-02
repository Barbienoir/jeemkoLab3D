import type { Lang } from './lang';

/**
 * Textes enregistrés en français (historique, notifications, messages courts, dates).
 * Les écrans passent leurs propres textes par useTr() ; ici on traduit ce qui vient des données.
 */
const EXACT: Record<string, string> = {
  'Ajouté au panier': 'Added to cart',
  'Ajouté aux favoris': 'Added to favorites',
  'Retiré des favoris': 'Removed from favorites',
  'Modifications enregistrées': 'Changes saved',
  'Reçu téléchargé': 'Receipt downloaded',
  'Message envoyé': 'Message sent',
  'Lien copié': 'Link copied',
  'Numéro copié': 'Number copied',
  'Modification non enregistrée. Vérifiez votre connexion, puis recommencez.': 'Change not saved. Check your connection, then try again.',
  'Message non envoyé. Vérifiez votre connexion, puis recommencez.': 'Message not sent. Check your connection, then try again.',
  'Avis non envoyé. Vérifiez votre connexion, puis recommencez.': 'Review not sent. Check your connection, then try again.',
  'Commande non créée. Vérifiez votre connexion, puis recommencez.': 'Order not created. Check your connection, then try again.',
  'Adresse copiée': 'Address copied',
  'Code envoyé': 'Code sent',
  'Fichier ajouté': 'File added',
  'Fichier téléchargé': 'File downloaded',
  'Création sauvegardée': 'Creation saved',
  'Avis envoyé, merci !': 'Review sent, thank you!',
  'Vous êtes déconnecté': 'You are signed out',
  'Réglages rétablis': 'Settings restored',
  'Supprimé': 'Deleted',
  'Demande reçue': 'Request received',
  'Demande étudiée': 'Request reviewed',
  'Devis préparé': 'Quote prepared',
  'Statut mis à jour par l’atelier': 'Status updated by the workshop',
  'Commande reçue · client': 'Order received · customer',
  'Commande terminée et soldée': 'Order completed and settled',
  'Commande livrée à Thiès et soldée': 'Order delivered to Thiès and settled',
  'Commande annulée · atelier': 'Order cancelled · workshop',
  'Commande confirmée, paiement à la livraison': 'Order confirmed, payment on delivery',
  'Commande créée, acompte en attente': 'Order created, deposit pending',
  'Bienvenue chez Jeemko Lab': 'Welcome to Jeemko Lab',
  'Le suivi de vos commandes et de vos devis s’affichera ici en temps réel.': 'Your order and quote updates will appear here live.',
  'Aujourd’hui': 'Today',
  'Acompte confirmé ! Votre commande est validée.': 'Deposit confirmed! Your order is approved.',
  'Votre commande est intégralement réglée. Merci !': 'Your order is fully paid. Thank you!',
  'Acompte introuvable. Relancez le paiement ou écrivez à l’atelier.': 'Deposit not found. Pay again or write to the workshop.',
  'Le statut de paiement de votre commande a été mis à jour.': 'Your order’s payment status has changed.',
  'Consultez votre lien de suivi pour voir l’avancement en direct.': 'Open your tracking page to see live progress.',
  'L’atelier vérifie votre acompte et votre personnalisation.': 'The workshop is checking your deposit and your design.',
  'Paiement prévu à la livraison. L’atelier valide votre commande.': 'Payment on delivery. The workshop is approving your order.',
  'Réglez votre acompte pour lancer la fabrication.': 'Pay your deposit to start production.',
  'L’organiseur d’Ibrahima Fall était attendu le 28 déc.': 'Ibrahima Fall’s organizer was due on 28 Dec.',
  'Khady Mbaye (Dakar Tech Hub) demande 50 porte-clés personnalisés.': 'Khady Mbaye (Dakar Tech Hub) requests 50 custom keychains.',
  'Nouvel avis client à modérer': 'New customer review to approve',
  'Client vérifié': 'Verified customer',
  'Maman · Dakar': 'Mother · Dakar',
  'Directeur de startup': 'Startup director',
  'Gérante de crèche': 'Nursery manager',
  'Grâce au kit pour enfants de Jeemko Lab, mon enfant passe beaucoup moins de temps sur le téléphone et apprend en manipulant.':
    'Thanks to the Jeemko Lab children’s kit, my child spends far less time on the phone and learns by handling things.',
  'Avec Jeemko Lab, j’ai fait réaliser des objets personnalisés pour tout mon bureau. Finitions propres et livraison ponctuelle.':
    'Jeemko Lab made custom objects for my whole office. Clean finish and on-time delivery.',
  'Nous avons pu éveiller davantage la curiosité des enfants de la crèche et développer leur sens technique grâce aux pièces tactiles.':
    'The tactile pieces helped us spark the nursery children’s curiosity and technical sense.',
  'Un porte-clés par enfant, prénoms fournis par la crèche.': 'One keychain per child, names provided by the nursery.',
  'Cadeaux de bienvenue pour un séminaire tech à Dakar, logo simple souhaité.': 'Welcome gifts for a tech seminar in Dakar, simple logo wanted.',
  'Hauteur 6 cm, entraxe des vis 4 cm, couleur blanche ou grise.': 'Height 6 cm, screw spacing 4 cm, white or gray.',
  'Pièce de remplacement : charnière de placard (croquis)': 'Spare part: cupboard hinge (sketch)',
  'Impression selon le fichier 3D joint.': 'Print from the attached 3D file.',
  'Voir pièce jointe.': 'See attachment.',
  'Projet sur mesure': 'Custom project',
  'Bonjour, pouvez-vous livrer après 18 h ?': 'Hello, can you deliver after 6 pm?',
  'Client B2B récurrent': 'Returning business customer',
  'Paiement intégral à la livraison.': 'Full payment on delivery.',
  '1 semaine': '1 week',
  '3 à 5 jours': '3 to 5 days',
  'Sous 5 jours': 'Within 5 days',
  '10 jours · budget ~65 000 FCFA': '10 days · budget ~65,000 FCFA',
  'Thiès (groupage)': 'Thiès (shared shipping)',
  'Dakar (tous les quartiers)': 'Dakar (all districts)',
  'Régions du Sénégal (groupage)': 'Senegal regions (shared shipping)',
  'Retrait à l’atelier (Yeumbeul, Dakar)': 'Workshop pickup (Yeumbeul, Dakar)',
};

const MONTHS: [RegExp, string][] = [
  [/janv\./g, 'Jan'], [/févr\./g, 'Feb'], [/\bmars\b/g, 'Mar'], [/avr\./g, 'Apr'], [/\bmai\b/g, 'May'], [/\bjuin\b/g, 'Jun'],
  [/juil\./g, 'Jul'], [/août/g, 'Aug'], [/sept\./g, 'Sep'], [/oct\./g, 'Oct'], [/nov\./g, 'Nov'], [/déc\./g, 'Dec'],
];

const NAMES: [string, string][] = [
  ['Porte-clés prénom', 'Name keychain'],
  ['Porte-clés cœur message', 'Heart message keychain'],
  ['Support de téléphone', 'Phone stand'],
  ['Organiseur de bureau modulable', 'Modular desk organizer'],
  ['Pot à crayons ondulé', 'Wavy pen pot'],
  ['Kit maths tactile (chiffres & formes)', 'Tactile math kit (numbers & shapes)'],
];

const PATTERNS: [RegExp, string][] = [
  [/^Commande (\S+) reçue$/, 'Order $1 received'],
  [/^Commande (\S+) archivée$/, 'Order $1 archived'],
  [/^Commande (\S+) annulée$/, 'Order $1 cancelled'],
  [/^Devis accepté, commande (\S+) créée$/, 'Quote accepted, order $1 created'],
  [/^Devis accepté \(par le client\) · commande (\S+)$/, 'Quote accepted (by the customer) · order $1'],
  [/^Devis accepté \(par WhatsApp\) · commande (\S+)$/, 'Quote accepted (by WhatsApp) · order $1'],
  [/^Devis envoyé \((.*)\)$/, 'Quote sent ($1)'],
  [/^Devis refusé · client$/, 'Quote declined · customer'],
  [/^Devis refusé · atelier$/, 'Quote declined · workshop'],
  [/^Devis (\S+) prêt$/, 'Quote $1 ready'],
  [/^Votre devis (\S+) est prêt$/, 'Your quote $1 is ready'],
  [/^Votre devis de (.*) pour (.*) est disponible\.$/, 'Your quote of $1 for $2 is available.'],
  [/^Montant proposé : (.*) · délai (.*)\.$/, 'Proposed amount: $1 · lead time $2.'],
  [/^Mise à jour paiement · (.*)$/, 'Payment update · $1'],
  [/^Suivi mis à jour · (.*)$/, 'Tracking updated · $1'],
  [/^Réponse de l’atelier · (.*)$/, 'Workshop reply · $1'],
  [/^Message client · (.*)$/, 'Customer message · $1'],
  [/^Message contact · (.*)$/, 'Contact message · $1'],
  [/^Nouvelle commande · (.*)$/, 'New order · $1'],
  [/^Nouvelle demande · (.*)$/, 'New request · $1'],
  [/^Nouvelle demande d’entreprise · (.*)$/, 'New business request · $1'],
  [/^Commande en retard · (.*)$/, 'Late order · $1'],
  [/^Acompte à vérifier · (.*)$/, 'Deposit to check · $1'],
  [/^(.*) a envoyé un acompte (Wave|Orange Money) de (.*)\.$/, '$1 sent a $2 deposit of $3.'],
  [/^Acompte de (.*) envoyé par (Wave|Orange Money)$/, 'Deposit of $1 sent by $2'],
  [/^(.*) · Acompte de (.*) envoyé par (Wave|Orange Money)$/, '$1 · Deposit of $2 sent by $3'],
  [/^(.*) · Commande confirmée, paiement à la livraison$/, '$1 · Order confirmed, payment on delivery'],
  [/^Commande reçue · (.*)$/, 'Order received · $1'],
  [/^Paiement à la livraison · (.*)$/, 'Payment on delivery · $1'],
  [/^Paiement mis à jour \((.*)\)$/, 'Payment updated ($1)'],
  [/^Paiement : Acompte payé \((.*)\) · atelier$/, 'Payment: deposit paid ($1) · workshop'],
  [/^Statut : En fabrication · atelier$/, 'Status: printing · workshop'],
  [/^Statut : Contrôle qualité · atelier$/, 'Status: quality check · workshop'],
  [/^Statut : Prête · atelier$/, 'Status: ready · workshop'],
  [/^La date et le petit mot ne sont pas partis\. Écrivez-les à l’atelier depuis le suivi\.$/, 'The date and the note were not sent. Write them to the workshop from the tracking page.'],
  [/^Fichier (.*)$/, 'File $1'],
  [/^Lot personnalisé · (.*)$/, 'Custom batch · $1'],
];

export function trData(text: string | undefined, lang: Lang): string {
  if (!text) return '';
  if (lang === 'fr') return text;
  if (EXACT[text]) return EXACT[text];
  let out = text;
  for (const [re, to] of PATTERNS) {
    if (re.test(out)) {
      out = out.replace(re, to);
      break;
    }
  }
  for (const [fr, en] of NAMES) out = out.split(fr).join(en);
  if (/\d/.test(out)) for (const [re, to] of MONTHS) out = out.replace(re, to);
  for (const k of ['1 semaine', '3 à 5 jours']) out = out.split(k).join(EXACT[k]);
  return out;
}
