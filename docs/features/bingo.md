# Bingo – MUST položky

## 1. Frontend
- **Co umí:** Student si na stránce /bingo vybere učitele ze seznamu (s vyhledáváním), vygeneruje si bingo desku a kliknutím označuje políčka. Může odeslat novou hlášku učitele a vidí, kdo je králem/královnou dne.
- **Hotovo, když:** student na /bingo vybere učitele, vygeneruje desku, označí políčka a po reloadu stránky vidí stejnou desku se stejně označenými políčky, může odeslat novou hlášku učitele a vidí, kdo je králem/královnou dne (kdo první splní bingo za den).
- **Vlastník:** Antonín Vaňouček

## 2. Backend
- **Co umí:** API vrací seznam učitelů a jejich hlášek, vygeneruje a uloží bingo desku pro studenta, ukládá označená políčka každého studenta zvlášť, přijímá nové hlášky od studentů a určí krále/královnu dne (první student, který za den splní bingo).
- **Hotovo, když:** endpointy jsou popsané v OpenAPI (docs/api/TeacherControl.Api.json), deska i označená políčka zůstanou uložená v databázi i po restartu serveru, nově odeslaná hláška se uloží a endpoint pro krále/královnu dne vrátí správného studenta.
- **Vlastník:** Matěj Prokopec

## 3. Design – návrh stránky /bingo
- **Co umí:** Návrh (wireframe/mockup) stránky /bingo: rozložení seznamu učitelů s vyhledáváním, bingo desky, formuláře pro zaslání hlášky a zobrazení krále/královny dne, včetně barev a vzhledu políček (neoznačené/označené/bingo).
- **Hotovo, když:** Návrh je hotový v Canvě, hotová stránka /bingo mu odpovídá a designér to potvrdí schválením (review) frontendového PR.
- **Vlastník:** Eva Brátová

# Bingo – D4 položky

## 1. Backend – schvalování hlášek
- **Co umí:** Nová hláška se uloží jako „čeká na schválení“. Správce dostane seznam čekajících hlášek i se jménem učitele a může je schválit nebo zamítnout. API vrací jen schválené hlášky (pro bingo i pro profil konkrétního učitele) a krále/královnu dne pro domovskou stránku. Bez přihlášení API nevrací nic.
- **Hotovo, když:** žák odešle hlášku a v bingu ani v profilu učitele ji nevidí. Správce ji vidí v přehledu čekajících hlášek, schválí ji a pak se zobrazí v bingu i v profilu učitele. Zamítnutá se nezobrazí nikdy. Nepřihlášený uživatel nevidí žádné hlášky ani učitele.
- **Vlastník:** Matěj Prokopec

## 2. Frontend – schvalování v profilu správce, hlášky v profilu učitele, král/královna dne
- **Co umí:** V „Můj profil“ má správce sekci „Čekající hlášky“: seznam hlášek, u každé jméno učitele a tlačítka 👍 Schválit / 👎 Zamítnout (komponentu převezme tým Login). V profilu /ucitel/<id> je sekce „Hlášky z binga“ (komponentu převezme tým Rating). Na domovské stránce je král/královna dne.
- **Hotovo, když:** správce v Můj profil vidí čekající hlášku s učitelem, klikne 👍 a hláška zmizí ze seznamu a objeví se v profilu učitele. Po 👎 zmizí a nikde se nezobrazí. Žák sekci „Čekající hlášky“ nevidí. Žák v profilu učitele vidí jen schválené hlášky (u učitele bez hlášek „Zatím žádné hlášky“). Na domovské stránce vidí, kdo dnes první splnil bingo.
- **Vlastník:** Antonín Vaňouček

## 3. Design – nové části binga
- **Co umí:** Návrh v Canvě pro sekci „Čekající hlášky“ v profilu správce, sekci „Hlášky z binga“ v profilu učitele a kartu krále/královny dne na domovské stránce.
- **Hotovo, když:** na nasazené aplikaci všechny tři části odpovídají návrhu v Canvě a designérka to potvrdí schválením (review) frontendového PR.
- **Vlastník:** Eva Brátová