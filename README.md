# Moje Rachunki – aplikacja PWA

🔗 **Wersja online:** https://krslowik.github.io/myBills-PWA/

<p align="center">
  <img src="screenshot.png" alt="Zrzut ekranu aplikacji" width="300">
</p>

Prosta aplikacja PWA do kontrolowania stałych miesięcznych rachunków.
Użytkownik tworzy listę rachunków (np. Tauron, czynsz, internet) i co miesiąc
odhacza te, które zapłacił. Przy zapłaconej pozycji wyświetla się data zaznaczenia.
Z początkiem nowego miesiąca wszystkie rachunki są ponownie niezapłacone.

## Funkcje

- dodawanie i usuwanie rachunków,
- zaznaczanie „zapłacone” z zapisaniem daty zapłaty,
- osobny stan dla każdego miesiąca (automatyczny „reset” w nowym miesiącu),
- historia płatności z poprzednich miesięcy (osobna strona),
- podpowiedzi nazw rachunków podczas wpisywania (dane z pliku JSON),
- wskaźnik połączenia online/offline w nagłówku,
- komunikat „Dostępna nowa wersja” z przyciskiem odświeżenia,
- zapis danych w pamięci urządzenia (`localStorage`) – bez serwera i bazy danych,
- działanie offline, także dla stron, których nie ma w cache (strona `offline.html`),
- układ responsywny (dwie kolumny na dużych ekranach),
- możliwość instalacji na telefonie i komputerze (Web App Manifest).

## Struktura plików

| Plik                           | Opis                                                     |
| ------------------------------ | -------------------------------------------------------- |
| `index.html`                   | strona główna – lista rachunków                          |
| `history.html`                 | historia płatności z poprzednich miesięcy                |
| `offline.html`                 | strona wyświetlana offline, gdy brak strony w cache      |
| `style.css`                    | wygląd, zmienne CSS, media queries, `display-mode`       |
| `main.js`                      | logika aplikacji, rejestracja i aktualizacja SW          |
| `history.js`                   | wyświetlanie historii płatności                          |
| `sw.js`                        | Service Worker – cache, strategie, działanie offline     |
| `data/suggestions.json`        | podpowiedzi nazw rachunków                               |
| `manifest.json`                | opis aplikacji do instalacji (nazwa, ikony, kolory)      |
| `icon-192.png`, `icon-512.png` | ikony aplikacji                                          |


## Service Worker

| Zasoby                                  | Strategia              | Cache                     |
| --------------------------------------- | ---------------------- | ------------------------- |
| pliki aplikacji (HTML, CSS, JS, ikony)  | cache first            | `rachunki-statyczny-vX`   |
| dane (`data/suggestions.json`)          | stale-while-revalidate | `rachunki-dane-vX`        |

- **install** – zapisuje w cache pliki aplikacji (precache) i pierwszą kopię danych,
- **activate** – usuwa cache poprzednich wersji,
- **fetch** – obsługuje tylko żądania GET z własnej domeny; plik pobrany z sieci
  jest dopisywany do cache; przy braku sieci nawigacja pokazuje `offline.html`.

**Aktualizacja:** przy każdej zmianie plików aplikacji należy zmienić stałą `WERSJA`
w `sw.js`. Nowa wersja Service Workera nie aktywuje się sama – czeka, a strona
pokazuje pasek „Dostępna nowa wersja”. Po kliknięciu „Odśwież” strona wysyła do SW
wiadomość `SKIP_WAITING`, nowa wersja przejmuje kontrolę i strona się przeładowuje.

**Znany problem:** `cache.addAll()` może pobrać plik z cache HTTP przeglądarki
i zapisać jego starą wersję (#14). Podczas testów warto zaznaczyć w DevTools
_Network → Disable cache_.

## Uruchomienie

Funkcje PWA (Service Worker, instalacja) działają tylko przez `https://` lub `localhost`.
Otwarcie pliku `index.html` dwuklikiem (`file://`) nie uruchomi Service Workera.

**Sposób 1 – terminal (zalecany)**, w folderze projektu:

```
python -m http.server 8080
```

a następnie otworzyć w przeglądarce `http://localhost:8080/`.

**Sposób 2 – VS Code:** zainstalować rozszerzenie _Live Server_, otworzyć w VS Code
**folder projektu** (nie folder nadrzędny), kliknąć prawym przyciskiem na `index.html`
→ _Open with Live Server_. Jeśli otwarty jest folder nadrzędny, adres aplikacji zawiera
podfoldery (np. `/Ćwiczenia1/App/`) i tylko adresy z tym początkiem są obsługiwane
przez Service Workera (scope).

### Uwagi

- **Nie używać `npx serve`.** Serwer ten domyślnie przekierowuje `offline.html` na `/offline`
  („czyste adresy”). Przekierowana odpowiedź zapisana w cache nie może zostać użyta przy
  otwieraniu strony, więc zamiast strony offline pojawia się błąd „Ta witryna jest nieosiągalna”.
- **Każdy adres ma osobnego Service Workera i osobny cache** (`localhost:8080`,
  `127.0.0.1:5500` itd.). Service Worker zostaje w przeglądarce także po wyłączeniu serwera.
  Jeśli pod danym adresem pokazuje się inna, wcześniej uruchamiana aplikacja, należy
  w DevTools wybrać _Application → Storage → Clear site data_ albo użyć innego portu.
- Podczas pracy nad kodem warto zaznaczyć w DevTools _Application → Service workers →
  Update on reload_, żeby każde odświeżenie instalowało najnowszą wersję `sw.js`.

## Instalacja na telefonie

Otwórz https://krslowik.github.io/myBills-PWA/ na telefonie, a następnie:

- **Android (Chrome):** menu ⋮ → _Zainstaluj aplikację_ / _Dodaj do ekranu głównego_,
- **iPhone (Safari):** _Udostępnij_ → _Do ekranu początkowego_.
