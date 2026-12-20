# OpenAPI schéma

Sem backend commituje `TeacherControl.Api.json` vyexportovaný z `src/TeacherControl.Api`.

Frontend si z něj generuje typy: `cd src/TeacherControl.web && pnpm gen:api`.

**Stav:** popsané endpointy jsou zatím nekompletní a budou se ještě měnit. Featury, jejichž
endpoint ve schématu ještě není, ho mockují přes MSW a tvar odpovědi si drží ve svém `types.ts`.
Jakmile endpoint v exportu přibude, stačí spustit `pnpm gen:api`.

## Společné endpointy (`src/TeacherControl.Api/Common`)

Základní data, která potřebuje víc featur. Featury by je měly používat (na frontendu i přes
`TeacherService` / `UserService` v backendu) místo vlastních kopií stejného dotazu.
Všechny vyžadují přihlášení.

| Metoda | URL                                                  | Význam                                                                                                                                                                   |
|--------|------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| GET    | `/api/teachers?pageNumber=1&pageSize=100&search=jan` | Stránkovaný seznam učitelů (`totalCount` pro stránkování), `search` hledá v jméně a loginu. Skryté jen s `includeHidden=true`, **jen role `Admin`** (jinak 403)          |
| GET    | `/api/teachers/{teacherId}`                          | Základní údaje o učiteli (`id`, `name`, `photoUrl`, `loginName`, `description`, `mood`, `averageRating`, `ratingCount`, `isHidden`). Skrytý učitel je 404, kromě správce |
| POST   | `/api/teachers`                                      | Přidá učitele, **jen role `Admin`**. Tělo `{ name, photoUrl?, loginName?, description? }`, vrací 201 + učitele, 409 při stejném jméně                                    |
| PUT    | `/api/teachers/{teacherId}`                          | Upraví jméno, fotku, login a popis (stejné tělo jako POST), **jen role `Admin`**. Nálada a hodnocení se nemění                                                           |
| PUT    | `/api/teachers/{teacherId}/visibility`               | Skryje (`{ "isHidden": true }`) nebo znovu zobrazí (`false`) učitele, **jen role `Admin`**                                                                               |
| GET    | `/api/users/{userId}`                                | Veřejný profil uživatele (`id`, `displayName`, `teacherId`, `finishedBingoCount`, `roles`), bez e-mailu                                                                  |
| GET    | `/api/users?pageNumber=1&pageSize=100&search=novak`  | Seznam uživatelů s e-maily a rolemi, **jen role `Admin`** (jinak 403)                                                                                                    |
| GET    | `/api/auth/me`                                       | Přihlášený uživatel sám (feature Login)                                                                                                                                  |
| GET    | `/api/school-terms/current`                          | Aktuální pololetí: `pololeti` (číslo jako v DB), `text`, `startsOn`, `endsOn`                                                                                            |
| GET    | `/api/school-terms/{pololeti}`                       | Totéž pro libovolné číslo pololetí (např. `year` u ocenění v Ratingu)                                                                                                    |

### Seznam učitelů a skrývání

Seznam učitelů je jen v DB. `DatabaseSeeder` vloží výchozí učitele (a jejich hlášky) **jen do prázdné
tabulky** `Teachers`, dál ho spravuje správce přes endpointy výše. Skrytí je „soft hide“: nic se nemaže,
učitel jen zmizí z výpisů a detailů všech featur (Abstence, Pololetí, Rating, Recenze, Bingo) a nejde mu
přidat hodnocení, recenzi, hlas, pozdní příchod, náladu ani hlášku. Jeho hlášky se nedávají do nových
bingo tabulek, už vygenerované tabulky zůstávají. Ve vlastních dotazech na `Teachers` používejte
`.Visible()` (`Common/Teachers/TeacherQueryExtensions.cs`).

Role používejte přes konstanty v `Common/Users/UserRoles.cs` (`[Authorize(Roles = UserRoles.Admin)]`).
API vrací role malými písmeny (`student`, `teacher`, `admin`), jak je čeká frontend; převod dělá `UserRoles.ToApiRoles`.
Číslo a text pololetí počítejte přes `SchoolTermService`, ne vlastní kopií.
