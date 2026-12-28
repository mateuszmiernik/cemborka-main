# Meta Pixel i pliki cookies — jak to działa i co masz zrobić

## Krótka odpowiedź: tylko strona główna?

**Nie. Baner zgód i Meta Pixel muszą być na wszystkich podstronach**, a nie tylko na
stronie głównej:

1. Reklamy z Facebooka/Instagrama zwykle prowadzą wprost na podstronę produktu
   (`/produkt/?slug=...`), kolekcję (`/pralinki/`) albo listę modeli (`/modele/`) —
   gdyby Pixel był tylko na stronie głównej, nie zmierzyłby tych wejść.
2. Zgoda zapisuje się w cookie `cemborka_consent` na całej domenie, więc baner
   pokaże się tylko raz (przy pierwszej wizycie, na dowolnej podstronie) i nie
   będzie się pokazywać przy kolejnych wejściach.
3. Prawnie Pixel nie może się załadować przed zgodą (`connect.facebook.net`
   i cookies `_fbp`/`_fbc`) — dlatego jest ładowany dopiero po kliknięciu
   „Akceptuję wszystkie” albo po włączeniu marketingu w „Dostosuj”.

## Co jest już zrobione

- `js/consent.js` — jedyne miejsce z konfiguracją Pixela:
  - zmienna `META_PIXEL_ID` (na razie pusta),
  - zapis/odczyt zgody w cookie `cemborka_consent` (12 miesięcy, wersja zgody),
  - ładowanie Pixela wyłącznie po zgodzie marketingowej (`PageView` na każdej podstronie),
  - wycofanie zgody: `fbq('consent','revoke')`, usunięcie `_fbp`/`_fbc` i przeładowanie strony,
  - API `window.CemborkaConsent.track(...)` na przyszłe zdarzenia (np. `ViewContent`).
- `css/cookies.css` — wygląd baneru w stylu strony (brązowe tło `#321B0B`, jasny tekst).
- Baner (przyciski: **Akceptuję wszystkie / Odrzucam / Dostosuj**) oraz skrypty są
  dodane do każdej podstrony: `/`, `/modele/`, `/produkt/`, `/pralinki/`, `/o-marce/`,
  `/kontakt/`, `/zamowienie/`, `/regulamin/`, `/polityka-prywatnosci/` i `regulamin-konkursu.html`.
- W menu hamburger (na dole listy) jest stały link **„USTAWIENIA COOKIES”**, którym
  użytkownik może w każdej chwili zmienić lub wycofać zgodę. Ten sam link jest też
  w sekcji 6 Polityki prywatności.
- `polityka-prywatnosci/index.html` — sekcja 6 przepisana (wcześniej było tam fałszywe
  „strona nie używa cookies ani Meta Pixela”): opisane cookies niezbędne
  (`cemborka_consent`), marketingowe (`_fbp`, `_fbc` — do 90 dni), podstawa prawna
  zgody, Meta jako odbiorca/współadministrator, możliwy transfer do USA oraz sposób
  cofania zgody. Dodany też cel marketingowy w sekcji 2e i Meta/Google w sekcji 3.

## Co musisz zrobić Ty (2 kroki)

1. **Pobierz ID Pixela** z Menedżera zdarzeń Meta:
   `business.facebook.com` → **Menedżer zdarzeń** → wybierz (lub utwórz) piksel
   → **Ustawienia** → „Identyfikator piksela” (sam numer, np. `123456789012345`).
2. **Wklej numer w jednym miejscu** — w pliku `js/consent.js`:
   ```js
   var META_PIXEL_ID = '123456789012345';
   ```
   Nic więcej w plikach HTML nie trzeba zmieniać — reszta dzieje się automatycznie
   po wdrożeniu. **Nie wklejaj ręcznie snippeta Pixela z Menedżera zdarzeń do `<head>`** —
   taki kod ładowałby się przed zgodą użytkownika i unieważniał cały baner.

## Jak przetestować (przed publikacją i po)

1. Uruchom stronę lokalnie z katalogu głównego (Live Server) i otwórz ją w **trybie
   prywatnym/incognito** (żeby nie było starego cookie zgody).
2. **Przed kliknięciem czegokolwiek:** baner widoczny na dole; w DevTools →
   Application → Cookies **brak** `_fbp` i `_fbc`; w Network (filtr `facebook`)
   brak zapytań do `connect.facebook.net`.
3. Kliknij **„Akceptuję wszystkie”** → baner znika, po odświeżeniu pojawiają się
   `_fbp`/`_fbc`, a w Menedżerze zdarzeń → **Testuj zdarzenia** widać `PageView`.
   Możesz też użyć rozszerzenia **Meta Pixel Helper** w Chrome.
4. Odśwież stronę i przejdź na inną podstronę — baner już się nie pokazuje.
5. Menu → **„USTAWIENIA COOKIES”** → odznacz marketing → „Zapisz mój wybór”:
   strona się przeładowuje, cookies `_fbp`/`_fbc` znikają, a `PageView` przestaje
   trafiać do Mety.
6. Testy w Menedżerze zdarzeń działają tylko na **publicznym** adresie strony
   (lokalny adres `127.0.0.1` zdarzeń nie wyśle).

## Co Pixel na razie mierzy — i co dalej

Obecnie wyłącznie **`PageView`** na każdej podstronie. To jest poprawny start
instalacji. Kolejnym krokiem (po dodaniu ID i potwierdzeniu odbioru zdarzeń) mogą
być zdarzenia sklepu — strona nie ma koszyka, tylko formularz zamówienia, więc
naturalne mapowanie to:

| Moment | Proponowane zdarzenie |
|---|---|
| Wejście na stronę produktu (`/produkt/`) | `ViewContent` |
| Kliknięcie „KUP” / wejście na `/zamowienie/` | `InitiateCheckout` |
| Wysłanie formularza zamówienia | `Lead` (nie `Purchase` — formularz nie jest płatnością) |
| Kliknięcie CTA kolekcji/modeli na stronie głównej | opcjonalnie `ViewContent`/klik niestandardowy |

`window.CemborkaConsent.track('ViewContent', { ... })` jest już przygotowane —
zdarzenie wyśle się tylko po zgodzie marketingowej, więc te integracje można
dokładać później bez ruszania baneru.

## Uwagi prawne i otwarte sprawy

- Teksty w Polityce prywatności to **draft roboczy**, nie porada prawna — przed
  publikacją reklam warto pokazać sekcję 6 prawnikowi/RODO-wsparciu (m.in. punkt
  o współadministracji z Meta i transferze do USA).
- Jeśli istotnie zmienisz Politykę (sekcja 6), zwiększ `CONSENT_VERSION` w `js/consent.js`
  — użytkownicy zostaną wtedy poproszeni o zgodę od nowa.
- **Poza zakresem tej zmiany:** niektóre podstrony wczytują ikony Material Symbols
  z serwerów Google Fonts przed jakąkolwiek zgodą (adres IP trafia do Google).
  Jest to ujawnione w Polityce (sekcje 3 i 6c); docelowe rozwiązanie to pobranie
  ikon lokalnie, tak jak czcionki Degular — do zrobienia osobno, jeśli chcesz
  domknąć temat w 100%.
- Conversions API (wysyłka zdarzeń serwer–serwer) to osobny, późniejszy etap —
  obecna instalacja jest w pełni po stronie przeglądarki.
