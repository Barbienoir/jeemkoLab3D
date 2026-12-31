# Jeemko Lab

Site de Jeemko Lab, atelier d'impression 3D à Dakar. Il suit la maquette Figma V2 : boutique, studio 3D, suivi de commande et atelier, en français et en anglais, en clair et en sombre.

## Lancer le site

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # vérifie les types puis crée dist/
```

Chaque envoi sur la branche par défaut publie le site avec GitHub Pages (`.github/workflows/deploy.yml`).

## Commandes et atelier

Les commandes sont enregistrées sur Supabase (projet `jeemko-lab`). L'adresse et la clé publique sont dans `src/config.ts`, la base et ses règles d'accès dans `supabase/commandes.sql`.

- Un visiteur ne peut lire que sa commande, avec son lien secret ou avec son téléphone et son code.
- L'atelier (`#/atelier`) s'ouvre avec un compte Supabase inscrit dans la table `atelier_membres`.
- Une commande s'archive, elle ne se supprime pas.
- Les frais de livraison, le total et l'acompte de 50 % sont calculés par le serveur. Si vous les changez, changez aussi `supabase/commandes.sql`.
- Les acomptes Wave et Orange Money sont vérifiés à la main. Les numéros affichés au client sont dans `src/config.ts`.

Pour ajouter un compte à l'atelier : créez-le dans Supabase > Authentication > Users, puis dans SQL Editor :

```sql
insert into public.atelier_membres (user_id) select id from auth.users where email = 'adresse@exemple.com';
```

Pour essayer avec une autre base : `VITE_SUPABASE_URL=… VITE_SUPABASE_CLE=… npm run dev`.

## Ce qui reste sur l'appareil

- Les prix, le stock, les packs et les réglages modifiés dans l'atelier.
- Les comptes clients, les créations, les favoris et les devis. Une demande de devis ou un message de contact part par WhatsApp.

## Où trouver quoi

| Dossier | Contenu |
| --- | --- |
| `src/components/client` | Pages de la boutique |
| `src/components/admin` | Pages de l'atelier |
| `src/components/studio` | Aperçu 3D et lecture des fichiers STL |
| `src/data` | Produits, prix, packs et données d'essai |
| `src/context/StoreContext.tsx` | Données du site et actions |
| `src/context/useCommandes.ts`, `src/serveur.ts` | Commandes sur le serveur |
