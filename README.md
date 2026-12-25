# Planecatcher

Catch all the planes! Eine Progressive Web App zum Entdecken und Sammeln von Flugzeugen.

**Stack:** React, Vite und Tailwind im Frontend, Hono auf Cloudflare Workers im Backend, D1 mit Drizzle als Datenbank, Better Auth für den Google-Login.

## Lokal starten

Voraussetzung ist Node 24.

1. In der [Google Cloud Console](https://console.cloud.google.com/apis/credentials) einen OAuth-Client vom Typ „Webanwendung“ anlegen. Autorisierte Weiterleitungs-URI: `http://localhost:5173/api/auth/callback/google`
2. Installieren und starten:

   ```sh
   npm ci
   cp .dev.vars.example .dev.vars   # danach die Werte ausfüllen
   npm run dev                      # führt auch die lokalen Migrationen aus
   ```

Die App läuft dann auf http://localhost:5173, mit eigener lokaler Datenbank. Über „Als Testpilot anmelden (nur lokal)“ geht der Login dort auch ohne Google. Dieser Weg fehlt im veröffentlichten Build, auch bei `npm run preview`.

Service Worker und Installation gibt es nur im fertigen Build: `npm run preview` startet ihn auf Port 4173. Für den Login dort muss auch `http://localhost:4173/api/auth/callback/google` im OAuth-Client eingetragen sein.

## Einmalig: Cloudflare einrichten

1. `npx cf auth login`
2. `npx cf d1 create --name planecatcher --jurisdiction eu` und die ausgegebene ID in `package.json` unter `config.d1` eintragen.
3. `npm run db:migrate:remote`
4. `cp .dev.vars.example .prod.vars` und die Werte für den Livebetrieb eintragen, mit einem eigenen `BETTER_AUTH_SECRET`.
5. `npm run deploy -- --secrets-file .prod.vars`
6. Im OAuth-Client `https://<deine-workers.dev-Adresse>/api/auth/callback/google` ergänzen.
7. Auf GitHub unter Settings > Secrets and variables > Actions anlegen: `CLOUDFLARE_ACCOUNT_ID` und `CLOUDFLARE_API_TOKEN` (Rechte zum Bearbeiten von Workers-Skripten und D1).

## Release

Pull Requests werden geprüft und gebaut. Jeder Push auf `main` führt danach die Datenbank-Migrationen aus und veröffentlicht die App (`.github/workflows/ci.yml`).

## Datenbank ändern

`worker/schema.ts` anpassen, dann `npm run db:generate` und `npm run db:migrate:local`. Die erzeugte SQL-Datei in `drizzle/` gehört mit ins Repo.
