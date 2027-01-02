import type { Model3DKind, Product, ProductSize, UniverseId } from '../types/jeemko';

type Row = [
  id: string, photo: string, name: string, nameEn: string, cat: CatKey, price: number,
  grams: number, hours: number, lead: number, dims: string, dimsEn: string, desc: string, descEn: string,
];
type CatKey = 'bureau' | 'maison' | 'edu' | 'acc' | 'noel' | 'fete';

const CATS: Record<CatKey, [string, string, UniverseId]> = {
  bureau: ['Bureau', 'Desk', 'bureau'],
  maison: ['Maison et déco', 'Home & decor', 'maison'],
  edu: ['Éducatif', 'Learning', 'enfants'],
  acc: ['Accessoires', 'Accessories', 'cadeaux'],
  noel: ['Noël', 'Christmas', 'cadeaux'],
  fete: ['Fêtes et mariages', 'Parties & weddings', 'cadeaux'],
};

/** Collection de l’atelier : objets prêts à commander, dans l’ordre de la maquette V2. */
const ROWS: Row[] = [
  ['pc-dino', 'pc-dino', 'Porte-clés dino articulé', 'Jointed dino keychain', 'acc', 2500, 9, 0.6, 24, '8 cm', '8 cm', 'Il bouge, il se plie : le porte-clés que les enfants ne lâchent plus.', 'It moves and bends: the keychain children never let go of.'],
  ['support-ordi-vertical', 'support-ordi-vertical', 'Support d’ordinateur vertical', 'Vertical laptop stand', 'bureau', 9000, 150, 7, 72, '26 × 22 × 8 cm', '26 × 22 × 8 cm', 'Range l’ordinateur debout et libère la place sur le bureau.', 'Stores the laptop upright and frees desk space.'],
  ['support-vague', 'support-vague', 'Support vague pour téléphone', 'Wave phone stand', 'bureau', 5000, 40, 2, 48, '8 × 7 × 6 cm', '8 × 7 × 6 cm', 'Stable, pour le bureau ou la table de chevet.', 'Stable, for the desk or the bedside table.'],
  ['pot-stylos-fleuri', 'deco-pot-stylos-fleuri', 'Pot à stylos fleuri et papillon', 'Floral butterfly pen pot', 'bureau', 12000, 110, 6, 72, '12 × 10 × 13 cm', '12 × 10 × 13 cm', 'Stylos, bijoux et bloc-notes : un pot ajouré avec compartiments.', 'Pens, jewelry and notepad: an openwork pot with compartments.'],
  ['organiseur-rotatif', 'deco-organiseur-rotatif', 'Organiseur de bureau rotatif', 'Rotating desk organizer', 'bureau', 18000, 180, 9, 72, '18 × 18 × 12 cm', '18 × 18 × 12 cm', 'Un pot central et des compartiments qui tournent, pour tout garder à portée.', 'A central pot and rotating compartments to keep everything at hand.'],
  ['panneau-ajoure', 'panneau-ajoure', 'Panneau décoratif ajouré', 'Openwork decorative panel', 'maison', 3000, 120, 7, 72, '30 × 20 cm', '30 × 20 cm', 'Motif organique ajouré, à poser ou accrocher.', 'Organic openwork pattern, to stand or hang.'],
  ['dessous-verre', 'dessous-verre', 'Dessous de verre ajourés (lot de 4)', 'Openwork coasters (set of 4)', 'maison', 2000, 40, 2.5, 48, '10 cm de diamètre', '10 cm diameter', 'Quatre dessous de verre en rosace, légers et lavables.', 'Four rosette coasters, light and washable.'],
  ['chat-bleu', 'deco-chat-bleu', 'Chat géométrique bleu', 'Blue geometric cat', 'maison', 2000, 40, 3, 48, '10 cm de haut', '10 cm tall', 'Un chat facetté, imprimé en une seule pièce.', 'A faceted cat, printed in one piece.'],
  ['arbre-deco', 'deco-arbre-mdf', 'Arbre décoratif', 'Decorative tree', 'maison', 2000, 70, 3, 72, '20 × 30 cm', '20 × 30 cm', 'Un arbre ajouré à poser sur une étagère.', 'An openwork tree for your shelf.'],
  ['cerf-ajoure', 'deco-cerf-ajoure', 'Cerf ajouré', 'Openwork deer', 'maison', 10000, 140, 7, 72, '20 cm de haut', '20 cm tall', 'Un cerf à la dentelle fine, en blanc ou en noir.', 'A finely laced deer, in white or black.'],
  ['cerf-bougie', 'deco-cerf-bougie', 'Porte-bougie spirale cerf', 'Deer spiral candle holder', 'maison', 2500, 110, 5, 72, '14 × 14 × 20 cm', '14 × 14 × 20 cm', 'Un cerf en spirale qui entoure une bougie, en noir ou en blanc.', 'A spiral deer around a candle, in black or white.'],
  ['libellule', 'deco-libellule', 'Libellule articulée', 'Jointed dragonfly', 'maison', 2000, 25, 1.5, 24, '12 cm', '12 cm', 'Ailes et corps articulés, imprimés en une seule pièce.', 'Jointed wings and body, printed in one piece.'],
  ['crane-dino', 'deco-crane-dino', 'Crâne de dinosaure décoratif', 'Decorative dinosaur skull', 'maison', 2500, 120, 6, 72, '25 × 18 cm', '25 × 18 cm', 'Un crâne de T-Rex à poser sur une étagère.', 'A T-Rex skull for your shelf.'],
  ['cache-pot', 'cache-pot-maison', 'Cache-pot maison', 'House planter', 'maison', 2000, 90, 5, 72, '14 × 10 cm', '14 × 10 cm', 'Une petite maison à escalier pour vos succulentes.', 'A little stepped house for your succulents.'],
  ['horloge', 'horloge', 'Horloge de bureau', 'Desk clock', 'bureau', 3000, 80, 4.5, 72, '12 × 12 cm', '12 × 12 cm', 'Horloge à poser, mécanisme silencieux inclus.', 'Standing clock, silent movement included.'],
  ['lampe-sablier', 'maison-sablier', 'Lampe sablier décorative', 'Hourglass lamp', 'maison', 10500, 130, 7, 72, '22 cm de haut', '22 cm tall', 'Une lampe d’ambiance en forme de sablier, lumière LED incluse.', 'An hourglass mood lamp, LED light included.'],
  ['plateau-chiffres', 'edu-plateau-chiffres-formes', 'Plateau chiffres et formes', 'Numbers and shapes board', 'edu', 7500, 180, 10, 72, '25 × 12 cm, 20 pièces', '25 × 12 cm, 20 pieces', 'Chaque chiffre a sa case et son nombre de formes à encastrer : on compte en touchant.', 'Each number has its slot and matching shapes: count by touch.'],
  ['trieur-formes', 'edu-trieur-formes', 'Trieur de formes à empiler', 'Stacking shape sorter', 'edu', 6000, 160, 9, 72, '15 × 15 cm, 4 formes', '15 × 15 cm, 4 shapes', 'Rond, carré, rectangle et triangle à empiler sur leurs tiges.', 'Circle, square, rectangle and triangle to stack on pegs.'],
  ['puzzle-papillon', 'puzzle-papillon', 'Puzzle papillon et chenille', 'Butterfly and caterpillar puzzle', 'edu', 5000, 90, 5, 72, '25 cm', '25 cm', 'Grandes pièces colorées aux bords arrondis, pour les tout-petits.', 'Large colorful rounded pieces for toddlers.'],
  ['carte-monde', 'edu-carte-monde', 'Carte du monde puzzle', 'World map puzzle', 'edu', 9000, 220, 12, 72, '28 × 18 cm, socle inclus', '28 × 18 cm, stand included', 'Continents et océans en relief, avec leur nom, à replacer sur la carte.', 'Raised continents and oceans, with names, to place on the map.'],
  ['avion-assembler', 'edu-avion-assembler', 'Avion à assembler', 'Plane to assemble', 'edu', 12000, 260, 14, 72, '30 cm, plus de 50 pièces', '30 cm, over 50 pieces', 'Fuselage, ailes, réacteurs et roues à clipser, pour les 6 ans et plus.', 'Clip-on fuselage, wings, engines and wheels, ages 6 and up.'],
  ['trex-squelette', 'edu-trex-squelette', 'Squelette de T-Rex', 'T-Rex skeleton', 'edu', 8000, 150, 8, 72, '25 cm, planche de pièces', '25 cm, parts board', 'Toutes les pièces du squelette à détacher, puis à emboîter.', 'Every bone to detach and fit together.'],
  ['circuit-billes', 'edu-circuit-billes', 'Circuit à billes modulable', 'Modular marble run', 'edu', 15000, 320, 18, 72, '35 cm de haut, billes incluses', '35 cm tall, marbles included', 'Tubes, rampes et entonnoir à combiner : les enfants construisent leur parcours.', 'Tubes, ramps and funnel to combine: children build their own run.'],
  ['boule-noel', 'noel-boules-prenoms', 'Boule de Noël au prénom', 'Name Christmas ornament', 'noel', 2000, 12, 0.8, 48, 'Ø 8 cm, épaisseur 6 mm', 'Ø 8 cm, 6 mm thick', 'Une boule plate ajourée avec un prénom en relief, deux couleurs.', 'A flat openwork ornament with a raised name, two colors.'],
  ['couronne-noel', 'noel-couronne', 'Couronne de porte en relief', 'Raised door wreath', 'noel', 8000, 160, 7, 72, 'Ø 25 cm', 'Ø 25 cm', 'Une couronne sculptée avec le message de votre choix au centre.', 'A sculpted wreath with the message of your choice.'],
  ['village-noel', 'noel-village', 'Village de Noël', 'Christmas village', 'noel', 12000, 220, 10, 72, '24 × 16 × 18 cm', '24 × 16 × 18 cm', 'Des maisons enneigées sur une coupe, en blanc ou ivoire.', 'Snowy houses on a bowl, in white or ivory.'],
  ['creche-noel', 'noel-creche', 'Crèche de Noël', 'Nativity scene', 'noel', 9000, 150, 7, 72, '20 × 12 × 14 cm', '20 × 12 × 14 cm', 'L’arche et la Sainte Famille en un seul bloc, en blanc ou ivoire.', 'The arch and Holy Family in one block, in white or ivory.'],
  ['bonhomme-pain-epice', 'noel-bonhomme-pain-epice', 'Bonhomme pain d’épice', 'Gingerbread man', 'noel', 5000, 80, 4, 48, '22 cm, 10 boutons', '22 cm, 10 buttons', 'Un plateau en forme de bonhomme et des boutons de couleur à trier.', 'A gingerbread board and colored buttons to sort.'],
  ['etoile-cime', 'noel-etoile', 'Étoile de cime', 'Tree topper star', 'noel', 2500, 35, 2, 48, '12 cm', '12 cm', 'L’étoile du haut du sapin, en or soyeux ou blanc.', 'The star for your tree, in silky gold or white.'],
  ['flocon', 'noel-flocons', 'Flocon décoratif', 'Decorative snowflake', 'noel', 600, 5, 0.3, 24, '7 cm', '7 cm', 'Flocon ajouré à suspendre, en blanc, argent ou or.', 'Openwork hanging snowflake, in white, silver or gold.'],
  ['plaque-porte', 'noel-plaque-porte', 'Plaque de porte au nom', 'Family name door sign', 'fete', 6000, 70, 4, 72, '30 × 12 cm', '30 × 12 cm', 'Le nom de la famille en lettres découpées, avec un motif au choix.', 'The family name in cut letters, with a motif of your choice.'],
  ['vase-rouge', 'deco-vase-rouge', 'Vase rouge des fêtes', 'Red festive vase', 'noel', 12000, 110, 5, 72, '20 cm de haut', '20 cm tall', 'Le vase spirale en rouge, pour les fleurs ou les branches de sapin.', 'The spiral vase in red, for flowers or fir branches.'],
];

/** Pièces vendues seulement dans les packs ou le Studio. */
const EXTRA: Row[] = [
  ['chiffres-relief', 'chiffres', 'Chiffres en relief', 'Raised numbers', 'edu', 2000, 50, 2.5, 48, '10 cm de haut', '10 cm tall', 'Pour apprendre à compter au toucher.', 'Learn to count by touch.'],
  ['formes-geometriques', 'polygones', 'Formes géométriques', 'Geometric shapes', 'edu', 1500, 70, 4, 72, '12 pièces', '12 pieces', 'Polygones et solides à manipuler.', 'Polygons and solids to handle.'],
  ['alphabet-braille', 'braille', 'Alphabet Braille tactile', 'Tactile Braille alphabet', 'edu', 5000, 120, 8, 72, '26 pièces', '26 pieces', 'Projet éducatif inclusif, 26 pièces.', 'Inclusive learning project, 26 pieces.'],
  ['etiquette-cadeau', 'noel-etiquettes', 'Étiquettes cadeaux', 'Gift tags', 'noel', 500, 4, 0.25, 24, '7 × 3,5 cm', '7 × 3.5 cm', 'L’étiquette à nouer sur le paquet, au prénom de chaque destinataire.', 'The tag to tie on the gift, with each person’s name.'],
  ['boite-crayons', 'pot-bureau', 'Boîte à crayons', 'Pencil box', 'bureau', 4500, 90, 5, 72, '8 × 8 × 10 cm', '8 × 8 × 10 cm', 'Une boîte à crayons à votre prénom.', 'A pencil box with your name.'],
  ['support-triangle', 'support-tel-triangle', 'Support triangle', 'Triangle stand', 'bureau', 5000, 40, 2, 48, '8 × 7 × 6 cm', '8 × 7 × 6 cm', 'Un support de téléphone léger, en forme de triangle.', 'A light, triangle-shaped phone stand.'],
];

const MODEL: Record<string, Model3DKind> = {
  'boule-noel': 'ball-name',
  'boite-crayons': 'pen-pot',
  'support-triangle': 'phone-triangle',
  'support-vague': 'phone-stand',
  'support-ordi-vertical': 'laptop-stand',
  'vase-rouge': 'spiral-vase',
  'etiquette-cadeau': 'luggage-tag',
};
const STUDIO_ONLY = new Set(['boule-noel', 'boite-crayons', 'support-triangle']);

const build = (r: Row, i: number): Product => ({
  id: r[0],
  imageUrl: `photos/${r[1]}.webp`,
  name: r[2],
  nameEn: r[3],
  category: CATS[r[4]][0],
  categoryEn: CATS[r[4]][1],
  universe: CATS[r[4]][2],
  basePrice: r[5],
  weightGrams: r[6],
  printHours: r[7],
  leadTimeHours: r[8],
  dimensionsCm: r[9],
  description: r[11],
  descriptionEn: r[12],
  material: 'PLA+',
  maxTextLength: STUDIO_ONLY.has(r[0]) && r[0] !== 'support-triangle' ? 10 : 0,
  model3d: MODEL[r[0]] || 'stl-custom',
  customizable: STUDIO_ONLY.has(r[0]),
  visible: true,
  popularity: 70 - i,
});

export const COLLECTION_SHOP: Product[] = ROWS.map(build);
export const COLLECTION: Product[] = [...COLLECTION_SHOP, ...EXTRA.map(build)];

const DIMS_EN = new Map([...ROWS, ...EXTRA].map((r) => [r[9], r[10]]));
export const dimsFor = (dims: string, en: boolean) => {
  const clean = en ? DIMS_EN.get(dims) || dims : dims;
  return en ? clean : clean.replace(/(\d)\.(\d)/g, '$1,$2');
};

export function findAnyProduct(products: Product[], id: string): Product | undefined {
  return products.find((p) => p.id === id) || COLLECTION.find((p) => p.id === id);
}

/** Les 7 modèles du Studio 3D (V2). */
export const STUDIO_IDS = ['support-telephone', 'porte-cles-prenom', 'boite-crayons', 'porte-cles-coeur', 'support-triangle', 'vase-spirale', 'boule-noel'];

/** Prix par taille de la V2. Les autres modèles ont une taille unique. */
const SIZE_PRICES: Record<string, [number, number]> = {
  'boite-crayons': [6500, 10500],
  'support-telephone': [7500, 11500],
  'support-triangle': [7500, 11500],
  'vase-spirale': [17500, 27500],
};
export const hasSizes = (id: string) => id in SIZE_PRICES;
/** Le prix S suit le catalogue ; M et L gardent l’écart prévu par la V2. */
const SIZE_BASE: Record<string, number> = { 'boite-crayons': 4500, 'support-telephone': 5000, 'support-triangle': 5000, 'vase-spirale': 12000 };
export function priceFor(p: Product, size: ProductSize): number {
  const s = SIZE_PRICES[p.id];
  if (!s || size === 'S') return p.basePrice;
  const v2 = size === 'M' ? s[0] : s[1];
  return p.basePrice === SIZE_BASE[p.id] ? v2 : Math.round((p.basePrice * v2) / SIZE_BASE[p.id] / 500) * 500;
}

/** Total d’un pack selon les objets gardés ou ajoutés. Le pack complet garde son prix. */
export function packTotal(pack: Product, selected: string[], find: (id: string) => Product | undefined): number {
  const included = pack.packProductIds || [];
  const price = (id: string) => find(id)?.basePrice || 0;
  const fullSum = included.reduce((s, id) => s + price(id), 0);
  const kept = included.filter((id) => selected.includes(id));
  const keptSum = kept.reduce((s, id) => s + price(id), 0);
  const packPart = kept.length === included.length ? pack.basePrice : Math.round((keptSum * Math.min(1, pack.basePrice / (fullSum || 1))) / 100) * 100;
  const extras = selected.filter((id) => !included.includes(id)).reduce((s, id) => s + price(id), 0);
  return packPart + extras;
}

/* ---------------- Réalisations (G01) ---------------- */
export interface GalleryItem { title: string; titleEn: string; photo: string; productId?: string }
export interface GalleryGroup { id: CatKey; title: string; titleEn: string; items: GalleryItem[] }
const g = (title: string, titleEn: string, photo: string, productId?: string): GalleryItem => ({ title, titleEn, photo: `photos/${photo}.webp`, productId });

export const GALLERY: GalleryGroup[] = [
  { id: 'bureau', title: 'Bureau', titleEn: 'Desk', items: [
    g('Pot hexagonal', 'Hexagonal pot', 'bureau-pot-crayons'),
    g('Ensemble de bureau noir', 'Black desk set', 'bureau-noir'),
    g('Rangement de bureau turquoise', 'Turquoise desk tidy', 'bureau-turquoise'),
    g('Boîte à crayons au prénom', 'Pencil box with name', 'pot-bureau', 'boite-crayons'),
    g('Plaque de bureau', 'Desk plate', 'entreprise-plaque'),
    g('Plateau de bureau', 'Desk tray', 'plateau-bureau'),
    g('Support d’ordinateur noir', 'Black laptop stand', 'support-ordi-noir', 'support-ordinateur'),
    g('Support d’ordinateur blanc', 'White laptop stand', 'support-ordi-blanc', 'support-ordinateur'),
    g('Support d’ordinateur vertical', 'Vertical laptop stand', 'support-ordi-vertical', 'support-ordi-vertical'),
    g('Support vague pour téléphone', 'Wave phone stand', 'support-vague', 'support-vague'),
    g('Pot à stylos fleuri et papillon', 'Floral butterfly pen pot', 'deco-pot-stylos-fleuri', 'pot-stylos-fleuri'),
    g('Organiseur de bureau rotatif', 'Rotating desk organizer', 'deco-organiseur-rotatif', 'organiseur-rotatif'),
    g('Support de téléphone Jeemko', 'Jeemko phone stand', 'marque-support-tel', 'support-telephone'),
    g('Rangements rose', 'Pink desk tidies', 'bureau-rose'),
    g('Poste de travail organisé', 'Tidy workstation', 'bureau-organiseur', 'organiseur-bureau'),
    g('Bureau avant et après', 'Desk before and after', 'bureau-avant-apres'),
    g('Organiseur modulable', 'Modular organizer', 'organiseur', 'organiseur-bureau'),
    g('Pot de bureau', 'Desk pot', 'marque-pot'),
    g('Pot vague', 'Wave pot', 'pot-vague', 'pot-crayons-ondule'),
    g('Réhausseur d’écran nuage', 'Cloud monitor riser', 'support-ecran-nuage'),
    g('Horloge de bureau', 'Desk clock', 'horloge', 'horloge'),
  ] },
  { id: 'maison', title: 'Maison et déco', titleEn: 'Home & decor', items: [
    g('Lettres décoratives', 'Decorative letters', 'chiffre-lettres-deco', 'lettre-decorative'),
    g('Cadre sculpté', 'Sculpted frame', 'arche-cadre-tete-mort'),
    g('Dragons articulés', 'Jointed dragons', 'dragons', 'flexi-snake'),
    g('Panneau décoratif ajouré', 'Openwork decorative panel', 'panneau-ajoure', 'panneau-ajoure'),
    g('Dessous de verre ajourés (lot de 4)', 'Openwork coasters (set of 4)', 'dessous-verre', 'dessous-verre'),
    g('Chat géométrique bleu', 'Blue geometric cat', 'deco-chat-bleu', 'chat-bleu'),
    g('Arbre décoratif', 'Decorative tree', 'deco-arbre-mdf', 'arbre-deco'),
    g('Collection de vases', 'Vase collection', 'vases', 'vase-spirale'),
    g('Pots ondulés', 'Wavy pots', 'deco-pot-ondule', 'pot-crayons-ondule'),
    g('Pot fleur', 'Flower pot', 'pot-fleur'),
    g('Serpent articulé', 'Jointed snake', 'flexi-squelette-serpent', 'flexi-snake'),
    g('Cache-pot maison', 'House planter', 'cache-pot-maison', 'cache-pot'),
    g('Crâne de dinosaure décoratif', 'Decorative dinosaur skull', 'deco-crane-dino', 'crane-dino'),
    g('Cerf ajouré', 'Openwork deer', 'deco-cerf-ajoure', 'cerf-ajoure'),
    g('Porte-bougie spirale cerf', 'Deer spiral candle holder', 'deco-cerf-bougie', 'cerf-bougie'),
    g('Libellule articulée', 'Jointed dragonfly', 'deco-libellule', 'libellule'),
    g('Lampe sablier décorative', 'Hourglass lamp', 'maison-sablier', 'lampe-sablier'),
    g('Vase spirale', 'Spiral vase', 'vase-spirale', 'vase-spirale'),
  ] },
  { id: 'edu', title: 'Éducatif', titleEn: 'Learning', items: [
    g('Alphabet Braille tactile', 'Tactile Braille alphabet', 'braille', 'alphabet-braille'),
    g('Lettres minimalistes', 'Minimal letters', 'lettres'),
    g('Formes géométriques', 'Geometric shapes', 'polygones', 'formes-geometriques'),
    g('Chiffres pastel', 'Pastel numbers', 'edu-chiffres-pastel'),
    g('Plateau chiffres et formes', 'Numbers and shapes board', 'edu-plateau-chiffres-formes', 'plateau-chiffres'),
    g('Carte du monde puzzle', 'World map puzzle', 'edu-carte-monde', 'carte-monde'),
    g('Avion à assembler', 'Plane to assemble', 'edu-avion-assembler', 'avion-assembler'),
    g('Squelette de T-Rex', 'T-Rex skeleton', 'edu-trex-squelette', 'trex-squelette'),
    g('Circuit à billes modulable', 'Modular marble run', 'edu-circuit-billes', 'circuit-billes'),
    g('Chiffres en relief', 'Raised numbers', 'chiffres', 'chiffres-relief'),
    g('Jumelles pédagogiques', 'Learning binoculars', 'jumelles'),
    g('Échiquier complet', 'Full chess set', 'echiquier'),
    g('Dominos de calcul', 'Counting dominoes', 'edu-calcul'),
    g('Lettres et chiffres', 'Letters and numbers', 'edu-lettres'),
    g('Puzzle de formes', 'Shape puzzle', 'edu-puzzle-formes'),
    g('Plateau de formes', 'Shape board', 'edu-plateau-formes'),
    g('Puzzle papillon et chenille', 'Butterfly and caterpillar puzzle', 'puzzle-papillon', 'puzzle-papillon'),
    g('Trieur de formes à empiler', 'Stacking shape sorter', 'edu-trieur-formes', 'trieur-formes'),
  ] },
  { id: 'acc', title: 'Accessoires', titleEn: 'Accessories', items: [
    g('Porte-clés au prénom', 'Name keychain', 'pc-frederic', 'porte-cles-prenom'),
    g('Cœur « Merci »', '“Merci” heart', 'pc-coeur-merci', 'porte-cles-coeur'),
    g('Cœur géométrique', 'Geometric heart', 'pc-coeur-geo'),
    g('Prénoms en couleurs', 'Colorful names', 'pc-prenoms-couleurs', 'porte-cles-prenom'),
    g('Prénoms en 3D', 'Names in 3D', 'pc-prenoms-3d', 'porte-cles-prenom'),
    g('Poissons articulés', 'Jointed fish', 'pc-poissons'),
    g('Badges ronds', 'Round badges', 'pc-ronds-prenom'),
    g('Marque-pages prénoms', 'Name bookmarks', 'marque-page-prenoms', 'marque-page-prenom'),
    g('Étiquette de bagage unie', 'Plain luggage tag', 'etiquette-bagage-bleue', 'etiquette-bagage'),
    g('Clips range-câbles', 'Cable clips', 'range-cables-clips', 'range-cables'),
    g('Porte-clés dino articulé', 'Jointed dino keychain', 'pc-dino', 'pc-dino'),
    g('Porte-clés Jeemko', 'Jeemko keychain', 'marque-porte-cles', 'porte-cles-prenom'),
  ] },
  { id: 'noel', title: 'Noël', titleEn: 'Christmas', items: [
    g('Table de Noël', 'Christmas table', 'noel-table'),
    g('Flocons', 'Snowflakes', 'noel-flocons', 'flocon'),
    g('Étiquettes de Noël', 'Christmas tags', 'noel-etiquettes', 'etiquette-cadeau'),
    g('Boule de Noël au prénom', 'Name Christmas ornament', 'noel-boules-prenoms', 'boule-noel'),
    g('Village de Noël', 'Christmas village', 'noel-village', 'village-noel'),
    g('Bonhomme pain d’épice', 'Gingerbread man', 'noel-bonhomme-pain-epice', 'bonhomme-pain-epice'),
    g('Couronne de porte en relief', 'Raised door wreath', 'noel-couronne', 'couronne-noel'),
    g('Étoile de cime', 'Tree topper star', 'noel-etoile', 'etoile-cime'),
    g('Crèche de Noël', 'Nativity scene', 'noel-creche', 'creche-noel'),
    g('Vase rouge des fêtes', 'Red festive vase', 'deco-vase-rouge', 'vase-rouge'),
  ] },
  { id: 'fete', title: 'Fêtes et mariages', titleEn: 'Parties & weddings', items: [
    g('Topper anniversaire', 'Birthday topper', 'anniversaire-topper'),
    g('Numéro de table', 'Table number', 'mariage-numeros-table'),
    g('Topper de gâteau', 'Cake topper', 'topper-happy-birthday'),
    g('Plaque de porte au nom', 'Family name door sign', 'noel-plaque-porte', 'plaque-porte'),
    g('Étiquettes cadeaux', 'Gift tags', 'noel-cadeaux', 'etiquette-cadeau'),
    g('Décor de mariage', 'Wedding decor', 'mariage-decor'),
  ] },
];
const pick = (...names: string[]) => names.map((n) => GALLERY.flatMap((x) => x.items).find((i) => i.title === n)!).filter(Boolean);
export const HOME_GALLERY = pick('Prénoms en couleurs', 'Boîte à crayons au prénom', 'Dragons articulés', 'Boule de Noël au prénom', 'Rangement de bureau turquoise', 'Porte-clés dino articulé', 'Lettres décoratives', 'Pot à stylos fleuri et papillon');
export const BUSINESS_GALLERY = pick('Plaque de bureau', 'Pot hexagonal', 'Ensemble de bureau noir', 'Badges ronds', 'Alphabet Braille tactile', 'Lettres minimalistes', 'Plateau chiffres et formes', 'Carte du monde puzzle');

export const DISTRICTS = ['Almadies', 'Biscuiterie', 'Bel Air', 'Castors', 'Dieuppeul', 'Fann', 'Fass', 'Grand Dakar', 'Grand Yoff', 'Guédiawaye', 'Hann Maristes', 'HLM', 'Keur Massar', 'Liberté', 'Malika', 'Mbao', 'Médina', 'Mermoz', 'Ngor', 'Ouakam', 'Parcelles Assainies', 'Pikine', 'Plateau', 'Point E', 'Rufisque', 'Sacré-Cœur', 'Sicap', 'Thiaroye', 'Yeumbeul', 'Yoff'];
export const REGIONS = ['Diourbel', 'Fatick', 'Kaffrine', 'Kaolack', 'Kédougou', 'Kolda', 'Louga', 'Matam', 'Mbour', 'Saint-Louis', 'Sédhiou', 'Tambacounda', 'Thiès', 'Touba', 'Ziguinchor'];

/** Objets photographiés dans chaque couleur : la photo suit la couleur choisie. Une photo changée par l’atelier reste prioritaire. */
const COLOR_PHOTOS: Record<string, { from: string; colors: string[] }> = {
  'support-telephone': { from: 'photos/prod-phone-stand.webp', colors: ['yellow', 'black', 'white', 'blue', 'powder-pink', 'red', 'gray', 'orange', 'rose', 'green', 'teal', 'gold'] },
};
export function photoFor(p: Product, colorId: string): string | undefined {
  const c = COLOR_PHOTOS[p.id];
  return c && p.imageUrl === c.from && c.colors.includes(colorId) ? `photos/${p.id}/${colorId}.webp` : p.imageUrl;
}
