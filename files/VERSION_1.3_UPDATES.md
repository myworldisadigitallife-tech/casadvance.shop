# CAS System — Version 1.3 Updates

**Release Date:** April 12, 2026
**Base Version:** 1.2.0

---

## Summary of Changes

Version 1.3 adds a full REST API layer, AI-assisted journal entry creation, receipt/invoice generation APIs with PDF/XML outputs, expanded BIR tax code support, new report endpoints, and improved system tooling — all on top of the existing web interface.

---

## 1. REST API Layer

A complete authenticated REST API is now available at `/api/`.

### Authentication
- `POST /api/auth/token/` — issue an API token using username and password
- `POST /api/auth/token/revoke/` — revoke the current user's token
- Supported auth modes: session auth, basic auth, and token auth
- Token usage for API clients: `Authorization: Token <your_token>`

### Core Resource Endpoints
| Endpoint | Methods | Description |
|---|---|---|
| `/api/profile/` | GET, PATCH | View and update business profile |
| `/api/dashboard/` | GET | Summary counters and recent entries |
| `/api/accounts/` | Full CRUD | Chart of accounts management |
| `/api/periods/` | Full CRUD | Accounting periods management |
| `/api/tax-codes/` | Full CRUD | Tax codes management |
| `/api/journal-entries/` | List, Create, Retrieve, Void | Journal entry management |
| `/api/audit-logs/` | List, Retrieve | View audit trail logs |
| `/api/receipt-invoices/` | Create | Create a saved receipt/invoice journal entry + payload |
| `/api/receipt-invoices/generate/` | Generate | Preview receipt/invoice payload without saving |

### Journal Entry Voiding via API
- `POST /api/journal-entries/{id}/void/` — void a posted entry with an optional reason
- Prevents double-voiding and preserves the original entry intact

### Pagination & Filtering
- All list endpoints are paginated (default page size: 25)
- Filter support: `start_date`, `end_date`, `search`, `reference_no`, `book_type`, `period_id`, `account_id`, `account_type`, `tax_code`, `is_voided`
- Boolean params accept `true/false`, `yes/no`, or `1/0`

### Receipt/Invoice Generation APIs
- `POST /api/receipt-invoices/` — creates a journal entry and returns a receipt/invoice payload
- `POST /api/receipt-invoices/generate/` — generates receipt/invoice output without saving an entry
- VAT invoice enforcement includes seller VAT registration and buyer details validation (`buyer_registered_name`, `buyer_tin`)
- Receipt/invoice metadata is persisted via `ReceiptInvoiceMetadata` for document regeneration and traceability

---

## 2. AI-Assisted Journal Entry Creation (API)

- `POST /api/ai/journal-entries/` — create a journal entry from plain-language text
- Example input: `"Received cash for consulting services worth 1000 pesos"`
- Automatically detects: book type, accounts, amounts, dates, reference numbers, and tax codes
- The original narrative is preserved as the entry description
- Audit actor is correctly tracked when called through the API

---

## 3. New Report API Endpoints

All report endpoints are paginated and filterable.

| Endpoint | Description |
|---|---|
| `GET /api/reports/journal/` | Full journal report with filters |
| `GET /api/reports/sales-journal/` | Sales Journal (SJ) entries only |
| `GET /api/reports/purchases-journal/` | Purchases Journal (PJ) entries only |
| `GET /api/reports/inventory-book/` | Asset-account line-level report |
| `GET /api/reports/audit-trail/` | Paginated audit trail report |
| `GET /api/reports/receipt-invoices/` | List of entries as receipt/invoice output |
| `GET /api/reports/receipt-invoices/{id}/` | Full receipt/invoice detail with VAT breakdown |
| `GET /api/reports/receipt-invoices/{id}/download/` | Download generated receipt/invoice as PDF |
| `GET /api/reports/receipt-invoices/{id}/xml/` | Retrieve structured XML payload |
| `GET /api/reports/tax-summary/` | Tax-tagged lines with totals per tax code |
| `GET /api/reports/ledger/` | Ledger summary by account |
| `GET /api/reports/trial-balance/` | Trial balance with debit/credit totals |
| `GET /api/reports/financial-statements/` | Income, expense, equity, and quarterly breakdowns |
| `GET /api/reports/system-generated/` | System-generated report metadata |

### Receipt/Invoice Detail Response
Includes seller info from the business profile, VAT breakdown (vatable, exempt, zero-rated), item rows, document metadata, and structured format links (`json`, `xml`).

### Financial Statements API Enhancements
- Financial statements API now returns ready-to-use PDF link fields: `download_url`, `pdf_url`, `financial_statement_pdf_url`, and `links.pdf`
- `report_year` filtering support added for quarter grouping while preserving date/void filters

---

## 4. BIR Tax Code Seeding

New users now receive a default set of Philippine BIR tax codes automatically on signup.

| Code | Description | Rate |
|---|---|---|
| `VAT12` | VAT 12% | 12% |
| `VATEX` | VAT Exempt | 0% |
| `VATZR` | VAT Zero-Rated | 0% |
| `EWT1` | Expanded Withholding Tax 1% | 1% |
| `EWT2` | Expanded Withholding Tax 2% | 2% |
| `EWT5` | Expanded Withholding Tax 5% | 5% |
| `EWT10` | Expanded Withholding Tax 10% | 10% |
| `2551Q` | Percentage Tax (BIR Form 2551Q) | 3% |
| `1601EQ` | Expanded Withholding Tax (BIR Form 1601EQ) | 2% |
| `1701` | Income Tax (BIR Form 1701) | 0% |

Existing users are also backfilled with BIR form-specific codes (`2551Q`, `1601EQ`, `1701`) via a data migration.

---

## 5. Business Profile Updates

The `AccountingProfile` model now stores complete BIR-required seller information:

- `business_name`
- `trade_name`
- `registered_name`
- `vat_status` — `NON-VAT REG TIN` or `VAT REG TIN`
- `tin_branch`
- `registered_address`

This information is used automatically in receipt/invoice document output.

---

## 6. Audit Trail Improvements

- **Audit actor fix for API requests** — DRF token auth resolves the user at the view layer (not middleware), which previously caused `performed_by = None` in audit logs. The API views now explicitly call `set_current_user(request.user)` before save operations and `clear_current_user()` in a `finally` block to ensure correct attribution.
- Audit logs are now queryable via API with date and search filters.
- The `AuditUserMiddleware` handles session-based requests automatically.

---

## 7. Management Commands

### `backup_cas`
Creates a full timestamped backup:
- SQLite database snapshot (`.sqlite3`)
- Full JSON data export (`.json`)
- Backup manifest with metadata (`.json`)

```
python manage.py backup_cas
python manage.py backup_cas --output-dir /path/to/backups
```

### `archive_audit_logs`
Archives old audit log entries to a compressed JSONL file (`.jsonl.gz`):

```
python manage.py archive_audit_logs --days 365
python manage.py archive_audit_logs --days 90 --delete
```

- `--days` — cutoff age in days (default: 365)
- `--output-dir` — where to write the archive (default: `archives/`)
- `--delete` — delete archived rows from the database after writing

---

## 8. API CORS Support for Browser Clients

- Added `ApiCorsMiddleware` for `/api/` routes to support browser-based frontend consumers
- Handles preflight `OPTIONS` requests with `204 No Content`
- Supports allowlist and regex origin matching via settings
- Exposes `Content-Disposition` so browser clients can access file download headers

---

## 9. API Test Coverage

23 automated API tests now cover:

- Dashboard endpoint returns summary data
- API root lists all available endpoints
- Profile GET and PATCH
- Accounts scoped to authenticated user
- New user receives default BIR tax codes
- Periods endpoint listing
- Journal entry create and void
- Financial statements JSON response and filter behavior
- Financial statements PDF route support and date-filter behavior
- Token issue and revoke
- Journal report pagination and filtering
- AI journal endpoint preserves narrative as description
- Receipt/invoice create endpoint
- Receipt/invoice preview (generate) endpoint
- Receipt/invoice buyer TIN validation for VAT invoices
- Receipt/invoice detail includes download and structured format links
- Receipt/invoice PDF download endpoint output
- Receipt/invoice XML structured output endpoint
- Receipt/invoice download endpoint CORS and preflight handling

---

## 10. Data Integrity Enforcements

- Journal entries are **immutable after posting** — only voiding is allowed
- Voids are **irreversible** — a voided entry cannot be un-voided
- Entry numbers are **system-generated** and cannot be manually changed
- Cash Receipts (`CR`) and Sales Journal (`SJ`) entries use `posting_date` as the `transaction_date`
- Each journal line must have either a debit or credit, never both or neither
- Total debits must equal total credits before an entry is accepted
- Accounts and tax codes used in API calls must belong to the authenticated user

---

## 11. Suggested BIR Update Email (v1.3)

Use this template when formally informing BIR about the latest CAS update and attached documentation.

**Subject:** CAS System v1.3 Update Notice and Supporting Documents

**To:** [RDO official email]

**Email Body:**

Dear Sir/Madam,

Good day.

This is to formally inform your office that our Computerized Accounting System (CAS System) has been updated to **Version 1.3** effective **April 12, 2026**.

The update includes the following major changes:

1. Introduction of authenticated REST API endpoints for profile, journals, accounts, periods, tax codes, dashboard, and audit logs.
2. AI-assisted journal entry creation via API while preserving source narrative and audit attribution.
3. Expanded report APIs including journal, ledger, trial balance, financial statements, tax summary, and receipt/invoice reporting.
4. Receipt/Invoice generation improvements, including PDF download and structured XML output.
5. Expanded BIR tax code support and data backfill for existing users.
6. Strengthened audit trail controls, data integrity rules, and backup/archive tooling.

Please find attached the updated system documentation and related compliance references for your review.

Should you require any clarification or additional documents, we will be glad to provide them.

Thank you.

Respectfully,

[Authorized Representative Name]
[Position/Title]
[Company/Taxpayer Registered Name]
[TIN]
[Contact Number]
[Email Address]

**Recommended Attachments:**

- Version update summary (`VERSION_1.3_UPDATES.md`)
- System profile and technical requirements
- API endpoint reference and report guides
- Backup and audit trail control documentation
- Any signed cover letter or attestation required by your RDO

---

## Unchanged in v1.3

- Web-based dashboard and journal entry UI
- PDF and CSV/TSV export of books and financial statements
- AI journal creation from the Journal Entries page (web)
- Django admin registrations
- SQLite database (default; PostgreSQL/MySQL compatible)
