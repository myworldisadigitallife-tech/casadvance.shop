# BIR Gap-Closure Action Plan

Date: 2026-02-21
Purpose: Close open readiness gaps identified in pre-attestation checks and move CAS implementation toward full compliance support.

## Execution Update (Applied)
- [x] Strict tax-control rule added for AI flow (taxable narratives now require tax-code match).
- [x] Tax tagging backfill run completed with logs:
  - `TAX_BACKFILL_LOG_20260221.csv`
  - `TAX_TAGGING_EXCEPTIONS_20260221.csv`
- [x] Backup evidence generated:
  - `backups/backup_manifest_20260221_185030.json`
  - `backups/cas_db_20260221_185030_db.sqlite3`
  - `backups/cas_data_20260221_185030.json`
- [x] Archive evidence generated:
  - `archives/audit_logs_before_2026-02-21_20260221_105031.jsonl.gz`
- [x] Compliance pack sample created:
  - `compliance_packs/2026-Q1/COMPLIANCE_PACK_MANIFEST.md`
- [x] External sign-off pending note created:
  - `EXTERNAL_SIGNOFF_PENDING.md`

## Current Status Snapshot
- Core bookkeeping integrity: PASS
  - Balanced entries, period/date consistency, unique entry numbers, no invalid lines.
- Open items:
  1. Partial tax tagging on historical records.
  2. Tax code utilization gap (1701, 1601EQ currently unused).
  3. Archive retention evidence gap (`archives/` empty).
  4. Formal external sign-off not yet completed.

---

## Priority Plan (High → Medium)

## 1) Complete Historical Tax Tagging (High)
Objective: Ensure all taxable lines carry correct `tax_code` for accurate BIR tax reporting.

Actions:
- Define tax tagging policy matrix:
  - 2551Q: Non-VAT percentage-taxable income transactions.
  - 1601EQ: Withholding tax transactions (where applicable).
  - 1701: Income tax mapping policy (if used for internal monitoring).
- Run controlled backfill script by date range and account type.
- Produce exception list for lines needing manual review.

Deliverables:
- `TAX_TAGGING_POLICY.md`
- `TAX_BACKFILL_LOG_YYYYMMDD.csv`
- `TAX_TAGGING_EXCEPTIONS_YYYYMMDD.csv`

Acceptance criteria:
- 100% of taxable historical lines tagged OR documented exception with justification.
- Tax Summary totals reconcile with tagged source lines.

Target: 2–3 working days

---

## 2) Enforce Forward Tax Controls in Entry Workflow (High)
Objective: Prevent future untagged taxable transactions.

Actions:
- Require tax-code decision for AI-created income/expense where tax applies.
- Add warning/block if narrative indicates taxable event but no tax code resolved.
- Add explicit mapping for phrases that imply withholding (1601EQ) and income tax (1701) where policy requires.

Deliverables:
- Updated AI parser rules in `accounting/views.py`
- Test cases for taxable/non-taxable narratives

Acceptance criteria:
- New taxable entries default-tag correctly.
- No new untagged taxable lines in daily operations.

Target: 1–2 working days

---

## 3) Archive and Retention Evidence (High)
Objective: Ensure archival evidence exists and is review-ready.

Actions:
- Implement scheduled archival run (daily/weekly/month-end).
- Store generated artifacts under `archives/` with manifest.
- Document retention period and restoration procedure.

Deliverables:
- `archives/archive_manifest_YYYYMMDD_HHMMSS.json`
- `DISASTER_RECOVERY_AND_RETENTION.md`
- Restore test evidence

Acceptance criteria:
- At least one successful archive run and one restore test documented.
- Archive folder non-empty with traceable manifests.

Target: 1–2 working days

---

## 4) Compliance Pack Standardization (Medium)
Objective: Produce repeatable submission-ready package per period.

Actions:
- Package outputs per month/quarter:
  - Journal, Ledger, Trial Balance, Financial Statements, Tax Summary
  - Backup manifest and DB snapshot
  - Exception report and sign-off sheet
- Define naming convention and folder structure.

Deliverables:
- `COMPLIANCE_PACK_RUNBOOK.md`
- `compliance_packs/YYYY-MM/` structure

Acceptance criteria:
- One completed sample compliance pack for the current quarter.

Target: 1 working day

---

## 5) Governance and Sign-off (Medium)
Objective: Finalize legal/accounting assurance process.

Actions:
- Prepare management representation letter draft.
- Conduct accountant/auditor walkthrough using checklist.
- Capture findings and close residual exceptions.

Deliverables:
- Signed checklist
- Signed representation letter
- External reviewer notes

Acceptance criteria:
- All critical findings closed or accepted with documented rationale.

Target: Depends on reviewer schedule

---

## Immediate 3 Next Steps (Do Now)
1. Approve and document tax-code policy mapping (2551Q / 1601EQ / 1701).
2. Execute tax backfill for historical taxable lines and generate exception report.
3. Run first archive cycle and save manifest + restore test evidence.

---

## Evidence Matrix (for reviewer)
- Data integrity checks: `PRE_ATTESTATION_REPORT_2026-02-21.md`
- Readiness checklist: `BIR_READINESS_CHECKLIST.md`
- Gap closure plan: `BIR_GAP_CLOSURE_ACTION_PLAN.md`
- Backups: `backups/`
- Archives: `archives/` (to be populated)

---

## Note
This plan supports readiness and control maturity. Formal legal/compliance attestation must still be made by authorized management and/or a qualified accountant/auditor.
