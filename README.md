# RotaGo

<h3 align="center">A day-by-day trip plan for any of Turkey's 81 provinces, with the first day free and the rest unlocked by one test payment</h3>

<p align="center">
  <a href="https://github.com/foqunty/rotago/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/foqunty/rotago/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black">
  <img alt="Tailwind 4" src="https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres-3ecf8e?logo=supabase&logoColor=white">
  <img alt="iyzico sandbox" src="https://img.shields.io/badge/payments-iyzico%20sandbox-1e64ff">
  <img alt="OpenStreetMap" src="https://img.shields.io/badge/map-OpenStreetMap-7ebc6f?logo=openstreetmap&logoColor=white">
</p>

<p align="center"><b><a href="https://rotago-six.vercel.app">Live demo</a></b> · <a href="docs/demo/rotago-demo.mp4">53-second video</a> · <a href="docs/TESLIM.md">NEXA week 7 submission (Turkish)</a></p>

You answer ten short questions (where, when, how many days, how many people, budget, interests, food, pace, must-see places) and RotaGo builds a plan: stops in order with times, walking or transit between them, entry fees and a daily cost estimate. Day one is free. The remaining days open after a one-off payment in iyzico's sandbox, so no real money moves. There is no subscription, no account and no email step.

The app is in Turkish (with an English switch) and built for phones first.

<p align="center"><a href="docs/demo/rotago-demo.mp4"><img src="docs/demo/thumb.jpg" alt="Three frames from the demo: the home page with a province picker, a 2-day Mardin plan with day 1 open, and the 80 TL paywall" width="100%"></a></p>

In the video (recorded on the live site at 390 px, no sound) I pick Mardin on the home page, go through the questions for a 2-day history and food trip, open the free first day and scroll to the 80 TL paywall. The test payment is not in the video; I show it live in the demo.

<table>
  <tr>
    <td width="33%" align="center"><img src="docs/readme/ana-sayfa.jpg" alt="Home page: plan a trip, or see what to do today"></td>
    <td width="33%" align="center"><img src="docs/readme/rota.jpg" alt="An Istanbul plan: day 1 open, day 2 locked, stops numbered on the map"></td>
    <td width="33%" align="center"><img src="docs/readme/bugun.jpg" alt="Today mode for Ankara"></td>
  </tr>
  <tr>
    <td align="center"><b>Pick a province</b><br>All 81, no sign-up.</td>
    <td align="center"><b>Day 1 free</b><br>Later days stay on the server until payment.</td>
    <td align="center"><b>Today mode</b><br>What to do in a city right now.</td>
  </tr>
</table>

> **Status (18.12.2026):** no real user has tried the app yet. Every number below (funnel, payments, A/B test) comes from my own tests, from AI agents I had test the app (Codex and agy) and from bots.

## How it works

```mermaid
flowchart LR
    W["Onboarding<br/>10 questions"] -->|POST /api/trips| E["Plan engine<br/>engine.ts (Istanbul)<br/>province-plan.ts (81 provinces)"]
    D[("Place data in src/data<br/>official hours and fees,<br/>OpenStreetMap, Ministry of Culture")] --> E
    E --> S[("Supabase<br/>trips, payments, events")]
    S -->|GET /api/trips/:id| V["view.ts<br/>unpaid: day 1 only"]
    P["iyzico Checkout Form"] -->|callback + signed webhook| X["settle()<br/>retrieve, check amount,<br/>currency, signature"]
    X -->|unlock| S
```

- **The numbers come from data, not a model.** Opening hours and entry fees come from files in `src/data`. In Istanbul each stop has an official source link and the date it was checked. In the other provinces places come from OpenStreetMap and the Ministry of Culture and Tourism, and an hour or fee I could not confirm is shown as "bilinmiyor" (unknown) or "tahmin" (estimate). No language model writes the plan.
- **Ownership.** A guest gets a random 32-byte id in an httpOnly cookie, and the server stores only its HMAC. Someone else's trip returns 404, the same answer as a trip that does not exist. Signing in with Google is optional and only moves your trips to another device.
- **The lock is on the server.** For an unpaid trip the API returns day 1 only, and the print page shows no plan. The calendar file is free but holds only day 1 until payment. Nothing is hidden with CSS.
- **Payment.** The browser sends only a package id; the price is computed on the server from `src/lib/packages.ts`. The callback body is not trusted: the server asks iyzico for the payment with the token and checks status, basket id, amount and currency. The webhook's `X-IYZ-SIGNATURE-V3` is verified, then the payment is retrieved again. The same `paymentId` is never applied twice.

### Differences from iyzico's official sample

Official sample: [`iyzico/iyzipay-node` samples](https://github.com/iyzico/iyzipay-node/blob/master/samples/IyzipaySamples.js).

| Topic | Official sample | RotaGo |
|---|---|---|
| Price | A fixed example value in the request | The package price lives only on the server (`packages.ts`); the browser sends only the package id |
| Buyer details | Realistic-looking ID and address | Fixed sandbox placeholders; the user is never asked for an ID number or address |
| Response signature | `verifySignature` only logs | A signature that does not match rejects the payment (`safeEqual`, constant-time compare) |
| Callback | Not in the sample | The callback body is not trusted; `checkoutForm.retrieve` with the token checks `paymentStatus`, `basketId = conversationId`, amount and currency |
| Webhook | Only an example of updating the URL | The HPP V3 signature is verified, then the payment is retrieved again; the same `paymentId` is not processed twice |

### No email or account step

The plan is tied to a browser cookie, and iyzico's own form asks for the email at payment. I left the step out because of what I saw in competitor funnels: Layla asks for an account on the first request, before showing any plan ([screenshot](docs/funnel/layla/02-ilk-istekte-hesap-duvari.jpg)); Roadtrippers asks for an account before the trial with the marketing box already ticked ([screenshot](docs/funnel/roadtrippers/06-deneme-oncesi-hesap-onceden-isaretli-pazarlama-kutusu.jpg)); Wanderlog lets you skip sign-up ([screenshot](docs/funnel/wanderlog/04-kayit-duvari-atlanabilir.jpg)). The reviews have 44 complaints about an early payment or account wall ([analysis](docs/research/user-review-analysis.md)).

## Run it locally

Requirements: Node 20+ and an iyzico sandbox account. The live site stores data in Supabase; locally the app falls back to a JSON file in `.data/`.

```bash
npm install
cp .env.example .env.local   # fill in the iyzico sandbox keys and APP_SECRET
npm run dev                  # http://localhost:3000
npx vitest run               # unit tests
```

Data scripts: `npm run places:refresh` (OpenStreetMap places) and `npm run venues:refresh` (hotels, food and nightlife from the Ministry list plus OpenStreetMap).

CI runs on every push: type check, lint, the test suite, a production build and `npm audit` ([`ci.yml`](.github/workflows/ci.yml)).

## Trying to break the lock

My own test on an unpaid 10-day trip (16.12.2026, local server, `curl`):

| Attempt | Result |
|---|---|
| Someone else's trip, no cookie, `GET /api/trips/:id` | 404 |
| Unpaid trip through the API | Day 1 only; the budget summary is `null` |
| Unpaid `/trips/:id/print` | No plan, "printing opens with the full plan" |
| Unpaid `/api/trips/:id/calendar` | 200, day 1 only (locked days never enter the file, `calendar.test.ts`) |
| Unsigned webhook / fake `X-IYZ-SIGNATURE-V3` | 401 / 401 |
| Invented token on the callback | Redirect to `/payment/failed`, nothing unlocked |
| `price: 1` in the checkout body | Ignored, price taken from the server package |
| Invented package id | 400 |
| Swapping in a place from a locked day | 400 |

Accepted risk: swapping a stop rebuilds day 1, so someone who has not paid could swap again and again and see a place from a locked day land on day 1. All places are already public on the Explore page and what is sold is the plan split into days, so I left it, with a rate limit of 60 changes per 10 minutes.

The cross-test with my teammate Kaan has not happened yet.

## Paywall experiment

One change between the versions: how the price is shown. In both, the big number is the total that will be charged. Version A shows only the total; version B adds a small "about … TL per locked day" line under it. Each browser is assigned by the first character of its `rg_sid` cookie and keeps its version (`abVariant` in `src/lib/client.ts`).

Result on 18.12.2026 (unique browsers, Supabase events): saw the paywall A 15, B 20; went to payment A 7, B 10; unlocked A 3, B 10. This is all test traffic (mine, Codex, agy and bots), so it says nothing about users yet. The experiment has to be repeated with real people.

## Limitations

- Travel times between stops are straight-line distance × 1.3; there is no routing engine.
- Outside Istanbul most opening hours are unconfirmed, and the plan says so on each stop.
- iyzico only sends signed webhooks after the feature is enabled on the merchant account; until then the callback path does the unlock.
- Hotel prices are not stored (there is no free official source), and alcohol is marked only where it is known.
- My week 5 model is not used. The plan engine is rule-based on purpose, so it cannot invent numbers.
- Not yet tested by real users, see the status note above.

## Research (Turkish)

The market research behind the product is in Turkish:

- Reading notes: [`docs/okuma/`](docs/okuma/)
- Competitors: [`docs/rakip-analizi.md`](docs/rakip-analizi.md) and [`docs/rakip-tablosu.csv`](docs/rakip-tablosu.csv)
- Competitor funnels with screenshots: [`docs/funnel/README.md`](docs/funnel/README.md)
- Market report from 409 user reviews: [`docs/pazar-raporu.md`](docs/pazar-raporu.md)
- Positioning: [`docs/konumlandirma.md`](docs/konumlandirma.md)
- Which answer changes what in the plan: [`docs/soru-etki-tablosu.md`](docs/soru-etki-tablosu.md)
- Engineering reports: [`docs/engineering/`](docs/engineering/)

---

<p align="center">
  <a href="https://www.linkedin.com/in/sedat-%C3%A7oban-508b74386"><img alt="LinkedIn" src="https://img.shields.io/badge/LinkedIn-Sedat%20%C3%87oban-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white"></a>
  <a href="mailto:sedatcoban655@gmail.com"><img alt="Email" src="https://img.shields.io/badge/Email-sedatcoban655%40gmail.com-D14836?style=for-the-badge&logo=gmail&logoColor=white"></a>
  <a href="https://huggingface.co/foqunty"><img alt="Hugging Face" src="https://img.shields.io/badge/Hugging%20Face-foqunty-FF9D00?style=for-the-badge&logo=huggingface&logoColor=white"></a>
</p>
