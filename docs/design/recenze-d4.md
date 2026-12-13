# Recenze D4 – návrh designu

Vlastník: Zbitek (design). Návrh dodržuje [`design_rules.md`](design_rules.md) a je pro desktop
i mobil (375 px). Každá obrazovka má vlevo desktop, vpravo mobil.

- Návrh v Canvě – mobil: https://canva.link/ydftf6onn3kydjd
- Návrh v Canvě – desktop: https://canva.link/m79r7lvvdammi93
- Zdroj obrázků: [`recenze-d4/navrh.html`](recenze-d4/navrh.html) (otevři v prohlížeči)

## Obrazovky

| # | Obrazovka | Náhled |
| --- | --- | --- |
| 01 | Profil učitele, žák bez hodnocení (prázdný formulář) | ![](recenze-d4/01-profil-prazdny-formular.png) |
| 02 | Formulář: chyby u chybějících hvězdiček a textu | ![](recenze-d4/02-formular-chyby.png) |
| 03 | Žák už hodnotil: Upravit/Smazat, štítek „Tvoje recenze“, cizí recenze nahlášena | ![](recenze-d4/03-profil-vlastni-hodnoceni.png) |
| 04 | Úprava vlastního hodnocení | ![](recenze-d4/04-uprava-hodnoceni.png) |
| 05 | Okno Nahlásit (s chybou u „Jiný důvod“ bez popisu) | ![](recenze-d4/05-okno-nahlasit.png) |
| 06 | Potvrzení smazání | ![](recenze-d4/06-smazat-potvrzeni.png) |
| 07 | Profil učitele očima správce: jméno a e-mail autora | ![](recenze-d4/07-profil-spravce.png) |
| 08 | Stránka správce Nahlášené recenze | ![](recenze-d4/08-nahlasene-recenze.png) |
| 09 | Nahlášené recenze, filtr Skryté | ![](recenze-d4/09-skryte-recenze.png) |
| 10 | Žák na adrese stránky správce | ![](recenze-d4/10-bez-opravneni.png) |
| 11 | Prázdné stavy | ![](recenze-d4/11-prazdne-stavy.png) |
| 12 | Stavy komponent: hover, active, focus, zakázané | ![](recenze-d4/12-stavy-komponent.png) |

## Sekce Recenze v profilu `/ucitel/<id>`

Kartu a nadpis „Recenze“ kreslí profil, sekce dodává jen obsah. Pořadí shora:

1. **Souhrn** – průměr velkým číslem (28 px, tučně, `brand.8`, česká desetinná čárka „4,2“),
   vedle `Rating` jen pro čtení s `fractions={2}` a pod ním `Text c="dimmed" size="sm"`
   „průměr z N hodnocení“. Bez hodnocení „–“ a „zatím bez hodnocení“.
2. `Divider`.
3. **Formulář nebo vlastní hodnocení** – vnitřní `Card` se světle modrým pozadím (`bg="brand.0"`,
   okraj `brand.2`), zvýrazňuje, že jde o žákovu vlastní věc.
   - Prázdný formulář: `Title order={3}` „Tvoje hodnocení“ + pomocný text „Ostatní žáci uvidí
     recenzi jako „Anonymní žák“.“; `Rating size="xl"` (na mobilu `size={40}` kvůli dotyku) s
     popiskem „Počet hvězdiček *“ a vedle „4 z 5“; `Textarea` „Text recenze *“, `autosize minRows={4}`,
     počítadlo „0 / 5000“ vpravo dole (`size="sm" c="dimmed"`); tlačítko „Odeslat hodnocení“.
   - Chyby (obr. 02): hvězdičky „Vyber počet hvězdiček (1–5).“, text „Napiš text recenze.“ –
     červeně pod polem (Mantine `error` prop).
   - Vlastní hodnocení (obr. 03): ikona uživatele, „Tvoje hodnocení“, `Badge` „Tvoje recenze“
     (`variant="light"`), datum vpravo, hvězdičky, text, tlačítka **Upravit** (`variant="outline"`)
     a **Smazat** (`color="red"`). Na mobilu tlačítka vedle sebe na celou šířku (`grow`).
   - Úprava (obr. 04): stejný formulář předvyplněný, nadpis „Upravit hodnocení“, tlačítka
     „Uložit změny“ a „Zrušit“ (outline).
   - Smazat otevře potvrzovací `Modal` (obr. 06): „Smazat hodnocení?“, Zrušit (outline) + Smazat (červené).
4. **Seznam** – `Title order={3}` „Recenze žáků“ + šedě počet. Každá recenze je `Card` (12 px, okraj):
   - hlavička: šedý kruh s ikonou uživatele + **„Anonymní žák“**, datum vpravo (`dimmed`, 14 px),
   - hvězdičky (`Rating readOnly`), text (16 px, řádkování 1.5),
   - vpravo dole `Button variant="subtle" color="gray" size="sm"` s ikonou vlajky „Nahlásit“,
     při hoveru červený text. Po nahlášení místo tlačítka zelené „✓ Nahlášeno“.
   - u vlastní recenze v seznamu štítek „Tvoje recenze“ a tlačítko Nahlásit chybí.

## Pohled správce

- V profilu (obr. 07) místo „Anonymní žák“ jméno autora a pod textem šedý pruh (`bg="gray.0"`,
  radius 8) „**Autor:** jméno · **E-mail:** e-mail“. Tlačítko Nahlásit správce nemá.
- Stránka **Nahlášené recenze** (obr. 08, 09), položka v menu jen pro roli `Admin`:
  - `Title order={1}` + pomocný text, pod tím `SegmentedControl` **Nahlášené / Skryté**
    s počty (na mobilu přes celou šířku),
  - karta: odkaz na učitele (`teacherProfilePath`), datum recenze, vpravo `Badge` „3× nahlášeno“
    (žlutý, `color="yellow"`) nebo „Skrytá“ (`color="red"`), hvězdičky, text, pruh s autorem,
  - důvody nahlášení pod sebou: žlutý pruh vlevo (3 px `#D99A17`, tedy barva hvězdiček),
    tučně důvod · datum, pod tím popis,
  - tlačítka vpravo dole: **Ponechat** (outline) a **Skrýt** (červené); ve filtru Skryté jen
    **Zobrazit** (hlavní, ikona oka). Na mobilu tlačítka přes celou šířku.
  - po akci karta zmizí a ukáže se notifikace (zelený pruh vlevo): „Recenze skryta – najdeš ji
    pod filtrem Skryté“, „Recenze ponechána“, „Recenze je znovu vidět“.
- Prázdný stav (obr. 11): karta se zeleným ✓ „Žádné nahlášené recenze“.
- Žák na adrese stránky (obr. 10): karta s červeným zámkem, „Na tuto stránku nemáš oprávnění“,
  „Nahlášené recenze může spravovat jen správce.“, tlačítko „Zpět na Domů“.

## Okno Nahlásit (obr. 05)

`Modal` uprostřed, ztmavené pozadí, zavírací křížek, titulek „Nahlásit recenzi“.

- citace nahlašované recenze (šedé pozadí, kurzíva, max. 2 řádky),
- `Radio.Group` „Důvod nahlášení *“: Urážlivý nebo vulgární obsah / Nepravdivé informace /
  Spam nebo nesouvisí s učitelem / Jiný důvod,
- `Textarea` „Popis (nepovinné)“; u „Jiný důvod“ je povinný a chyba zní „U „Jiný důvod“ napiš popis.“,
- tlačítka Zrušit (outline) a **Nahlásit** (červené). Na mobilu pod sebou přes celou šířku,
  Nahlásit nahoře.
- po odeslání notifikace „Recenze nahlášena – správce ji zkontroluje.“

## Stavy (obr. 12)

| Prvek | Hover | Active | Focus |
| --- | --- | --- | --- |
| Hvězdičky (formulář) | náhled do kurzoru světlejší zlatou | vybrané `#D99A17` | 2 px modrý outline |
| Hlavní tlačítko | `brand.7` | `brand.8`, posun o 1 px | 2 px modrý outline, odsazení 2 px |
| Vedlejší tlačítko | pozadí `brand.0` | pozadí `brand.1` | outline |
| Červené tlačítko | `red.7` | `red.8` | outline |
| Nahlásit | text červený, světlé pozadí | pozadí `red.1` | outline |
| Textové pole | okraj `brand.2` | – | okraj `brand.6` + jemná modrá záře |

Zakázané tlačítko má průhlednost 50 % (Mantine to dělá samo přes `disabled`/`loading`).

## Pravidla pro implementaci

- Barvy jen přes theme (`brand.*`, `red.*`, `green.*`, `yellow.*`, `dimmed`) – ve featuře žádné hex kódy.
- Mezery jen `xs` 8 / `md` 16 / `lg` 24 / `xl` 32. Mezi recenzemi `md`, mezi bloky sekce `lg`.
- Tlačítka min. 40 px (výchozí `size="md"`), na mobilu dotykové cíle min. 44 px.
- Na 375 px nic nesmí vodorovně přetékat: hlavičky recenzí a tlačítka zalamovat (`wrap="wrap"`).
- Notifikace přes `@mantine/notifications` (`notifications.show`, `color="green"` / `"red"`).

## Kontrola u PR frontendu

Designér projde PR `recenze/frontend` proti obrázkům 01–12 na desktopu a v DevTools na 375 px
a shodu potvrdí schválením (Approve) PR.
