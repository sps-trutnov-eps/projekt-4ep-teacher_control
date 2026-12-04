\# D4 – Pololetní hlasování v jedné aplikaci



\*\*Cíl týmu:\*\* Pololetí jde uzavřít a vítězové kategorií se zapíšou natrvalo. Výsledky ukazují i minulá pololetí. Hlasování a výsledky pracují s kategoriemi z databáze a žák vidí, kde už hlasoval. Bez přihlášení se nesmí zobrazit nic o učitelích a ocenění z uzavřených pololetí se zobrazují v profilu učitele (sekci skládá tým Rating).



\## D4.1 Uzavření pololetí a trvalé zapsání vítězů (backend + zabezpečení)



\*\*Vlastník:\*\* Čestmír Kalousek



\*\*Co umí:\*\* Správce (role Admin) může aktuální pololetí uzavřít. Pro každou kategorii se z hlasů pololetí určí vítězný učitel (při shodě hlasů vítězí všichni učitelé se shodným nejvyšším počtem, kategorie bez hlasů vítěze nemá) a zapíše se natrvalo do historických titulů. Uzavřené pololetí nejde znovu uzavřít ani v něm hlasovat, další pololetí začíná s nulovými hlasy. API vrací výsledky aktuálního i uzavřených pololetí a ocenění jednoho učitele z uzavřených pololetí (pro profil učitele). Všechny endpointy Pololetí vyžadují přihlášení, odhlášený uživatel se o učitelích nic nedozví.



\*\*Hotovo, když:\*\*

\- Odhlášený uživatel otevře stránku Pololetí a je vyzván k přihlášení, žádné jméno učitele nevidí a všechny požadavky na `/api/pololeti/\*` v síťovém panelu vrací 401.

\- Správce na nasazené aplikaci uzavře pololetí a v uzavřeném pololetí se u každé kategorie s hlasy objeví vítěz. Po obnovení stránky, i po nasazení nové verze, tam vítězové stále jsou.

\- Správce zkusí totéž pololetí uzavřít podruhé a dostane srozumitelnou chybu, vítězové se nezdvojí. Žák, který není správce, dostane při pokusu o uzavření 403.

\- Po uzavření mají všechny karty učitelů nulové hlasy nového pololetí a žák může hlasovat znovu. Do uzavřeného pololetí se hlasovat nedá.

\- Ocenění vítězného učitele je k dispozici jen z uzavřených pololetí, průběžné pořadí otevřeného pololetí se mezi ocenění nepočítá.



\## D4.2 Hlasování s kategoriemi z databáze a přehled, kde žák hlasoval (frontend)



\*\*Vlastník:\*\* Denis Molodčij



\*\*Co umí:\*\* Stránka hlasování bere kategorie z databáze (žádné placeholder názvy ve kódu). Žák vidí přehled všech kategorií a u každé buď „Hlasoval jsi pro: jméno učitele“, nebo „Ještě jsi nehlasoval“. Na kartě učitele je u kategorie, ve které žák hlasoval pro tohoto učitele, označení „Tvůj hlas“ a u ostatních učitelů nabídka hlas přesunout. Stránka je dostupná jen přihlášenému, odhlášený je přesměrován na přihlášení a před tím se nezobrazí nic o učitelích. Chyby (nepřihlášen, pololetí je už uzavřené, výpadek serveru) se žákovi vysvětlí česky.



\*\*Hotovo, když:\*\*

\- Odhlášený uživatel otevře adresu stránky hlasování a skončí na přihlášení, bez jmen učitelů.

\- Přihlášený žák otevře Pololetí a vidí všechny kategorie z databáze. Když se do databáze přidá nová kategorie, objeví se po obnovení stránky bez nového nasazení.

\- Žák zahlasuje ve dvou kategoriích a v přehledu se u obou objeví jméno učitele, u ostatních kategorií stojí „Ještě jsi nehlasoval“. Po obnovení stránky a po odhlášení a opětovném přihlášení stav zůstává.

\- Žák přesune hlas ve stejné kategorii k jinému učiteli a přehled ukazuje nového učitele, počty hlasů na obou kartách se změní o jedna.

\- Po uzavření pololetí správcem žák uvidí nové pololetí a v přehledu je u všech kategorií opět „Ještě jsi nehlasoval“.



\## D4.3 Výsledky, minulá pololetí a uzavření pololetí (frontend)



\*\*Vlastník:\*\* Adam Vojtěch



\*\*Co umí:\*\* Stránka Výsledky ukazuje žebříček učitelů v každé kategorii pro vybrané pololetí. Žák si přepíná mezi aktuálním pololetím (průběžné pořadí) a uzavřenými pololetími, u uzavřených je vidět trvale zapsaný vítěz s motivem konce soutěže. Správce má na stránce tlačítko „Uzavřít pololetí“ s potvrzením. Běžný žák ho nevidí. Součástí je komponenta „Ocenění“ pro profil učitele (zobrazí název kategorie a pololetí u každého ocenění z uzavřených pololetí), kterou do profilu skládá tým Rating. Odhlášený uživatel stránku ani ocenění neuvidí.



\*\*Hotovo, když:\*\*

\- Přihlášený žák otevře Výsledky, vidí žebříček všech kategorií aktuálního pololetí a v přepínači nabídku uzavřených pololetí. Po výběru uzavřeného pololetí vidí jeho vítěze, kteří odpovídají tomu, co bylo při uzavření.

\- Žák tlačítko „Uzavřít pololetí“ nevidí. Správce ho vidí, po potvrzení se pololetí uzavře, v přepínači přibyde uzavřené pololetí s vítězi a aktuální pololetí se vynuluje.

\- V profilu učitele, který vyhrál kategorii v uzavřeném pololetí, je v sekci Ocenění položka s názvem kategorie a pololetím. U učitele bez ocenění stojí „Zatím bez ocenění“. Průběžný vítěz otevřeného pololetí se mezi oceněními neukazuje.

\- Odhlášený uživatel na adrese stránky Výsledky skončí na přihlášení a nevidí žádné jméno učitele.



\## D4 – Co se musí domluvit jako první



Položky D4.1 až D4.3 na sobě závisí. Než začne kdokoliv psát kód, domluví se členové týmu na následujícím a výsledek zapíšou sem nebo do popisu PR.



1\. \*\*Tvar API (Čestmír, Denis, Adam).\*\* Názvy endpointů a tvary odpovědí pro uzavření pololetí, výsledky (aktuální i uzavřená pololetí a jejich seznam) a ocenění učitele. Návrh k potvrzení: `POST /api/pololeti/close`, `GET /api/pololeti/results?pololeti=<číslo>` a `GET /api/pololeti/teachers/{teacherId}/awards`. Čestmír je dá do OpenAPI jako první (`pnpm gen:api`), až potom na nich Denis a Adam staví. Do té doby frontend používá MSW mocky podle dohodnutého tvaru.

2\. \*\*Co znamená „uzavřené pololetí“ (Čestmír, Adam).\*\* Jak se uzavření pozná v databázi a v API (například existencí historických titulů, nebo příznakem) a že pololetí se číslují jako dosud (0 = 1. pololetí 2026/2027).

3\. \*\*Pravidla výsledků (Čestmír, Adam).\*\* Shoda hlasů (vítězí všichni se stejným nejvyšším počtem), kategorie bez hlasů (bez vítěze) a pořadí v žebříčku při shodě.

4\. \*\*Chyby (Čestmír, Denis, Adam).\*\* Jaký stavový kód vrací nepřihlášen (401), nesprávce (403), už uzavřené pololetí (409) a jaký text se k tomu žákovi zobrazí.

5\. \*\*Ochrana stránek (Denis, Adam).\*\* Jedno společné řešení přesměrování odhlášeného na přihlášení pro stránky hlasování i výsledků. Nedělají se dvě různé.

6\. \*\*Komponenta Ocenění pro profil (Adam, tým Rating).\*\* Jméno komponenty, parametr `teacherId` a kdo ji do profilu učitele zapojí. Domluví se s týmem Rating.

7\. \*\*Pořadí práce a společné ověření (celý tým).\*\* Nejdřív body 1 až 6, potom backend D4.1, frontend D4.2 a D4.3 a nakonec všichni společně projdou všechny „Hotovo, když“ z D4.1 až D4.3 na nasazené aplikaci.



