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