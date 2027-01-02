# Meta Pixel, Google Analytics i pliki cookies — jak to działa i co masz zrobić

## Krótka odpowiedź: tylko strona główna?

**Nie. Baner zgód, Meta Pixel i Google Analytics muszą być na wszystkich podstronach**,
a nie tylko na stronie głównej:

1. Reklamy z Facebooka/Instagrama zwykle prowadzą wprost na podstronę produktu
   (`/produkt/?slug=...`), kolekcję (`/pralinki/`) albo listę modeli (`/modele/`) —
   gdyby narzędzia były tylko na stronie głównej, nie zmierzyłyby tych wejść.
2. Zgoda zapisuje się w cookie `cemborka_consent` na całej domenie, więc baner
   pokaże się tylko raz (przy pierwszej wizycie, na dowolnej podstronie) i nie
   będzie się pokazywać przy kolejnych wejściach.
3. Prawnie oba narzędzia nie mogą się załadować przed zgodą (`connect.facebook.net`
   z `_fbp`/`_fbc`, `googletagmanager.com` z `_ga`). Każde ładuje się dopiero po
   zgodzie w swojej kategorii: marketingowej (Pixel) albo analitycznej (GA4).

## Pixel czy Google Analytics? Warto mieć oba

Robią co innego i się uzupełniają:

| | Meta Pixel | Google Analytics 4 (GA4) |
|---|---|---|
| Do czego służy | reklamy na FB/IG: pomiar kampanii, grupy odbiorców, remarketing | statystyki całej strony: ruch, źródła (reklama, Google, wejścia bezpośrednie), zachowania, popularne produkty, porzucenia formularza |
| Koszt | darmowy | **standardowe GA4 jest darmowe**; płatna (od ok. 50 tys. USD/rok) jest dopiero wersja 360 dla dużych firm — sklep jej nie potrzebuje |
| Cookies | `_fbp`, `_fbc` (do 90 dni) | `_ga`, `_ga_<id>` (do 2 lat) |

Nie dokładamy na razie: Google Tag Manager (zbędna warstwa przy dwóch tagach —
prostszy jest bezpośredni `gtag.js`), Microsoft Clarity (darmowy, ale nagrywa sesje
użytkowników — duży obszar prywatności, ewentualnie później), Meta Conversions API
oraz TikTok Pixel (osobny etap, dopiero gdy pojawią się kampanie tam / potrzeba
dokładnego pomiaru zamówień; obie wymagają aktualizacji Polityki).

## Co jest już zrobione

- `js/consent.js` — jedyne miejsce z konfiguracją narzędzi:
  - `META_PIXEL_ID` i `GA_MEASUREMENT_ID` (na razie oba puste),
  - zapis/odczyt zgody w cookie `cemborka_consent` (12 miesięcy, wersja zgody v2),
  - ładowanie każdego narzędzia wyłącznie po zgodzie w jego kategorii
    (`PageView` Pixela i `page_view` GA4 na każdej podstronie),
  - wycofanie zgody: odcięcie narzędzia, usunięcie jego cookies i przeładowanie strony,
  - API na przyszłe zdarzenia: `window.CemborkaConsent.track(...)` (Meta) oraz
    `window.CemborkaConsent.trackAnalytics(...)` (GA4).
- `css/cookies.css` — wygląd baneru w stylu strony (brązowe tło `#321B0B`, jasny tekst).
- Baner (przyciski: **Akceptuję wszystkie / Odrzucam / Dostosuj** z kategoriami
  *Niezbędne / Analityczne — GA4 / Marketingowe — Meta Pixel*) jest dodany do każdej
  podstrony: `/`, `/modele/`, `/produkt/`, `/pralinki/`, `/o-marce/`, `/kontakt/`,
  `/zamowienie/`, `/regulamin/`, `/polityka-prywatnosci/` i `regulamin-konkursu.html`.
- W menu hamburger (na dole listy) jest stały link **„USTAWIENIA COOKIES”**, którym
  użytkownik może w każdej chwili zmienić lub wycofać zgodę. Ten sam link jest też
  w sekcji 6 Polityki prywatności.
- `polityka-prywatnosci/index.html` — sekcja 6 opisuje cookies niezbędne
  (`cemborka_consent`), analityczne (`_ga`, `_ga_<id>` — do 2 lat) i marketingowe
  (`_fbp`, `_fbc` — do 90 dni), podstawę prawną zgody, odbiorców (Meta, Google),
  możliwe transfery do USA oraz sposób cofania zgody.

## Co musisz zrobić Ty (3 kroki)

1. **Pobierz ID Pixela** z Menedżera zdarzeń Meta:
   `business.facebook.com` → **Menedżer zdarzeń** → wybierz (lub utwórz) piksel
   → **Ustawienia** → „Identyfikator piksela” (sam numer, np. `123456789012345`).
2. **Załóż darmowe GA4**: `analytics.google.com` → utwórz konto i właściwość,
   dodaj **strumień danych WWW** dla `https://www.cemborka.com`. Skopiuj
   **Identyfikator pomiaru** w formacie `G-XXXXXXXXXX`. (Nie włączaj „Google Signals”,
   jeśli nie planujesz łączyć GA z reklamami Google — dodaje cookies reklamowe.)
3. **Wklej oba numery w jednym miejscu** — w pliku `js/consent.js`:
   ```js
   var META_PIXEL_ID = '123456789012345';
   var GA_MEASUREMENT_ID = 'G-XXXXXXXXXX';
   ```
   Nic więcej w plikach HTML nie trzeba zmieniać. **Nie wklejaj ręcznie snippetów
   z Menedżera zdarzeń ani z GA do `<head>`** — taki kod ładowałby się przed zgodą
   użytkownika i unieważniał cały baner.

## Jak przetestować (przed publikacją i po)

1. Uruchom stronę lokalnie z katalogu głównego (Live Server) i otwórz ją w **trybie
   prywatnym/incognito** (żeby nie było starego cookie zgody).
2. **Przed kliknięciem czegokolwiek:** baner widoczny na dole; w DevTools →
   Application → Cookies **brak** `_fbp`, `_fbc` i `_ga`; w Network brak zapytań do
   `connect.facebook.net` i `googletagmanager.com`.
3. Kliknij **„Akceptuję wszystkie”** → baner znika; po odświeżeniu pojawiają się
   cookies obu narzędzi. `PageView` sprawdzisz w Menedżerze zdarzeń → **Testuj
   zdarzenia** (lub rozszerzeniem Meta Pixel Helper), a GA4 w GA → **Raporty →
   Czas rzeczywisty** albo **DebugView**.
4. Odśwież stronę i przejdź na inną podstronę — baner już się nie pokazuje.
5. Menu → **„USTAWIENIA COOKIES”** → odznacz analityczne/marketingowe →
   „Zapisz mój wybór”: strona się przeładowuje, cookies znikają, a zdarzenia
   przestają trafiać do Google/Mety.
6. Testy w Menedżerze zdarzeń i GA DebugView działają tylko na **publicznym**
   adresie strony (lokalny adres `127.0.0.1` zdarzeń nie wyśle).

## Co narzędzia na razie mierzą — i co dalej

Obecnie wyłącznie odsłony: `PageView` (Pixel) i `page_view` (GA4) na każdej
podstronie. To poprawny start instalacji. Kolejnym krokiem (po dodaniu ID
i potwierdzeniu odbioru zdarzeń) mogą być zdarzenia sklepu — strona nie ma koszyka,
tylko formularz zamówienia, więc naturalne mapowanie to:

| Moment | Meta Pixel | GA4 |
|---|---|---|
| Wejście na stronę produktu (`/produkt/`) | `ViewContent` | `view_item` |
| Kliknięcie „KUP” / wejście na `/zamowienie/` | `InitiateCheckout` | `begin_checkout` |
| Wysłanie formularza zamówienia | `Lead` (nie `Purchase` — formularz nie jest płatnością) | `generate_lead` |

`window.CemborkaConsent.track(...)` i `trackAnalytics(...)` są już przygotowane —
zdarzenia wyślą się tylko po odpowiedniej zgodzie, więc można je dokładać później
bez ruszania baneru.

## Uwagi prawne i otwarte sprawy

- Teksty w Polityce prywatności to **draft roboczy**, nie porada prawna — przed
  publikacją reklam warto pokazać sekcję 6 prawnikowi/RODO-wsparciu (m.in. punkt
  o współadministracji z Meta i transferach do USA — dotyczy też Google).
- Jeśli istotnie zmienisz Politykę (sekcja 6), zwiększ `CONSENT_VERSION` w `js/consent.js`
  — użytkownicy zostaną wtedy poproszeni o zgodę od nowa.
- **Poza zakresem tej zmiany:** niektóre podstrony wczytują ikony Material Symbols
  z serwerów Google Fonts przed jakąkolwiek zgodą (adres IP trafia do Google).
  Jest to ujawnione w Polityce (sekcje 3 i 6d); docelowe rozwiązanie to pobranie
  ikon lokalnie, tak jak czcionki Degular — do zrobienia osobno, jeśli chcesz
  domknąć temat w 100%.
- Conversions API (wysyłka zdarzeń serwer-serwer) to osobny, późniejszy etap —
  obecna instalacja jest w pełni po stronie przeglądarki.
