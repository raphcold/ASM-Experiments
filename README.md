# Chat GitHub Pages + Supabase

1. Créez un projet sur [Supabase](https://supabase.com), ouvrez **SQL Editor**, puis exécutez `supabase-setup.sql`.
2. Dans **Project Settings > API Keys**, copiez l’URL et la clé **Publishable** (ou `anon`) dans `supabase-config.js`. N’utilisez jamais de clé `secret` ou `service_role`.
3. Envoyez les fichiers sur un dépôt GitHub. Dans **Settings > Pages**, choisissez **Deploy from a branch**, puis `main` / `root`.

## Mettre à jour les profils

Si le chat est déjà configuré, exécutez aussi `supabase-profile-update.sql` dans le SQL Editor de Supabase.

Pour activer la bio et le site web des profils, exécutez `supabase-profile-details.sql` après `supabase-profiles.sql` dans le SQL Editor de Supabase.

Pour activer les salons General et Share your creations, exécutez `supabase-chat-rooms.sql` dans le SQL Editor de Supabase. Les messages existants restent dans General.

La version actuelle est publique et anonyme : toute personne avec l’URL peut lire et envoyer des messages et images. Pour la rendre privée, il faut ajouter une connexion utilisateur et modifier les politiques Supabase.
