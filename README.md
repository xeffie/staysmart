<div align="center">

<h1>staysmart.</h1>

<p>
Ett maskininlärningsbaserat beslutsstöd som identifierar
avbokningsrisker, analyserar bokningsmönster och omvandlar
historisk data till användbara insikter.
</p>

<p>
  <img src="https://img.shields.io/badge/Python-Backend-203F34?style=flat-square&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/scikit--learn-ML-7B9B83?style=flat-square&logo=scikitlearn&logoColor=white" />
  <img src="https://img.shields.io/badge/Jupyter-Analysis-D6B17B?style=flat-square&logo=jupyter&logoColor=white" />
  <img src="https://img.shields.io/badge/Flask-API-203F34?style=flat-square&logo=flask&logoColor=white" />
  <img src="https://img.shields.io/badge/JavaScript-Frontend-7B9B83?style=flat-square&logo=javascript&logoColor=white" />
  <img src="https://img.shields.io/badge/JWT-Auth-203F34?style=flat-square&logo=jsonwebtokens&logoColor=white" />
</p>

<p>
  <strong>119 210 bokningar · 3 klassificeringsmodeller · 4 bokningssegment</strong>
</p>

<p>
  <sub><i>Individuellt projekt — Python & Machine Learning · MU25</i></sub>
</p>

<p>
  <a href="#01--om-projektet">Om projektet</a> ·
  <a href="#04--modellträning-och-utvärdering">Modellresultat</a> ·
  <a href="#08--kom-igång">Kom igång</a> ·
  <a href="#09--rest-api">API</a> ·
  <a href="#10--bilder">Bilder</a>
</p>

</div>

---
<img width="2300" height="1207" alt="image" src="https://github.com/user-attachments/assets/9d6a5752-08d4-4b50-a662-ad5da3e02c36" />

---

## 01 · Om projektet

StaySmart är ett maskininlärningsbaserat beslutsstöd för hotellpersonal. Applikationen identifierar bokningar med förhöjd avbokningsrisk och presenterar historiska bokningsmönster för att underlätta uppföljning och planering.

**Frågeställning:** Kan vi förutsäga om en hotellbokning kommer att avbokas utifrån information som är tillgänglig vid bokningstillfället?

Projektet omfattar hela arbetsflödet, från explorativ dataanalys och modellträning till ett Flask-baserat REST API och ett interaktivt webbgränssnitt.

| Funktion | Beskrivning |
|---|---|
| Overview | Modellstatistik och historiska bokningssegment. |
| Risk Assessment | Individuell riskbedömning med dynamiska formulärfält. |
| Batch Analysis | CSV-uppladdning och prediktion av upp till 1 000 bokningar, sorterade efter risk. |
| Model Insights | Modelljämförelse, testresultat, hyperparametrar och metodval. |
| Authentication | JWT-skyddade prediktionsendpoints. |

<!-- Lägg gärna till en skärmbild här när du har sparat den i repot:
![StaySmart dashboard](docs/images/dashboard.png)
-->

## 02 · Dataset och EDA

Dataset: *Hotel Booking Demand*, historiska bokningar vid två portugisiska hotell med ankomster under 2015–2017 (Antonio, Almeida & Nunes). En rad motsvarar en bokning.

| Ursprungliga bokningar | Efter rensning | Träning | Test |
|---:|---:|---:|---:|
| 119 390 | 119 210 | 95 368 | 23 842 |

- **Target:** `is_canceled` (0 = ej avbokad, 1 = avbokad).
- **Problemtyp:** supervised learning, binär klassificering.
- 180 bokningar utan gäster exkluderades. Identiska rader behölls eftersom unikt boknings-ID saknas.
- Längre framförhållning var förknippad med högre historisk avbokningsandel: 9,6 % vid 0–7 dagar mot 67,7 % vid över 365 dagar.
- `Non Refund` hade en ovanligt hög avbokningsandel på cirka 99,36 %, vilket motiverade vidare analys.

## 03 · Feature selection och preprocessing

Slutmodellen använder **16 features** (9 numeriska och 7 kategoriska). Ursprungligen fanns 31 features utöver target men 14 exkluderades initialt och `country` togs bort senare.

<details>
<summary><b>Exkluderade features och motiveringar (15)</b></summary>

| Feature | Motivering |
|---|---|
| `reservation_status` | Slutstatus kan avslöja target direkt. |
| `reservation_status_date` | Information kopplad till senare status. |
| `booking_changes` | Ändringar kan ske efter bokningstillfället. |
| `assigned_room_type` | Rum kan tilldelas senare; bokad rumstyp behålls. |
| `days_in_waiting_list` | Väntetid kan vara okänd vid prediktion. |
| `total_of_special_requests` | Önskemål kan tillkomma senare. |
| `deposit_type` | Extremt samband och osäker generaliserbarhet (försiktighetsval, inte bevisat läckage) |
| `adr` | Osäker tillgänglighet för slutligt genomsnittligt rumspris vid bokning. |
| `arrival_date_year` | Begränsad historisk period och risk för tidsbundna mönster. |
| `arrival_date_week_number` | Överlappande tidsinformation men månad behålls. |
| `arrival_date_day_of_month` | Förenkling av tidsinformationen. |
| `agent` | ID-liknande kategori, svår att generalisera. |
| `company` | ID-liknande kategori och saknade värden. |
| `required_car_parking_spaces` | Begränsad variation i datasetet. |
| `country` | Minska modellens direkta beroende av registrerat ursprungsland. |

</details>

<details>
<summary><b>Features som används i slutmodellen (16)</b></summary>

| Numeriska | Kategoriska |
|---|---|
| `lead_time` | `hotel` |
| `stays_in_weekend_nights` | `arrival_date_month` |
| `stays_in_week_nights` | `meal` |
| `adults` | `market_segment` |
| `children` | `distribution_channel` |
| `babies` | `reserved_room_type` |
| `is_repeated_guest` | `customer_type` |
| `previous_cancellations` | |
| `previous_bookings_not_canceled` | |

</details>

### Preprocessing pipeline

| Numeriska features | Kategoriska features |
|---|---|
| SimpleImputer (median) | SimpleImputer (Unknown) |
| StandardScaler | OneHotEncoder |

En `ColumnTransformer` behandlar variablerna separat. Preprocessing och klassificeraren ligger i samma pipeline för att säkerställa konsekvent databehandling vid träning, cross-validation och prediktion. API:t tar därför emot råa features utan manuell encoding eller skalning.

## 04 · Modellträning och utvärdering

Stratifierad 80/20-split och 5-fold stratifierad cross-validation på träningsdata. `DummyClassifier` används som baseline. F1-score används vid modelljämförelsen eftersom accuracy ensam kan vara missvisande vid klassobalans.

| Modell | Initial CV F1-score |
|---|---:|
| Logistic Regression | 66,67 % |
| Decision Tree | 74,25 % |
| **Random Forest** | **76,75 %** |

Random Forest valdes efter jämförelsen. Hyperparametrar justerades för att minska overfitting. `country` exkluderades efter fördjupad analys, trots lägre F1-score. Det minskar direkt beroende av variabeln men garanterar inte bättre generalisering eller rättvisa.

### Slutmodell

```python
RandomForestClassifier(n_estimators=100, min_samples_leaf=2, random_state=42)
```

<div align="center">

| Accuracy | Precision | Recall | F1-score |
|:---:|:---:|:---:|:---:|
| **78,21 %** | **67,57 %** | **79,28 %** | **72,96 %** |

*Slutlig utvärdering på separat testdata, utan country, vid beslutströskel 0,35.*

</div>

### Decision threshold – 35 %

En lägre beslutströskel gör att fler potentiella avbokningar kan upptäckas, på bekostnad av fler falska positiva. För ett hotell kan det vara rimligare att följa upp en bokning i onödan än att missa en potentiell avbokning och möjligheten att agera i förväg.

StaySmart är ett beslutsstöd, en flagga innebär alltså inte att avbokningen kommer att avbokas.

## 05 · Clustering och PCA

En separat K-Means-analys på träningsdatan identifierar bokningssegment utifrån framförhållning, vistelselängd, antal vuxna, antal barn/bebisar och återkommande gäster. Datan medianimputeras och skalas. Elbow Method motiverar valet av fyra kluster.

| Segment | Bokningar | Genomsnittlig lead time | Historisk avbokningsandel |
|---|---:|---:|---:|
| Standard Guests | 57 083 | 49,13 dagar | 31,49 % |
| Returning Guests | 3 019 | 31,42 dagar | 14,74 % |
| Early Planners | 27 956 | 228,07 dagar | 51,36 % |
| Family Guests | 7 310 | 88,27 dagar | 35,35 % |

PCA används för att visualisera klustren i två dimensioner (cirka 48,09 % förklarad varians). Klusterandelarna beskriver historiska grupper, inte individuella prediktioner. PCA och K-Means ingår inte i klassificeringspipelinen.

## 06 · Arkitektur

<img width="1227" height="696" alt="image" src="https://github.com/user-attachments/assets/c342836d-fe55-44d9-8e28-9334d49c5767" />


Modellen laddas en gång vid serverstart. Prediktioner görs med `predict_proba()` och beslutströskeln appliceras därefter. Kategorier till dropdown-menyer hämtas från modellens tränade OneHotEncoder via `/model/info`.

## 07 · Projektstruktur

Översikt över centrala filer och mappar (notebooknamn och datamappar kan anpassas till repots faktiska struktur):

## 07 · Projektstruktur

```text
StaySmart/
├── data/
│   ├── raw/                          # Ursprunglig bokningsdata
│   ├── processed/                    # Bearbetad data
│   └── demo/
│       └── staysmart_mock_bookings.csv
│
├── notebooks/
│   ├── 01_eda.ipynb                  # Exploratory Data Analysis
│   ├── 02_preprocessing.ipynb        # Feature selection & preprocessing
│   ├── 03_classification.ipynb       # Modellträning & utvärdering
│   ├── 04_clustering.ipynb           # K-Means & PCA
│   └── 05_presentation.ipynb         # Sammanfattning & presentation
│
├── staysmart_app/
│   ├── app.py                       # Flask routes & JWT
│   ├── predict.py                   # Modellintegration & prediktioner
│   ├── validation.py                # Inputvalidering
│   ├── cancellation_model.joblib    # Tränad pipeline & beslutströskel
│   │
│   ├── templates/
│   │   ├── index.html               # Landing page
│   │   ├── login.html               # Autentisering
│   │   └── dashboard.html           # Användargränssnitt
│   │
│   └── static/
│       ├── css/
│       │   └── style.css
│       └── js/
│           ├── login.js
│           └── dashboard.js
│
├── docs/
│   └── architecture.svg
│
├── requirements.txt
├── pixi.toml
├── pixi.lock
├── .gitignore
└── README.md
```

## 08 · Kom igång

### Alternativ A – Pixi (rekommenderat)

Kör från projektets rotmapp med Pixi installerat:

```powershell
pixi install
```

Konfigurera miljövariabler i PowerShell:

```powershell
$env:JWT_SECRET_KEY = (pixi run python -c "import secrets; print(secrets.token_hex(32))")
$env:API_USERNAME = "admin"
$env:API_PASSWORD = "staysmart-demo"
pixi run python staysmart_app/app.py
```

### Alternativ B – Python och requirements.txt

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
$env:JWT_SECRET_KEY = (python -c "import secrets; print(secrets.token_hex(32))")
$env:API_USERNAME = "admin"
$env:API_PASSWORD = "staysmart-demo"
python staysmart_app/app.py
```

`requirements.txt` ska innehålla den låsta scikit-learn-version som användes när modellfilen skapades. Modellfilen måste finnas i `staysmart_app/` innan servern startas.

Öppna **http://127.0.0.1:5000** och logga in med de lokalt konfigurerade demouppgifterna. Miljövariablerna behöver sättas på nytt när terminalsessionen stängts.
För att öppna notebooks med Pixi:

```powershell
pixi run jupyter lab
```

Webbgränssnittet använder externa resurser för typsnitt, Lucide-ikoner och Papa Parse; internetanslutning behövs för att ladda dessa om de inte redan finns cachade.

## 09 · REST API

Base URL: `http://127.0.0.1:5000`

| Method | Endpoint | Beskrivning | JWT |
|---|---|---|---|
| GET | `/health` | API-status | Nej |
| POST | `/login` | Returnerar access token | Nej |
| GET | `/model/info` | Modellinformation, testmått och kategorier | Nej |
| POST | `/predict` | Enskild prediktion | Ja |
| POST | `/predict/batch` | Batchprediktion (1–1 000 bokningar) | Ja |

### Exempelanrop – PowerShell med curl

Använd `curl.exe` i PowerShell. Följande hämtar JWT från samma miljövariabler som servern använder och skickar därefter en fullständig exempelbokning:

```powershell
$login = @{ username = $env:API_USERNAME; password = $env:API_PASSWORD } | ConvertTo-Json -Compress
$token = ($login | curl.exe -s -X POST http://127.0.0.1:5000/login -H 'Content-Type: application/json' --data-binary '@-' | ConvertFrom-Json).access_token

$booking = @{
    hotel = 'City Hotel'
    lead_time = 320
    arrival_date_month = 'July'
    stays_in_weekend_nights = 2
    stays_in_week_nights = 5
    adults = 2
    children = 0
    babies = 0
    meal = 'BB'
    market_segment = 'Online TA'
    distribution_channel = 'TA/TO'
    is_repeated_guest = 0
    previous_cancellations = 0
    previous_bookings_not_canceled = 0
    reserved_room_type = 'A'
    customer_type = 'Transient'
}
$booking | ConvertTo-Json -Compress | curl.exe -X POST http://127.0.0.1:5000/predict -H 'Content-Type: application/json' -H "Authorization: Bearer $token" --data-binary '@-'
```

Exempel på svar (från tidigare modelltest):

```json
{
  "cancellation_probability": 0.7245,
  "decision_threshold": 0.35,
  "prediction": 1,
  "cancellation_risk_detected": true
}
```

Batchendpointen tar emot en JSON-lista med samma bokningsobjekt. Svaret innehåller `total_bookings`, `flagged_bookings` och `predictions`, där varje prediktion har ett `booking_index`.

Felaktig input ger HTTP 400 med begripliga valideringsfel. Saknad eller ogiltig JWT avvisas av autentiseringen. API:t har testats manuellt med Insomnia och webbgränssnittet.

---

## 10 · Bilder

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Landing page</strong><br>
      <img src="https://github.com/user-attachments/assets/9d6a5752-08d4-4b50-a662-ad5da3e02c36" width="100%">
    </td>
    <td width="50%" align="center">
      <strong>Login</strong><br>
      <img src="https://github.com/user-attachments/assets/51593ba5-d735-4ae6-b5ee-34255d52ebd8" width="100%">
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Overview</strong><br>
      <img src="https://github.com/user-attachments/assets/c3c2703a-aec1-461f-84a5-d8e584884618" width="100%">
    </td>
    <td width="50%" align="center">
      <strong>Risk Assessment</strong><br>
      <img src="https://github.com/user-attachments/assets/ebddd2e5-f2ee-48f4-87f3-4c9d25ac159f" width="100%">
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Batch Analysis</strong><br>
      <img src="https://github.com/user-attachments/assets/e18fc214-c208-468d-a101-933a339b8fff" width="100%">
    </td>
    <td width="50%" align="center">
      <strong>Batch Analysis</strong><br>
      <img src="https://github.com/user-attachments/assets/69792e64-9709-4ad9-ae5e-a249413e9082" width="100%">
    </td>
  </tr>
</table>





<div align="center">

**StaySmart · Hotel Booking Intelligence**

Utvecklat av **Josefin Vingeskog**  
Mjukvaruutvecklare med inriktning mobilitetstjänster · Folkuniversitetet · MU25


</div>
