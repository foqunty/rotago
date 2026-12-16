# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences of equal weight (confirmed by Sedat, 16.12.2026):

- **Travelers** going to a Turkish province for a few days who plan the trip themselves. Their job: know before they go what they will see each day, in what order, and roughly what it will cost.
- **Locals** in their own city asking "Bugün ne yapsak?" (where to eat, go out, or take friends, a partner or family), with anything from 30 minutes to a weekend. Their job: get a short, doable plan now, without an account and without paying.

Both use the site mostly on a phone, often on the go.

## Product Purpose

RotaGo turns a few answers (city, who you're with, interests, budget, time) into a day-by-day plan for any of Türkiye's 81 provinces, with a map, opening hours, ticket prices and walking distances. Travel plans show day one free and unlock the rest with a one-off payment; the local mode is free. Success means a plan the person actually follows, with no surprise closures or costs.

## Positioning

**One-off payment.** Day one is free; the full plan is a single payment sized by the number of filled days. No subscription, no free trial that turns into a charge, no auto-renewal. This answers the billing and cancellation complaints found in competitor reviews (docs/research/). Future work must not introduce subscriptions, recurring charges or dark-pattern upsells.

Supporting claims, also true today: hours and prices come from official sources where available (muze.gov.tr, İstanbul data) with source link and check date; anything unverified is labelled, never invented. Costs adapt to student, citizen and MüzeKart status.

## Operating Context

- Used on phones, in the street, sometimes offline (a plan opened once, and the Rotalarım list, open offline on the same device).
- Turkish first, English second (TR/EN switch; English starts as a foreign visitor, so foreign € prices apply).
- Plans are shared by link, printed/saved as PDF, added to calendars, and opened in Google Maps for directions; a single day can be sent on WhatsApp with its stops, times and route links.
- Built for the NEXA Fellowship (Week 7–8): judged on a live demo, real users, an analytics funnel and a paywall experiment (T10).

## Capabilities and Constraints

- 10-step onboarding for travel plans; every question changes the plan (docs/soru-etki-tablosu.md).
- Deterministic planning engine (src/lib/engine.ts); no language model generates numbers.
- Places: OpenStreetMap for all 81 provinces; official museum data (src/data/official-sites.json) and verified İstanbul data as enrichment.
- Payments: iyzico, **sandbox only** for now. 14-day refund via the "İade iste" button on the paid plan page; "Bize yaz" form forwards to the team inbox (address never shown on the site).
- No accounts: a random browser cookie identifies plans; "Verimi sil" deletes the user's data. KVKK consent before saving.
- Free-plan quota: 3 plans per browser per 24 h.
- Terminology: "Bugün ne yapsak?" (local mode), "Rotalarım", "İade iste", "Bize yaz", "Resmî saat", "Bilinmiyor", "Tahmin".
- Open decisions: live deployment (Vercel) not done; "Beta il" label undecided; pricing tiers per province undecided (Sedat).
- Thin data in some provinces (Bingöl, Tunceli, Ağrı, Iğdır, Şırnak): unfilled days are hidden, not padded.

## Brand Commitments

- Name: RotaGo. Logo component: src/components/Logo.tsx.
- Voice: friendly, plain Turkish with "sen"; short sentences, no hype or sales language. English mirrors it.
- Data honesty is part of the brand: unknown is written "Bilinmiyor", estimates "Tahmin".

## Evidence on Hand

- Competitor research: docs/rakip-analizi.md, docs/rakip-tablosu.csv, docs/funnel/ (35 screenshots of 5 competitor funnels).
- 409 user reviews: docs/research/review-evidence.csv and analyses in docs/research/.
- Market report draft: docs/pazar-raporu.md. Positioning draft: docs/konumlandirma.md.
- **Absent, do not fabricate:** user interviews (5 planned, none done), real user numbers, testimonials, press, paywall experiment results.

## Product Principles

1. Pay once, never be trapped: no subscriptions or hidden renewals.
2. Never invent a number: show the source, or say "Bilinmiyor".
3. Useful before paying: day one of every plan and the whole local mode are free.
4. Respect the person: no account, minimal data, deletable at any time.
5. Works where you are: phone first, offline for saved plans, every province.

## Accessibility & Inclusion

Bilingual TR/EN. Keyboard and screen-reader support are maintained in existing work (labelled controls, live status text, readable times); no formal standard has been set.
