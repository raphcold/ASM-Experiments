# Chat GitHub Pages + Supabase

1. Créez un projet sur [Supabase](https://supabase.com), ouvrez **SQL Editor**, puis exécutez `supabase-setup.sql`.
2. Dans **Project Settings > API Keys**, copiez l’URL et la clé **Publishable** (ou `anon`) dans `supabase-config.js`. N’utilisez jamais de clé `secret` ou `service_role`.
3. Envoyez les fichiers sur un dépôt GitHub. Dans **Settings > Pages**, choisissez **Deploy from a branch**, puis `main` / `root`.

## Mettre à jour les profils

Si le chat est déjà configuré, exécutez aussi `supabase-profile-update.sql` dans le SQL Editor de Supabase.

Pour activer la bio et le site web des profils, exécutez `supabase-profile-details.sql` après `supabase-profiles.sql` dans le SQL Editor de Supabase.

Pour activer les salons General et Share your creations, exécutez `supabase-chat-rooms.sql` dans le SQL Editor de Supabase. Les messages existants restent dans General.

## Aperçus YouTube

Les liens YouTube affichent une vignette et un lecteur dans le chat. Pour afficher aussi le titre et la chaîne, activez YouTube Data API v3 dans Google Cloud et renseignez `YOUTUBE_API_KEY` dans `supabase-config.js`. Cette clé sera visible dans le navigateur : limitez-la à YouTube Data API v3 et aux domaines autorisés de votre site dans Google Cloud. Sans clé valide, la vignette et le lien restent disponibles, mais pas le titre ni la chaîne. Certaines vidéos ne permettent pas la lecture intégrée ; le lien permet alors de les ouvrir sur YouTube.

La version actuelle est publique et anonyme : toute personne avec l’URL peut lire et envoyer des messages et images. Pour la rendre privée, il faut ajouter une connexion utilisateur et modifier les politiques Supabase.
