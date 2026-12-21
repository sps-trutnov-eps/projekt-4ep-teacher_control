# Rating

## D2

### Backend

**Co umí:** Poskytovat data z databáze na základě požadavků frontendu.

**Hotovo, když:** bude úspěšně číst data z databáze, vypočítávat hodnocení (recenze, abstence a bingovost) a odesílat je společně s dalšími údaji (fotografií, jménem, příjmením, biem a oceněním) na vyžádání frontendu.

**Vlastník:** Adam Bureš

### Frontend

**Co umí:** Vyžádat si potřebná data od API serveru a zobrazit je v podobě profilu učitele.

**Hotovo, když:** bude zobrazovat fotografii, jméno, příjmení, bio, hodnocení (recenze, abstence, bingovost) a ocenění pro daného učitele podle dat získaných z API serveru.

**Vlastník:** Jakub Kneifel

## D4

### Backend

**Co umí:** Ve spolupráci s ostatními týmy upravit databázi tak, aby obsahovala pouze potřebná data. Dodávat potřebná data frontendu prostřednictví API.

**Hotovo, když:** Žák může otevřít stránku `/ucitel/<id>` a zobrazí se mu profil učitele s fotografií, biem, hodnocením (informací, zda žák napsal recenzi, a možnost ji upravit), abstencí, náladou a bingovostí. Profil také zobrazí pět nejvíce bongovaných hlášek a ocenění z uzavřených pololetí včetně odkazů na ocenění. Kód projde všechny testy, bude schválen a sloučen do větve `staging`, řádně zdokumentován a co nejrychlejší.

**Vlastník:** Adam Bureš

### Frontend

**Co umí:** Zobrazit na stránce `/ucitel/<id>` profil učitele s nejdůležitějšími údaji z ostatních funkcí aplikace.

**Hotovo, když:** Žák může otevřít stránku `/ucitel/<id>` a zobrazí se mu profil učitele s fotografií, biem, hodnocením (informací, zda žák napsal recenzi, a možnost ji upravit), abstencí, náladou a bingovostí. Profil také zobrazí pět nejvíce bongovaných hlášek a ocenění z uzavřených pololetí včetně odkazů na ocenění. Kód projde všechny testy, bude schválen a sloučen do větve `staging`, řádně zdokumentován a co nejrychlejší.

**Vlastník:** Jakub Kneifel
