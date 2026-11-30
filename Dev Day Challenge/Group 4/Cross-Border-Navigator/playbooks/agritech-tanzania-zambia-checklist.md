# Cross-Border Agritech — Tanzania → Zambia — Launch Checklist & Guidelines

> Prepared for Group 4 (`Agritech · Tanzania → Zambia · EAC to SADC, cross-border produce`). Pulls country parameters directly from **[Country dossier: Tanzania](../africa-regulatory/tanzania.md)** and **[Country dossier: Zambia](../africa-regulatory/zambia.md)**. Treat every figure as a planning baseline — verify exact statutory agency names and current fees before acting.

## 1. Working Frame (Tanzania → Zambia Cross-Border Produce)

An Agritech startup already operating in Tanzania (EAC & SADC) expanding into Zambia (SADC & COMESA) must coordinate **cross-border produce trade**, **phytosanitary clearance**, **agricultural land/lease diligence**, **Zambia Development Agency (ZDA)** registration, and **Bank of Zambia** FX/repatriation compliance across a shared **SADC** corridor (while exiting **EAC** customs rules at the Tunduma–Nakonde border).

**Reference pipeline**: grower/lot intake → phytosanitary inspection & SADC origin certificate → cross-border customs manifest → local warehouse/lease ledger → VAT (16%) & CIT (30%) reporting → audit log.

---

## 2. Country & sector fundamentals — Zambia (Target) vs. Tanzania (Home)

| Item | Tanzania (Home · `tanzania.md`) | Zambia (Target · `zambia.md`) | Verify with |
|---|---|---|---|
| Central bank | Bank of Tanzania (TZS) | Bank of Zambia (ZMW) | Bank of Zambia |
| Data protection | PDPC (verify operational status) | ZICTA (registrar under data protection law; verify) | ZICTA |
| Agritech compliance | Ministry of Agriculture & plant-health authority (generic) | Ministry of Agriculture & plant-health authority (generic) | Verify exact statutory agency |
| Blocs | African Union; EAC; SADC | African Union; SADC; COMESA | SADC SPS & Certificate of Origin |
| Corporate income tax | 30% | 30% (35% mining) | National revenue authority |
| VAT / sales tax | 18% | 16% (−2 pp) | National revenue authority |
| Official / business language | Swahili, English | English | English contracts transfer; Swahili filings do not |
| Investment promotion | Tanzania Investment Centre (TIC) | Zambia Development Agency (ZDA) | ZDA |

---

## 3. Data model (Agritech produce, phytosanitary & customs ledger)

```
ProduceLot
  - lot_id (PK)
  - supplier_farm_id (FK → GrowerProfile)
  - commodity_hs_code: VARCHAR
  - harvest_date: DATE
  - origin_country: [TZ, ZM]
  - destination_country: [TZ, ZM]
  - phytosanitary_cert_no: VARCHAR
  - sadc_origin_status: [pending, verified, cleared]

GrowerProfile
  - grower_id (PK)
  - national_or_company_id: VARCHAR
  - land_tenure_ref: VARCHAR
  - consent_recorded: BOOLEAN
  - primary_language: [Swahili, English, Bemba, Nyanja, Tonga]

BorderShipment
  - shipment_id (PK)
  - lot_id (FK → ProduceLot)
  - border_post: VARCHAR
  - customs_declaration_no: VARCHAR
  - vat_rate_applied: DECIMAL        ← 18% TZ / 16% ZM
  - clearance_status: [draft, submitted, cleared, held]

ComplianceArtifact
  - artifact_id (PK)
  - authority: VARCHAR               ← Verify exact national agency
  - period_or_shipment: VARCHAR
  - generated_at: TIMESTAMP
  - sha256_digest: VARCHAR
  - file_path: VARCHAR
```

---

## 4. Data flow & architecture

```
[Farm / Cooperative Intake]
    → Validate grower ID + land-lease / tenure record
    → Phytosanitary & plant-health inspection trigger
    → SADC Certificate of Origin + customs manifest
    → [BorderShipment & Tax Ledger] (apply 16% ZM VAT / 30% CIT)
    → Signed ComplianceArtifact PDF/JSON + audit log
```

---

## 5. Technology build reference (recommendations)

| Layer | Recommended (open, low-friction) | Notes |
|---|---|---|
| Dossier & Compliance Ingestion | Markdown parser + schema validator | Reads `africa-regulatory/*.md` directly |
| Traceability / Ledger | Postgres + immutable audit table | Tracks lot origin, SPS permits & VAT |
| Data Protection & Consent | Encrypted PII store + role-gated exports | Aligns with ZICTA / PDPC readiness |
| Document Artifacts | Markdown / One-Page PDF generator + SHA-256 | Links every figure to source dossier line & stamps content digest |
| Offline & Scheduling | IndexedDB + Service Worker + RFC 5545 `.ics` | Caches dossiers/briefs offline and exports filing deadlines |
| CI / Security Scanning | `npm audit`, secret scanning, `node:test` (`tsx --test`) | Verifies all 54 dossiers, auditors, exports & security bounds |

---

## 6. Regulatory & licensing checklist

- [ ] Confirm exact **Zambian Ministry of Agriculture & plant-health (phytosanitary)** statutory authority names and current permit fee schedules (`zambia.md §4` uses generic placeholders).
- [ ] Register entity / investment structure with **Zambia Development Agency (ZDA)** (`zambia.md §5`) and confirm local subsidiary vs. branch rules.
- [ ] Confirm **ZICTA** data protection registration thresholds before onboarding Zambian smallholder/commercial farmer PII (`zambia.md §2`).
- [ ] Align cross-border FX settlement and ZMW repatriation procedures with **Bank of Zambia** rules (`zambia.md §2`).
- [ ] Verify **land use and lease diligence** documentation for any Zambian aggregation hubs, cold storage, or outgrower contracts (`zambia.md §4`).
- [ ] Prepare **SADC Trade Protocol / SPS** certificates of origin for Tunduma–Nakonde border produce movement (do NOT rely on EAC permits, as Zambia is not in EAC — `zambia.md §1`).

## 7. Product, data & integration checklist

- [ ] Model produce lots, grower KYC/land-tenure records, customs manifests, and tax invoices (`§3`).
- [ ] Localize grower-facing SMS/field materials from Swahili into **English** (official) and **Bemba / Nyanja / Tonga** where operating (`zambia.md §1`).
- [ ] Reuse **English** B2B/supply contracts from Tanzania (`tanzania.md §1`, `zambia.md §1`); flag and re-draft any Swahili-only contracts or labels.
- [ ] Maintain automated customs/SPS export logs for every cross-border consignment.

## 8. Security & data-protection checklist

- [x] Keep API keys and secrets out of version control (`.env` excluded via `.gitignore`; AI routed server-side with rate limiting).
- [x] Validate all uploaded `.md` dossiers against path traversal and per-file size/count caps, and stamp exported briefs with **SHA-256** digests.
- [ ] Encrypt farmer PII, national IDs, and land-lease documents at rest and in transit before collecting live grower data.
- [ ] Maintain an access audit log on who exports grower/shipment records (`ZICTA` / `PDPC` accountability).

## 9. Tax & finance checklist

- [ ] Budget for **30% standard corporate income tax** in Zambia (matching Tanzania's 30%; note 35% mining rate does not apply unless extractive — `zambia.md §5`).
- [ ] Configure invoicing for **16% standard VAT** in Zambia (`zambia.md §5`), down 2 percentage points from Tanzania's **18% VAT** (`tanzania.md §5`).
- [ ] Verify **withholding tax rates** (dossier cites generic 5–15% range; verify bilateral treaty between Tanzania and Zambia).
- [ ] Confirm whether agricultural inputs/produce qualify for zero-rating or **ZDA** incentives.

## 10. Expansion notes (when scaling)

- **Shared bloc**: Both Tanzania and Zambia sit in **SADC** (`tanzania.md §1`, `zambia.md §1`) — leverage SADC customs and SPS protocols.
- **Bloc split**: Ignore `zambia.md §2` boilerplate mentioning `WAEMU/ECOWAS/EAC harmonisation` — Zambia is in **SADC & COMESA**, not WAEMU, ECOWAS, or EAC.
- **Next corridors**: Adding Zambia opens **COMESA** access if local rules of origin are satisfied.

---

**Status:** planning reference, verify before acting. Nothing here is legal, tax, or financial advice — verify with named national authorities before commitment.
