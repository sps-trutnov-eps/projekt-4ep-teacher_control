# Používání compose souborů

## docker-compose.yaml

Pro použití tohoto souboru stačí pouze spustit příkaz `docker compose --env-file ../.env up -d`.

Má čtyři proměnné, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_USER` a `PORT`, s tím že vyjma `POSTGRES_PASSWORD` je vše volitelné a
ve výchozí hodnota portu je `8080`, ostatní mají výchozí hodnotu `teacher_control`.

Kvůli tomu, že `POSTGRES_PASSWORD` je povinná proměnná, musíte ji nějak nastavit. Pokud zkopírujete `.env.example` a
udělá z něj `.env`, tak máte vlastně vše potřebné nastavené, jelikož si bere hodnoty z `.env`.

## db-only.docker-compose.yaml

Spustí pouze databázi PostgreSQL, například pro lokální vývoj, kdy API běží mimo Docker.
Příkaz: `docker compose -f db-only.docker-compose.yaml --env-file ../.env up -d`.

Má tři proměnné, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_USER` a `POSTGRES_PORT`, s tím že vyjma
`POSTGRES_PASSWORD` je vše volitelné. Výchozí hodnota portu je `5432`, `POSTGRES_DB` a `POSTGRES_USER`
mají výchozí hodnotu `teacher_control`. Hodnoty se opět berou z `.env`.

Databáze je dostupná pouze z místního počítače (`127.0.0.1`).

## app.docker-compose.yaml

Spustí aplikaci (web a API) bez databáze, ta se připojuje k externímu serveru PostgreSQL.
Příkaz: `docker compose -f app.docker-compose.yaml --env-file ../.env up -d --build`.

Povinné proměnné jsou `POSTGRES_HOST` a `POSTGRES_PASSWORD`. Volitelné jsou `POSTGRES_PORT` (výchozí `5432`),
`POSTGRES_DB` a `POSTGRES_USER` (obě výchozí `teacher_control`), `POSTGRES_SSL_MODE` (výchozí `VerifyFull`)
a `PORT` (port webu, výchozí `80`).

Spojení s databází je šifrované pomocí TLS. Pokud server používá self-signed certifikát, nastav
`POSTGRES_SSL_MODE` na `Require` nebo `VerifyCA` a poskytni kořenový certifikát.

## E-mail (ověřovací kódy)

Platí pro `docker-compose.yaml` i `app.docker-compose.yaml`. Do `.env` přidej:

```env
Email__Host=smtp.office365.com
Email__Port=587
Email__Username=jmeno@spstrutnov.cz
Email__Password=heslo
```

Bez `Email__Host` se kód jen vypíše do logu API.

## Výchozí administrátorský účet

Platí pro `docker-compose.yaml` i `app.docker-compose.yaml`. Do `.env` přidej:

```env
ADMIN_EMAIL=admin@spstrutnov.cz
ADMIN_PASSWORD=Silne-heslo-123
```

Při startu API se vytvoří role `Admin` a účet s tímto e-mailem (už ověřený) a roli se mu přiřadí.
Heslo musí splňovat pravidla Identity (min. 8 znaků, velké i malé písmeno, číslice a speciální znak),
jinak API při startu spadne s chybou. Když účet už existuje, heslo se **nepřepisuje** – jen se mu
doplní role `Admin`. Bez obou proměnných se nic nevytváří; vyplněná jen jedna z nich je chyba.

Při lokálním spuštění přes `dotnet run` použij místo toho user-secrets:

```bash
dotnet user-secrets set "AdminUser:Email" "admin@spstrutnov.cz" --project src/TeacherControl.Api
dotnet user-secrets set "AdminUser:Password" "Silne-heslo-123" --project src/TeacherControl.Api
```
