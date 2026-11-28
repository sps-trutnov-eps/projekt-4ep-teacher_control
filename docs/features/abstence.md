# Feature: Abstence

## 1. UI Design a šablona stránky
- **Vlastník:** Novák
- **Popis funkcionality:** Vytvoření vizuálního rozvržení (HTML/CSS komponenty) pro přehled absencí učitelů, detail učitele a formulář pro nastavení zpoždění v souladu se styly celé aplikace.
- **Hotovo, když:** Stránka přesně odpovídá designovému systému projektu, je plně responzivní a připravená na napojení dynamických dat bez chyb v zobrazení.

## 2. Frontendová interaktivita a stav aplikace
- **Vlastník:** Blažík
- **Popis funkcionality:** Implementace interaktivních prvků na stránce – přepínání režimů zobrazení, rozklikávání detailu jednotlivých učitelů a klientská logika pro zadávání/změnu zpoždění.
- **Hotovo, když:** Uživatel může plynule přepínat zobrazení, po kliknutí na učitele se zobrazí jeho detail s historií a formulář pro zpoždění validuje a odesílá data na backend/do stavu aplikace.

## 3. Databázová vrstva a CRUD operace
- **Vlastník:** Hudeček
- **Popis funkcionality:** Návrh databázového schématu (tabulky pro absenci a náladu učitelů) a zprovoznění operací pro zápis a čtení těchto záznamů.
- **Hotovo, když:** Databázové schéma je vytvořené a je možné spolehlivě zapsat i načíst data o absenci a náladě učitele (ověřeno dotazy / API endpointy).

## D4

### 1. Sekce nálady a pozdních příchodů v profilu učitele (UI)
- **Vlastník:** Novák
- **Popis funkcionality:** Vytvoření a začlenění vizuální sekce pro zobrazení nálady a pozdních příchodů učitele do společného profilu učitele `/ucitel/<id>` v souladu se styly aplikace.
- **Hotovo, když:** Přihlášený uživatel otevře na nasazené aplikaci profil vybraného učitele (`/ucitel/<id>`) a přímo na stránce profilu uvidí přehlednou, správně nastylovanou sekci s aktuální náladou a záznamy pozdních příchodů daného učitele (na desktopu i mobilu bez rozbitého rozvržení).

### 2. Propojení s profilem učitele, hlášení prodlevy a skrytí pro nepřihlášené (Frontend)
- **Vlastník:** Blažík
- **Popis funkcionality:** Napojení sekce nálady a pozdních příchodů v profilu učitele `/ucitel/<id>` na reálná data, zobrazení srozumitelné hlášky při aktivní 30minutové prodlevě pro konkrétního žáka a zablokování zobrazení údajů o učitelích pro nepřihlášené uživatele.
- **Hotovo, když:** Nepřihlášený uživatel otevře stránku s absencemi a neuvidí žádné údaje o učitelích (je přesměrován na přihlášení nebo uvidí výzvu k přihlášení). Přihlášený žák odešle zápis nálady nebo zpoždění, po otevření profilu učitele (`/ucitel/<id>`) uvidí aktualizované údaje a při pokusu o další zápis před uplynutím 30 minut se mu zobrazí upozornění o čekací lhůtě.

### 3. 30minutové zamknutí učitele a ochrana API (Backend / DB)
- **Vlastník:** Hudeček
- **Popis funkcionality:** Úprava backendové logiky tak, aby se 30minutová prodleva mezi zápisy počítala pro každého učitele (zvlášť pro pozdní příchod a zvlášť pro náladu) a platila pro všechny žáky. Po úspěšném zápisu je učitel pro daný typ zápisu na 30 minut zamčený a další zápis od kohokoli server odmítne (`429` s hlavičkou `Retry-After` a varováním, že zápis už byl v posledních 30 minutách odeslán a ať to uživatel zkusí znovu za chvíli). Zamknutí je záměrné: brání tomu, aby víc žáků současně nahlásilo zpoždění téhož učitele a to se pak sečetlo jako jedno velké zpoždění. Zápis je atomický, takže ani souběžné požadavky neprojdou oba. Součástí je poskytování dat o náladě a pozdních příchodech pro profil `/ucitel/<id>` (včetně seznamu záznamů `GET /api/abstence/{id}/late-arrivals`) a zamítání neautorizovaných požadavků.
- **Hotovo, když:** Žák A na nasazené aplikaci zapíše zpoždění nebo náladu učitele a jakýkoli další pokus o zápis téhož typu u stejného učitele během 30 minut (i od žáka B) server odmítne s varováním; zápis u jiného učitele projde a po uplynutí 30 minut je zápis opět možný. Nepřihlášený uživatel nedostane ze serveru žádná data o učitelích (`401`).
