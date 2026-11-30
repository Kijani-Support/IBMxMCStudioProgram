# Africa Regulatory Dossiers (`africa-regulatory/`)

> Authoritative country-by-country regulatory, compliance, tax, and regional trade dossier library for **Cross-Border Navigator**. Contains **54 African country `.md` files** plus the canonical schema template (`_template.md`).

## How Dossiers Are Consumed

- **Zero Hardcoding at Runtime:** Every regulator name, central bank, data protection authority, sector compliance step, corporate tax rate, VAT rate, language, and regional economic bloc displayed in the application is parsed live from these Markdown files via `src/lib/dossierParser.ts`.
- **Dual Serving + Offline Resilience:**
  - In local development / Express (`server.ts`) and Vercel serverless hosting (`api/dossiers.ts`), `/api/dossiers` reads `africa-regulatory/*.md` directly from disk.
  - A static raw bundle (`src/lib/bundledDossiers.ts`) plus **IndexedDB** (`src/lib/offlineCache.ts`) and a **Workbox Service Worker** (`vite-plugin-pwa`) ensure all 54 dossiers remain accessible offline or during intermittent connectivity.
- **Automated Verify-First Auditing:** `src/lib/launchBrief.ts` cross-checks every file for template bleeds (e.g., VAT or corporate tax rates pasted into §4 sector steps), swapped regulators, regional harmonisation mismatches between §1 and §2, generic unnamed statutory bodies, and explicit `verify` flags.

## Dossier Schema (`_template.md`)

All country dossiers follow a consistent 6-section Markdown layout:

1. **§1. Overview** — Capital, currency & monetary zone, regional blocs (`African Union`, `EAC`, `SADC`, `COMESA`, `ECOWAS`, `WAEMU`, `CEMAC`, `IGAD`, `ECCAS`, `AMU`), official languages, dominant spoken languages.
2. **§2. Central bank and financial regulation** — Central bank authority, payment/lending/FX oversight, data protection registrar, and regional harmonisation notes.
3. **§3. Energy sector** — Statutory energy regulator and licensing/tariff considerations.
4. **§4. Sector compliance steps** — Six startup sectors (`Agritech`, `Fintech`, `Healthtech`, `Edtech`, `Retail & ecommerce`, `Energy & manufacturing`) mapped to first-line compliance requirements.
5. **§5. Tax planning** — Standard corporate income tax (CIT), standard VAT / sales tax, investment promotion agency, incentives, withholding taxes, transfer pricing, and digital-service tax notes.
6. **§6. Expansion notes** — Legal tradition, business language transferability, regional trade notes, and statutory verification caveats.

## Adding or Updating a Dossier

- Copy [`_template.md`](./_template.md) to `<country-slug>.md` (lowercase letters, numbers, and hyphens only, e.g., `tanzania.md`).
- Keep sections numbered `1.` through `6.` so `dossierParser.ts` maps line-level source citations (`{ file, section, line }`) accurately.
- Never rename `_template.md` or `README.md` into country slugs; both are filtered out from the country selector automatically.

---

**Disclaimer:** Planning reference only — verify all statutory names, tax rates, fees, and treaties with national authorities before commercial or legal commitment.
