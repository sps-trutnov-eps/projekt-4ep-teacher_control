# User Profile (Můj profil)

Stránka zobrazující informace o přihlášeném uživateli a jeho vlastní aktivitu v systému. Nepřihlášený uživatel je přesměrován na `/login`.

## Co zobrazuje:

- Celé jméno / zobrazované jméno uživatele
- Školní e-mail (`@spstrutnov.cz`)
- Uživatelské ID
- Role uživatele v systému (Student, Učitel, Správce)
- Stav účtu a ověření
- Možnost odhlášení
- Vlastní aktivita přihlášeného uživatele (`GET /api/auth/me/activity`):
  - Moje recenze (z F3 Recenze)
  - Moje hlasy v pololetním hlasování
  - Moje hlášky z binga (včetně stavu schválení)
