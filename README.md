# FinShield AI — Multi-Tenant B2B Tax, Accounting & QR Reconciliation SaaS

[![Live Sandbox](https://img.shields.io/badge/LIVE_DEMO-Interactive_FinShield_Sandbox-10b981?style=for-the-badge)](https://victoriosito.github.io/b2b-fintech-tax-automation/)
[![Next.js](https://img.shields.io/badge/Next.js-15.1-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Gemini](https://img.shields.io/badge/Gemini_2.5_Flash-Multimodal_OCR-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![PostgreSQL](https://img.shields.io/badge/Supabase_RLS-Multi--Tenant-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)

A **B2B FinTech & Finance Operations SaaS** engineered to automate invoice ingestion, tax-compliance auditing, bank/QR payment reconciliation, and double-entry bookkeeping across multi-entity SMB portfolios — combining **deterministic XML parsing ($0 cost)** with **Gemini 2.5 Flash multimodal vision** and strict **code-level accounting invariants (`Debit = Credit`)**.

> **Portfolio Note:** Runs out of the box in **Local Demo Mode** using 100% synthetic corporate entities, invoices, and bank statements.

![FinShield AI Dashboard Preview](./docs/images/finshield-dashboard-preview.svg)

---

## Executive Value Proposition (B2B Sales & Finance Ops)

| Manual Bottleneck for CFOs & Controllers | FinShield AI Solution |
| --- | --- |
| High cost of running OCR on every digital invoice | **Tier-1 Deterministic XML Parser (`$0` / invoice)** before falling back to Vision AI |
| LLM hallucinations corrupting financial ledgers | **Zero AI in arithmetic:** deterministic engine computes VAT (13%), IT (3%), Fuel 70% tax bases & enforces `Debit = Credit` |
| Time-consuming QR transfer reconciliation | Automatic bank CSV matching + **per-tenant QR payer alias memory** with 1-click approval |
| Tax audit exposure from mismatched buyer Tax IDs | Preventive fraud/error gate blocks non-deductible invoices before period close |
| Multi-entity spreadsheet sprawl | **Multi-tenant PostgreSQL schema with Row-Level Security (RLS)** and dual-FX view (`BOB Official` vs `USD Parallel`) |

---

## Implemented Modules

1. **Treasury & Tax Shield:** Real-time liquidity KPIs, live VAT/IT tax provision, preventive tax-ID alerts, cost-center execution, and document audit inspector drawer.
2. **XML & Multimodal Vision Inbox:** Drag-and-drop `.xml`, `.pdf`, `.jpg`, `.png` ingestion via `POST /api/extract` (`fast-xml-parser` + `@google/genai` Structured Outputs with local demo fallback).
3. **Bank CSV & QR Simple Reconciliation:** Normalized statement import (`papaparse`), automated exact & fuzzy alias matching (`POST /api/conciliar`), and 1-click bank-fee posting.
4. **General Ledger & Chart of Accounts:** Deterministic Trial Balance (`Debit = Credit`), Journal viewer, manual entry modal, and **23-column official RCV Excel export (`POST /api/export-rcv`)**.
5. **WhatsApp Webhook Ready:** `GET / POST /api/webhooks/whatsapp` verification & intake endpoint.

---

## Quickstart

```bash
npm install
cp .env.example .env.local   # Optional: runs fully in Demo Mode without keys
npm run build
npm run dev                  # http://localhost:3000
```

---

## Author

**Victor Arellano** · B2B & Consultative Tech Sales · Commercial BI & Systems Engineering  
[LinkedIn](https://www.linkedin.com/in/victor-arellano-guzman/) · [victorfer2000@gmail.com](mailto:victorfer2000@gmail.com)
