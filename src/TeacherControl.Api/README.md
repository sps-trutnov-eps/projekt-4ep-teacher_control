# Instrukce pro strukturu a práci s backendem (API)

V tomto README jsou instrukce, jako například jakou strukturu v projektu udržovat.

## Struktura projektu

Každý tým má ve složce `/Features` vlastní složku, která nese jméno týmu. Například `/Features/Abstence`. Uvnitř této 
složky budou složky pro rozdělení na `Controllers`, `Services` a `Models`.

### Proč na Controllers a Services

Cíly jsou ve výsledku tři. První je rozdělit kód na dvě části, první je endpoint (v Controlleru), kde se zajistí věci, 
jako že uživatel má práva k tomuto endpointu, že je přihlášený a že tam nejsou hovadiny. Ta druhá část je v Services, 
kde se zajistí komunikace s databází a příslušná logika, pokud nějaká je.

Druhý cíl je, že kdyby tým měl zájem o testování kódu, tak je mnohem jednodušší testovat kód v `Services` než v
`Controllers`.

Třetí se týká druhého, jelikož v případě že by nějaký tým měl zájem o testování kódu, tak kvůli jednoduchosti testování
to rozdělí na `Controllers` a `Services`, ale tím pádem už ztrácíme konzistenci mezi týmy.

## Cesty v API

Cesty v API jsou celkem jednoduché. Budou formátu `/api/{controller}/{action}/{id}`. V případě, že endpoint metoda je 
nějaký víceslovný název, tak lze jej přejmenovat do formátu `{word-word-word}`.

## OpenAPI

API popisujeme pomocí OpenAPI. Specifikace je dostupná v development prostředí na `/openapi/v1.json`
a při buildu se exportuje do souboru `openapi.json` v /docs/api/.

## Příprava na PR

Před otevření PR je vždy potřeba projet menší checklist, který zajistí, že kód dodržuje požadavky repozitáře.

Celý proces je pro backend automatizovaný. Před provedení commitu je potřeba za prvé spustit `dotnet build` pro případné
upozornění na build errory a hlavně pro vygenerování API schématu pro frontend. Za druhé je potřeba spustit `dotnet format`,
který zaručí, že kód používá stejné formátovaní jako zbytek repozitáře.

Pokud už jste commit udělali, je přijatelné udělat jednoduchý commit s názvem např. `format` nebo `update api schema` se
změnami, které udělají `dotnet format` a `dotnet build`.

## Localní DB

Údaje pro databázi a testovacího uživatele. Databázi lze lokálně vyřešit pomocí db-only.compose.yaml.

- Database: `localhost:5432`, database/user `control`.
- Development login: `test@example.com` / `TeacherControl123`.
[.env](.env)

## Zobrazení verze ve webové aplikaci
API vrací commit, ze kterého běží, na adrese `GET /api/version`. Používá proměnnou `SOURCE_COMMIT`.
Při sestavení Docker image se commit vloží příkazem `--build-arg SOURCE_COMMIT=<SHA>`;
v Compose lze hodnotu přepsat v `.env`. Při lokálním spuštění přes `dotnet run`
nastavte `SOURCE_COMMIT` v prostředí nebo v souboru `src/TeacherControl.Api/Properties/launchSettings.json`.

## Přihlášení – e-mail s kódem

Kód se vždy vypíše do konzole. Aby se poslal i e-mailem, nastavte email, který bude používan jako ten co bude posílat emaily. 

Odesílání je otestováno (a funguje), jestliže je zdrojový email ze stejné domény (jmeno@spstrutnov.cz)

```bash
dotnet user-secrets set "Email:Host" "smtp.office365.com" --project src/TeacherControl.Api
dotnet user-secrets set "Email:Port" "587" --project src/TeacherControl.Api
dotnet user-secrets set "Email:Username" "jmeno@spstrutnov.cz" --project src/TeacherControl.Api
dotnet user-secrets set "Email:Password" "heslo" --project src/TeacherControl.Api
```

