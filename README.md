# Currency Converter with API Integration

Final project, Ala-Too International University.
**Student:** Malikov Azimbek · **Group:** CSC25

## Project Description

A small web app that converts one currency into another using live exchange rates from a public API. It opens with USD → KGS (1 US Dollar to Kyrgyzstani Som) and supports all currencies in the lists, including full conversion between KGS, RUB and USD in every direction.

## Main Features

- Live rates loaded with `fetch()` when the page opens, no hardcoded values
- Amount input with validation (empty, zero, negative and non-numeric input are handled)
- From / To selectors showing code and name, 24 currencies
- Swap button with animation; the amount is kept and the result is recalculated
- Copy result button: copies the result with currency codes, e.g. `100 USD = 8,746.4728 KGS`
- Current rate in both directions and the time of the provider's last update
- Recent conversions: the last 5 entries saved in `localStorage`, with a Clear history button
- Loading indicator, clear API error messages, "Try again" button and toast notifications
- Responsive layout (desktop, tablet, phone)

## Technologies Used

HTML5, CSS3, vanilla JavaScript (ES6), Fetch API, localStorage. No frameworks and no backend.

## API Information

- Provider: [ExchangeRate-API](https://www.exchangerate-api.com) (free open endpoint, no key needed)
- Endpoint: `GET https://open.er-api.com/v6/latest/USD`
- Returns the rates of all currencies relative to 1 USD. Example of the response structure (values are illustrative):

```json
{
  "result": "success",
  "base_code": "USD",
  "time_last_update_utc": "Tue, 01 Dec 2026 00:02:31 +0000",
  "rates": { "KGS": 87.46, "RUB": 82.36, "EUR": 0.92 }
}
```

The endpoint was checked to return rates for KGS, RUB and USD.

## Project Structure

```
currency-converter/
├── index.html          page structure
├── css/style.css       styles (dark theme from the Figma design)
├── js/api.js           API layer: fetch, cache, conversion math
├── js/script.js        interface: validation, swap, history, toasts
├── assets/             university logo, screenshots
├── presentation/       presentation, English and Russian (PPTX and PDF)
├── README.md
└── .gitignore
```

## Installation Instructions

No installation is needed, there are no dependencies. Clone or download the repository:

```bash
git clone https://github.com/AZMSGIT/currency-converter.git
cd currency-converter
```

## How to Run Locally

Open the folder in VS Code and start **Live Server**, or run a tiny local server:

```bash
python -m http.server 8000
```

Then open http://localhost:8000. (Opening `index.html` by double-click can block requests in some browsers, so a local server is recommended.)

## Currency Conversion Formula

The API gives every rate relative to USD, so the conversion goes through USD:

```
targetAmount = amount / rates[from] * rates[to]
```

Example with illustrative rates (KGS = 87.46, RUB = 82.36): 100 KGS → 100 / 87.46 × 82.36 ≈ 94.17 RUB. If a rate is missing or invalid, the function returns `null` and no result is shown.

## How the API Integration Works

1. On load, `getRates()` in `api.js` checks for fresh cached rates; if none, it calls the endpoint with `fetch()`.
2. It verifies `response.ok` and `result === "success"`, then parses the JSON.
3. Rates are cached for 1 hour so typing in the amount field does not send new requests.
4. On a network error the saved copy is used if it exists; otherwise an error message with a **Try again** button appears.
5. `script.js` only calls `getRates()` and `convert()`; interface code and API code are separate.

## localStorage Explanation

| Key | Content |
|---|---|
| `cc_history` | the last 5 successful conversions (currencies, amount, result, rate) |
| `cc_rates_cache` | the latest rates and the time they were saved |

A conversion is added to history after the user stops typing for about 1.2 seconds, and identical consecutive entries are skipped. Data stays after page reload until the history is cleared.

## Screenshots

| Desktop | Mobile |
|---|---|
| ![Desktop](assets/screenshots/desktop.png) | ![Mobile](assets/screenshots/mobile.png) |

## Deployment Information

The site is static, so it can be hosted for free on GitHub Pages (Settings → Pages → Deploy from branch → `main` / root).

- Live website: https://azmsgit.github.io/currency-converter/
- Repository: https://github.com/AZMSGIT/currency-converter
- Design reference: [Figma](https://www.figma.com/community/file/1669081534246073378/currencyy-converter)

## Author Information

Malikov Azimbek, group CSC25, Ala-Too International University.
