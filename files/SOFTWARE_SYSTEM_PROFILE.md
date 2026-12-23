# Software System Profile

## Basic Information
- **Software Name:** CAS System (Computerized Accounting System)
- **Version Number:** 1.0.0
- **Release Number/Date:** 1.0.0 / 2026-02-21
- **Database Platform:** SQLite 3 (Django ORM)
- **Type of System:** Web-based Computerized Accounting and Bookkeeping System

## Core System
- Chart of Accounts Management
- Accounting Period Management (real calendar period boundaries)
- General Journal Encoding (double-entry)
- Journal Line Validation (debit/credit control)
- Auto-generated Entry Numbering by Book Type (`GJ`, `CR`, `CD`, `SJ`, `PJ`, `GL`)
- Cash Receipts and Cash Disbursements Processing
- General Ledger Posting and Balances
- Trial Balance Generation
- Financial Statements Generation (Income Statement, Statement of Financial Position)
- Tax Code Registry and Tax Tagging
- Audit Trail Logging
- Backup and Archive Management Commands

## Sub System
- Dashboard and Summary Metrics
- Journal Report (print-ready)
- Ledger Report (print-ready)
- Trial Balance Report (print-ready)
- Financial Statements Report (annual and quarterly views)
- Tax Summary Report (tax code totals and detailed tax-tagged lines)
- AI-assisted Journal Entry from Text
	- Intent detection (receipt/disbursement)
	- Date extraction from narrative
	- Reference extraction from narrative
	- Tax-code detection and optional auto-tax posting lines
- Compliance and Documentation Support
	- BIR readiness checklist
	- Pre-attestation findings report
	- Gap-closure action plan
	- Compliance pack manifest
