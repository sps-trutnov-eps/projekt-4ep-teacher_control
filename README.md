# Teacher Control

Webová aplikace pro sledování a hodnocení učitelů. Žáci mohou vyhledávat a hodnotit učitele,
psat recenze (Like/Dislike), evidovat absence a zpoždění učitelů, hrát bingo a hlasovat v
pololetním soutěžení. Učitelé mají profily shrnující recenze, absence a bingovost.

Aplikace se skládá ze dvou částí:

- **Backend** — ASP.NET Core (.NET 10) REST API, Entity Framework Core + PostgreSQL,
  ASP.NET Identity pro přihlášení, OpenAPI schéma generované při buildu.
- **Frontend** — React 19 + TypeScript + Vite (Mantine UI, TanStack Query, React Hook Form + Zod).

Detaily o architekturze, konvencích a vývojovém procesu najdete v jednotlivých projektech
([`src/TeacherControl.Api/README.md`](src/TeacherControl.Api/README.md),
[`src/TeacherControl.web/README.md`](src/TeacherControl.web/README.md) a
[`CONTRIBUTING.md`](CONTRIBUTING.md)).

## Rychlý start

Nejjednodušší spuštění celé aplikace je přes Docker Compose — jediný příkaz spustí web, API
i databázi:

```bash
cp .env.example .env   # a doplň/ověř hodnoty v .env
docker compose -f docker/docker-compose.yaml --env-file .env up -d
```

Aplikace je pak dostupná na portu z `PORT` (výchozí `80`). Bez `Email__Host` se ověřovací
kódy vypisují jen do logu API — pro reálné odesílání kódu nastav do `.env` `Email__*` proměnné.
Podrobnosti a další varianty (pouze databáze, externí databáze) viz [`docker/README.md`](docker/README.md).

## Vývoj

### Backend

Pro lokální vývoj backendu spusť pouze databázi a API nezávisle na něm:

```bash
cp .env.example .env
docker compose -f docker/db-only.docker-compose.yaml --env-file .env up -d
dotnet run --project src/TeacherControl.Api
```

API běží na lokalním portu; migrace a seedování se provedou automaticky při startu.
Vývojové přihlášení: `test@example.com` / `TeacherControl123` (viz
[`docs/api/README.md`](docs/api/README.md)). OpenAPI schéma je v developmentu dostupné na
`/openapi/v1.json` a při buildu se exportuje do `docs/api/TeacherControl.Api.json`.

### Frontend

```bash
cd src/TeacherControl.web
pnpm install
pnpm dev
```

Mocky jsou ve vývoji výchozí (MSW) — backend není potřeba. Pro běh proti reálnému backendu
v `.env.local` nastav `VITE_USE_MOCKS=false`.
