# Standard Functional and Technical Requirements

## 1) Purpose
This document defines the standard Functional Requirements (FR) and Technical Requirements (TR) for the CAS System (Computerized Accounting System) used for bookkeeping, reporting, and BIR-oriented compliance workflows.

## 2) Scope
The requirements cover:
- Chart of accounts and journal processing
- Books of Accounts reporting and print/export
- Financial and tax reporting
- Audit trail and retention controls
- Security, reliability, and operational controls

---

## 3) Functional Requirements (FR)

### A. Master Data Management
- **FR-01** The system shall maintain a Chart of Accounts with code, name, account type, notes, and active/inactive status.
- **FR-02** The system shall support account type classifications: Asset, Liability, Equity, Income, and Expense.
- **FR-03** The system shall maintain accounting periods (year/month) with automatic month start/end boundaries.
- **FR-04** The system shall allow locking of accounting periods to prevent unauthorized posting after close.

### B. Journal Entry Processing
- **FR-05** The system shall create journal entries with book type, period, transaction date, reference number, description, and lines.
- **FR-06** The system shall enforce balanced entries (total debit equals total credit).
- **FR-07** The system shall enforce one-sided journal lines (a line must have debit-only or credit-only value).
- **FR-08** The system shall auto-generate entry numbers using book initials and date sequence.
- **FR-09** The system shall validate that transaction date falls within the selected accounting period.
- **FR-10** The system shall reject posting to locked accounting periods.

### C. AI-Assisted Encoding
- **FR-11** The system shall allow users to submit free-text transactions for conversion to journal entries.
- **FR-12** The system shall parse transaction amount, date, reference, and account intent from narrative input.
- **FR-13** The system shall provide deterministic fallback parsing when external AI response is unavailable.
- **FR-14** The system shall block unbalanced or structurally invalid AI-generated entries.

### D. Books and Financial Reports
- **FR-15** The system shall generate Journal Report for posted entries.
- **FR-16** The system shall generate Ledger Report per account with debit, credit, and balance.
- **FR-17** The system shall generate Trial Balance with debit/credit balances and totals.
- **FR-18** The system shall generate Financial Statements (Income Statement and Statement of Financial Position).
- **FR-19** The system shall support quarterly financial summaries for the report year.
- **FR-20** The system shall provide print-friendly report layouts.
- **FR-21** The system shall generate a combined Book of Accounts PDF file, grouped by book type.

### E. Tax and Compliance Reporting
- **FR-22** The system shall maintain tax code definitions with rate and withholding flags.
- **FR-23** The system shall allow journal lines to be tagged with tax codes.
- **FR-24** The system shall generate Tax Summary report with taxable base and computed tax totals.
- **FR-25** The system shall provide estimated tax computations for configured forms (e.g., 2551Q, 1701Q, 1701/1701A).

### F. Receipt/Invoice Documenting
- **FR-26** The system shall list entries eligible for receipt/invoice printing.
- **FR-27** The system shall generate printable receipt/invoice documents with seller details, document/serial identifiers, line items, totals, and compliance notes.

### G. Audit Trail and Retention
- **FR-28** The system shall automatically log create/update/delete events for covered accounting records.
- **FR-29** The system shall provide a printable Audit Trail report with date filters.
- **FR-30** The system shall support archival/backup operations for audit and retention evidence.

---

## 4) Technical Requirements (TR)

### A. Platform and Architecture
- **TR-01** The application shall use a server-side web architecture based on Django.
- **TR-02** The system shall use SQLite as default persistence, with ORM-managed schema.
- **TR-03** The application shall separate concerns using models, views, templates, and URL routing.

### B. Data Integrity and Validation
- **TR-04** Model-level validation shall enforce accounting period bounds and locked-period controls.
- **TR-05** Model-level validation shall enforce journal line debit/credit exclusivity.
- **TR-06** Entry numbering logic shall guarantee uniqueness and collision-safe sequence generation.
- **TR-07** Decimal arithmetic shall be used for monetary fields and computations.

### C. Security and Access Control
- **TR-08** Sensitive values (API keys, secrets) shall be environment-driven and not hard-coded in production.
- **TR-09** State-changing operations shall be CSRF-protected and use authenticated user context where available.
- **TR-10** User identity used in transaction creation and audit logging shall be traceable.

### D. Reporting and Export
- **TR-11** Reports shall be renderable in browser for print output.
- **TR-12** Combined Book of Accounts export shall be generated in PDF format.
- **TR-13** PDF generation dependency shall be declared and versioned in project requirements.

### E. Reliability and Operations
- **TR-14** Journal creation workflows shall use database transactions for atomic writes.
- **TR-15** Backup and audit-log archival commands shall be executable via management commands.
- **TR-16** System-level checks (`manage.py check`) shall pass before release/deployment.

### F. Maintainability and Quality
- **TR-17** Source code shall follow consistent style and naming conventions across modules.
- **TR-18** Changes to compliance-critical logic shall be documented in markdown artifacts.
- **TR-19** URLs, templates, and report outputs shall remain traceable and testable after updates.

---

## 5) Non-Functional Requirements (NFR)
- **NFR-01 (Accuracy):** Monetary calculations and balances must be exact to 2 decimal places and reconciled.
- **NFR-02 (Auditability):** All material data changes must be attributable and reviewable via logs/reports.
- **NFR-03 (Availability):** Core posting and report generation must be available during normal business operations.
- **NFR-04 (Usability):** Reports and print/export actions should be accessible from navigation without technical steps.
- **NFR-05 (Retention):** Backups and archived logs must be retained according to organizational/BIR policy.
- **NFR-06 (Performance):** Standard reports should render within practical interactive time for ordinary SME workloads.

---

## 6) Acceptance Criteria (High-Level)
- The system produces balanced journal entries only.
- Period locking blocks new postings in locked periods.
- Journal, Ledger, Trial Balance, Financial Statements, Tax Summary, Receipt/Invoice, and Audit Trail are printable.
- Combined Book of Accounts PDF is downloadable and reflects selected date coverage.
- Backup and audit archive commands execute successfully and generate artifacts.

---

## 7) Assumptions and Constraints
- This is an internal requirements baseline and does not replace formal legal or external auditor attestation.
- Final BIR acceptance remains subject to current BIR circulars, inspections, and documentary requirements.

Prepared by: