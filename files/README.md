# CAS System (Django)

Computerized Accounting System for books of accounts and BIR-oriented bookkeeping.

## System Declaration for BIR Compliance

- **System Name:** CAS System
- **Version:** 1.0.0
- **Developer / Provider:** In-house developed
- **Data Integrity & Backup Commitment:** The company commits to maintaining complete, accurate, and tamper-evident accounting data, with regular backups and recovery procedures.
- **Availability for BIR Audit:** All books, ledgers, journals, source references, and generated reports will be made available during BIR audit, investigation, or verification.

## System Description (Detailed)

### A. General Information

- **System Name:** CAS System
- **Version:** 1.0.0
- **Developer / Provider:** In-house developed
- **Platform:** Web-based
- **Programming Language:** Python (Django Framework)
- **Database Used:** CAS models, authentication, admin, and API-token data are
  stored in the dedicated SQLite database `cas_application.sqlite3`. Django
  sessions and unrelated host-project data use the separate `host.sqlite3`.

### Modules / Functions

1. Journal Entry Management
   - General Journal entries with double-entry validation.
   - Auto-generated entry numbers by book type initials (`GJ`, `CR`, `CD`, etc.).
   - Reference number capture from standard entry or AI narrative parsing.
   - Date-period consistency checks and period lock enforcement.

2. Book Classifications
   - General Journal, (`GJ`)
   - General Ledger, (`GL`)
   - Cash Receipts Book, (`CR`)
   - Cash Disbursements Book, (`CD`)
   - Purchases Journal, (`PJ`)

3. Reports Module
   - Journal Report,
   - Ledger Report,
   - Trial Balance Report,
   - Financial Statements Report (annual and quarterly views),
   - Tax Summary Report (tax-code totals and detailed tagged lines),

4. AI-Assisted Transaction Encoding
   - Natural-language transaction input from Journal Entries page.
   - Intent-aware routing (receipt vs disbursement, etc.).
   - Date extraction from phrases (e.g., `yesterday`, `last 2 days ago`, `Feb 19 2026`).
   - Reference extraction from phrases (e.g., `ref 0001`).
   - Optional auto-tax tagging and auto-tax posting lines for qualifying taxable narratives.

5. Tax Management
   - Tax code registry (`TaxCode`) with rate and withholding flag.
   - Tax tagging at journal line level.
   - Estimated computation support for `2551Q`, `1701Q`, and `1701/1701A` in tax reports.

6. Compliance, Audit, and Data Protection
   - Audit logging via middleware/signals.
   - Backup command for DB + JSON + manifest (`backup_cas`).
   - Audit log archival command (`archive_audit_logs`).
   - Compliance artifacts and checklist documents in workspace root.

## Process Flow

1. **Source documents received**
   -  invoices, official receipts, purchase invoices, disbursement vouchers, and other accounting source documents are received and validated.
2. **Data entry into system**
   - Authorized users encode transactions in the appropriate book (General Journal, Cash Receipts, Cash Disbursements, Purchases).
3. **Automatic posting to ledger**
   - Encoded journal lines are posted to account balances in the General Ledger following double-entry rules.
4. **Monthly closing**
   - Transactions are reviewed, adjusted entries are posted, and the accounting period may be locked after month-end validation.
5. **Report generation**
   - Trial Balance, ledgers, journals, and financial statement reports are generated from recorded transactions.
6. **Annual printing for BIR**
   - Books and reports for the taxable year are printed/exported and retained for BIR submission and audit requirements.

## System Flow Diagram

```mermaid
flowchart LR
    A[Source Documents] --> B[Data Entry]
    B --> C[(Database)]
    C --> D[Reports]
    D --> E[Printed Books for BIR]
```

## Components Inventory

### Backend (Django app: `cas_application/`)
- One registered Django app contains accounting, compliance, EIS, and user-profile modules.
- `models.py` and `migrations/` — consolidated models and initial migration.
- `urls.py` and `api_urls.py` — API-only routes, service health, compliance, signup, and EIS callback.
- `db_router.py` — routes CAS models and their auth/admin tables to the separate CAS database.
- `cas_application/accounting/` — accounting API, reports, audit, and signal logic.
- `cas_application/eis/`, `cas_application/compliance/`, and
  `cas_application/userprofiles/` — supporting functionality.

### Standalone Frontend (`frontend/`)
- Plain HTML, CSS, and JavaScript with no framework or build step.
- Uses the Django API through token authentication; deploy this folder to a
  separate static host and set its backend URL in `frontend/config.js`.
- Deployment and local-development instructions are in
  [frontend/README.md](frontend/README.md).

### Management Commands
- `cas_application/management/commands/backup_cas.py` — backup CAS database/JSON + manifest
- `cas_application/management/commands/archive_audit_logs.py` — compress/archive old audit logs

### Templates
- `cas_application/templates/` — retained for integrations that opt into the
  legacy Django-rendered views; the current project URL configuration does not
  serve these as the end-user interface.

### Static Assets
- `cas_application/static/cas_application/css/cas.css` — shared interface stylesheet.
- Django's app static-file finder discovers this asset; there is no separate root
  `static/` directory.
- `frontend/assets/cas.css` — standalone copy bundled with the separately hosted
  frontend.

### Project Configuration
- `cas_system/settings.py` — installed apps, DB config, OpenAI settings, middleware
- `cas_system/urls.py` — project-level routing
- `manage.py` — Django management entry point

### Utility Script
- `scripts/export_readme_pdf.py` — markdown-to-PDF exporter (ReportLab)

### Data / Evidence Folders
- `backups/` — backup snapshots and manifests
- `archives/` — archived audit log files
- `compliance_packs/` — compliance pack manifests/evidence grouping

## Quick Start

This project now runs the integrated `cas_application` API. CAS records and
authentication tables use `cas_application.sqlite3`; the host's default
database (`host.sqlite3`) is separate. This configuration uses
`AUTH_USER_MODEL = "cas_application.User"` and requires a fresh database.
Do not restore the deleted legacy `db.sqlite3` into this configuration.
See [cas_application/INSTALLATION.md](cas_application/INSTALLATION.md) before
installing it into another Django project. A printable guide is available at
[cas_application/INSTALLATION.pdf](cas_application/INSTALLATION.pdf).

1. Activate the project's virtual environment:
   ```bash
   source .venv/bin/activate
   ```
2. Install CAS dependencies:
   ```bash
   pip install -r cas_application/requirements.txt
   ```
3. Migrate the host default database, then CAS's dedicated database:
   ```bash
   python manage.py migrate --database=default
   python manage.py migrate --database=cas_application
   ```
4. Create a CAS admin user:
   ```bash
   python manage.py createsuperuser --database=cas_application
   ```
5. Run server:
   ```bash
   python manage.py runserver
   ```
6. Configure `frontend/config.js` with `API_BASE_URL: "http://127.0.0.1:8000"`,
   then serve the static frontend separately:
   ```bash
   python -m http.server 5500 --directory frontend
   ```
   Open `http://127.0.0.1:5500`. The development CORS allowlist includes this
   origin.

## URLs

- Frontend: `http://127.0.0.1:5500/`
- Backend health: `http://127.0.0.1:8000/health/`
- API: `http://127.0.0.1:8000/api/`
- Django Admin: `http://127.0.0.1:8000/admin/`

## API

Authenticated API endpoints are available under `http://127.0.0.1:8000/api/`.
The backend no longer serves the accounting UI. The UI is static and can be
deployed independently from Django.

Full endpoint reference: [API_ENDPOINTS.md](API_ENDPOINTS.md)

The frontend uses DRF token authentication. Sign up with
`POST /api/auth/signup/`, or request a token from `POST /api/auth/token/` with
`username` and `password`. Revoke it with `POST /api/auth/token/revoke/` and
the `Authorization: Token <key>` header. Tokens do not expire automatically;
the frontend stores them in tab-scoped `sessionStorage` and revokes them on
Sign out.

- `GET /api/profile/` and `PATCH /api/profile/`
- Token auth and signup: `POST /api/auth/token/`, `POST /api/auth/token/revoke/`, `POST /api/auth/signup/`
- CRUD: `/api/accounts/`, `/api/periods/`, `/api/tax-codes/`
- Journal entries: list/create/retrieve, voiding, and protected receipt-image upload/download
- Audit logs: `GET /api/audit-logs/`
- Dashboard summary: `GET /api/dashboard/`
- Compliance CRUD: `/api/compliance/`
- Reports: journal, sales, purchases, inventory, audit, receipt/invoice, tax summary, ledger, trial balance, financial statements, system-generated, and BIR reports under `/api/reports/`
- AI-assisted journal creation: `POST /api/ai/journal-entries/` with `transaction_text`

Set the backend environment variable `CAS_FRONTEND_ORIGINS` to a comma-separated
allowlist of deployed frontend origins. Production must use HTTPS,
`DJANGO_DEBUG=False`, a unique `DJANGO_SECRET_KEY`, and a correct
`DJANGO_ALLOWED_HOSTS` value. See [frontend/README.md](frontend/README.md).
The SQLite file locations can be set with `CAS_DATABASE_NAME` and
`HOST_DATABASE_NAME`; keep the CAS database on persistent storage and include
it in backups.

## Backup & Archival

### Backup Procedure

Generate timestamped backups of both the SQLite database file and JSON-exported records:

```bash
python manage.py backup_cas
```

Optional custom output location:

```bash
python manage.py backup_cas --output-dir backups/monthly
```

Output includes:

- Database snapshot copy
- JSON data export
- Backup manifest file

### Archival Procedure (Audit Logs)

Archive old audit logs (default: older than 365 days) to compressed JSONL:

```bash
python manage.py archive_audit_logs
```

Archive logs older than 180 days:

```bash
python manage.py archive_audit_logs --days 180
```

Archive and delete rows from database after successful archive write:

```bash
python manage.py archive_audit_logs --days 365 --delete
```

Recommended controls:

- Keep at least one onsite and one offsite backup copy.
- Restrict backup/archive directory access to authorized users only.
- Perform restore drill tests at least quarterly.
- Maintain retention based on BIR and company data retention policy.

## Notes for BIR Compliance

This system provides structure for bookkeeping and tax tagging, but full compliance still depends on your implementation of:

- BIR report formats and export requirements
- Audit trail controls and access management
- Data retention and backup policies
- Integration with your filing workflow

Review current BIR regulations and coordinate with a CPA/tax professional before production use.
