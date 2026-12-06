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

| Metoda | URL                                                  | Význam                                                                                                                  |
|--------|------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------|
| GET    | `/api/teachers?pageNumber=1&pageSize=100&search=jan` | Stránkovaný seznam učitelů (`totalCount` pro stránkování), `search` hledá v jméně a loginu                              |
| GET    | `/api/teachers/{teacherId}`                          | Základní údaje o učiteli (`id`, `name`, `photoUrl`, `loginName`, `description`, `mood`, `averageRating`, `ratingCount`) |
| GET    | `/api/users/{userId}`                                | Veřejný profil uživatele (`id`, `displayName`, `teacherId`, `finishedBingoCount`, `roles`), bez e-mailu                 |
| GET    | `/api/users?pageNumber=1&pageSize=100&search=novak`  | Seznam uživatelů s e-maily a rolemi, **jen role `Admin`** (jinak 403)                                                   |
| GET    | `/api/auth/me`                                       | Přihlášený uživatel sám (feature Login)                                                                                 |
| GET    | `/api/school-terms/current`                          | Aktuální pololetí: `pololeti` (číslo jako v DB), `text`, `startsOn`, `endsOn`                                           |
| GET    | `/api/school-terms/{pololeti}`                       | Totéž pro libovolné číslo pololetí (např. `year` u ocenění v Ratingu)                                                   |

Role používejte přes konstanty v `Common/Users/UserRoles.cs` (`[Authorize(Roles = UserRoles.Admin)]`).
API vrací role malými písmeny (`student`, `teacher`, `admin`), jak je čeká frontend; převod dělá `UserRoles.ToApiRoles`.
Číslo a text pololetí počítejte přes `SchoolTermService`, ne vlastní kopií.
