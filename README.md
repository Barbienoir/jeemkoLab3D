# Jeemko Lab

Site de Jeemko Lab, atelier d'impression 3D à Dakar. Il suit la maquette Figma V2 : boutique, studio 3D, suivi de commande et atelier, en français et en anglais, en clair et en sombre.

## Lancer le site

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # vérifie les types puis crée dist/
```

Chaque envoi sur la branche par défaut publie le site avec GitHub Pages (`.github/workflows/deploy.yml`).

## Ce qui est simulé

- Les paiements Wave et Orange Money : aucun argent n'est débité.
- La connexion et les codes envoyés par WhatsApp ou SMS.
- Il n'y a pas de serveur. Les commandes, comptes et réglages restent dans le navigateur de chaque personne. Une commande passée sur un téléphone n'arrive donc pas dans l'atelier d'un autre appareil.
- L'accès à l'atelier (`#/atelier`) est une démonstration : son mot de passe est lisible dans le code et ne protège rien.

## Où trouver quoi

| Dossier | Contenu |
| --- | --- |
| `src/components/client` | Pages de la boutique |
| `src/components/admin` | Pages de l'atelier |
| `src/components/studio` | Aperçu 3D et lecture des fichiers STL |
| `src/data` | Produits, prix, packs et données d'essai |
| `src/context/StoreContext.tsx` | Données du site et actions |
