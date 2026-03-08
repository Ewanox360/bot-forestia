# Bot Discord (discord.js)

Bot Discord en JavaScript avec commandes slash + systeme de reglement automatique.

## Systeme de tickets

- Commande `/ticketpanel` (staff): envoie un panneau avec bouton pour ouvrir un ticket.
- Bouton `Creer un ticket`: cree un salon prive `ticket-...`.
- Bouton `Fermer le ticket`: ferme le ticket (createur, staff, admin).
- Le bot utilise le role staff configure pour donner acces aux tickets.

## Fonctionnement onboarding

Quand un membre rejoint:

- Le bot lui attribue automatiquement le role `Nouveau Membre`.
- Ce role ne voit que le salon reglement.
- Le bot cree automatiquement un salon `bienvenue` dans la categorie configuree.
- Le message de bienvenue est envoye dans ce salon.
- Le bot poste un reglement propre avec un bouton `J'accepte le reglement`.
- Quand le membre clique, le role `Nouveau Membre` est retire et le role `Membre` est ajoute.

## Prerequis

- Node.js 18+
- Bot Discord cree et invite sur le serveur
- Permissions bot recommandees: `Manage Roles`, `Manage Channels`, `Send Messages`, `View Channels`
- Intent active dans Discord Developer Portal: `SERVER MEMBERS INTENT`

## Installation

```bash
npm install
copy .env.example .env
npm start
```

## Deploiement Railway

1. Push le projet sur GitHub.
2. Sur Railway, clique `New Project` puis `Deploy from GitHub repo`.
3. Selectionne ce repo.
4. Dans le service Railway, ajoute les variables d environnement (meme valeurs que ton `.env`).
5. Lance un redeploiement.

Variables minimales recommandees sur Railway:

- `DISCORD_TOKEN`
- `CLIENT_ID`
- `GUILD_ID`

Variables selon ton setup serveur:

- `RULES_CHANNEL_ID`
- `WELCOME_CATEGORY_ID`
- `WELCOME_CHANNEL_NAME`
- `NEW_MEMBER_ROLE_NAME`
- `MEMBER_ROLE_NAME`
- `TICKET_CATEGORY_ID`
- `TICKET_PANEL_CHANNEL_ID`
- `TICKET_STAFF_ROLE_NAME`

Verification apres deploiement:

- Ouvre l onglet logs Railway.
- Tu dois voir `Connecte en tant que ...`.

## Variables d environnement (`.env`)

- `DISCORD_TOKEN`: token du bot (obligatoire)
- `CLIENT_ID`: ID application Discord (obligatoire)
- `GUILD_ID`: ID serveur test (optionnel, recommande pour deploy slash instantane)
- `RULES_CHANNEL_ID`: ID du salon reglement
- `WELCOME_CATEGORY_ID`: ID de la categorie qui contiendra le salon `bienvenue`
- `WELCOME_CHANNEL_NAME`: nom du salon de bienvenue (defaut: `bienvenue`)
- `NEW_MEMBER_ROLE_NAME`: role bloque (defaut `Nouveau Membre`)
- `MEMBER_ROLE_NAME`: role final (defaut `Membre`)
- `TICKET_CATEGORY_ID`: categorie ou creer les salons tickets (optionnel)
- `TICKET_PANEL_CHANNEL_ID`: salon ou auto-poster le panneau ticket au demarrage (optionnel)
- `TICKET_STAFF_ROLE_NAME`: role staff qui peut voir/gerer les tickets (defaut `Staff`)

## Commandes slash

- `/ping`
- `/help`
- `/ticketpanel`
- `/userinfo`
- `/say`
- `/kick`
- `/ban`
- `/unban`
- `/mute`

## Invitation bot

`https://discord.com/oauth2/authorize?client_id=CLIENT_ID&scope=bot%20applications.commands&permissions=8`
