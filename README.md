# LightWay Cameroon — Administration

Console d’administration Angular pour la gestion des comptes utilisateurs et des rôles LightWay Cameroon.

## Démarrage local

1. Démarrez PostgreSQL et configurez le backend (`lightway-backend/.env`), notamment `JWT_SECRET`, `BOOTSTRAP_ADMIN_EMAIL` et `BOOTSTRAP_ADMIN_PASSWORD`.
2. Depuis `lightway-backend`, démarrez le service utilisateurs sur le port `3001` :

   ```powershell
   npm run start:users-service:dev
   ```

3. Dans un second terminal backend, démarrez la passerelle sur le port `3000` :

   ```powershell
   npm run start:gateway:dev
   ```

4. Depuis ce dossier, démarrez l’application :

   ```powershell
   npm start
   ```

5. Ouvrez `http://localhost:4200` et connectez-vous avec les identifiants de bootstrap configurés dans le backend. À la première connexion d’un compte créé par un administrateur, l’interface impose le changement du mot de passe.

Le proxy de développement dans `proxy.conf.json` transmet `/api/*` à la passerelle `http://127.0.0.1:3000/*`; celle-ci achemine les requêtes vers le service utilisateurs. Pour un envoi Gmail réel, vérifiez que le backend utilise `MAIL_TRANSPORT=smtp` et que `GMAIL_USER`, `GMAIL_APP_PASSWORD` et `MAIL_FROM` sont définis dans son fichier `.env` local. En mode `file`, le message est écrit dans `var/mail` au lieu d’être envoyé à la boîte du nouvel utilisateur. Aucun secret ou jeton n’est stocké dans les fichiers d’environnement du frontend. En production, configurez le reverse proxy du même domaine pour acheminer `/api` vers l’API ou remplacez `apiUrl` dans l’environnement par l’URL publique de l’API.

## Fonctionnalités disponibles

- Connexion, déconnexion et changement de mot de passe obligatoire.
- Tableau de bord avec indicateurs, répartition en anneau et historique des créations par jour, semaine ou mois. Les comptes supprimés ne sont pas inclus, car le backend les supprime définitivement.
- Consultation, recherche dans l’en-tête, filtrage, pagination, création, modification, suspension/réactivation et suppression des utilisateurs. Les actions de suspension, suppression et gestion des rôles sont masquées pour le compte actuellement connecté.
- Après la création d’un compte, envoi automatique d’un courriel avec l’identifiant (email), les rôles, le lien de connexion et le mot de passe temporaire. Le nouveau compte doit changer ce mot de passe à sa première connexion.
- Consultation seule des rôles et permissions.
- Thème clair/sombre et navigation repliable mémorisés sur l’appareil, menu de profil, préférences de langue, notifications d’opérations et shell responsive fixe.
- Page Paramètres du profil réservée à l’interface, sans fonctionnalité de configuration pour le moment.

Les autorisations restent appliquées par l’API. Une opération non permise affiche l’erreur renvoyée par le backend. Les écrans de signalements, points routiers, cartes, journal d’audit et autres statistiques avancées attendent les endpoints correspondants et ne sont pas simulés par le frontend.

## Organisation

- `features/*/data-access` : clients HTTP typés.
- `features/*/state` : façades MVVM, état et orchestration des écrans.
- `features/*/pages` : vues et interactions.
- `layout` : shell d’administration, navigation et barre supérieure.
- `core` : session, guards, intercepteur HTTP, notifications et thème.

Les graphiques utilisent Chart.js avec `ng2-charts`; les polices locales sont fournies par Fontsource (`npm install chart.js ng2-charts @fontsource/inter @fontsource/material-symbols-outlined`). Tailwind CSS v4 est déjà configuré dans le pipeline PostCSS. Les polices Inter et Material Symbols sont livrées avec l’application, sans requête aux serveurs Google Fonts; les styles et icônes restent ainsi disponibles hors ligne. Les données du tableau de bord nécessitent toujours l’accès au backend.

## Vérification

```powershell
npm run build
npm test -- --watch=false
```
