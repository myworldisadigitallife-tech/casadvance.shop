# API Endpoint Reference

Base URL: `http://127.0.0.1:8000/api/`

Endpoints return JSON unless noted otherwise (for example, file downloads or
XML).

## Authentication

- Default authentication for REST API endpoints: session auth, basic auth, or
  token auth
- Default permission: authenticated user required
- Public endpoints: `POST /api/auth/token/`, `POST /api/auth/signup/`, and
  `GET /api/auth/check-username/`
- The BIR EIS callback uses its own signed-header authentication, documented
  below; it does not use a DRF token.

Token header:

```http
Authorization: Token <your_token>
```

## Common Behavior

### Pagination

Paginated list endpoints support:

- `page`
- `page_size`

Default page size is `25`.

### Common Filters

Some reporting endpoints support one or more of these query params:

- `start_date=YYYY-MM-DD`
- `end_date=YYYY-MM-DD`
- `search=<text>`
- `reference_no=<text>`
- `book_type=<GJ|GL|CR|CD|SJ|PJ>`
- `period_id=<id>`
- `account_id=<id>`
- `account_type=<ASSET|LIABILITY|EQUITY|INCOME|EXPENSE>`
- `tax_code=<code>`
- `is_voided=true|false`

Boolean query params accept `true/false`, `yes/no`, or `1/0`.

## Authentication Endpoints

### POST `/api/auth/token/`

Create or retrieve an API token.

Auth required: No

Request body:

```json
{
  "username": "apiuser",
  "password": "StrongPass123"
}
```

Response:

```json
{
  "token": "<token>",
  "username": "apiuser"
}
```

### POST `/api/auth/signup/`

Create a user, signup audit record, and API token.

Auth required: No

Request body:

```json
{
  "username": "apiuser",
  "email": "apiuser@example.com",
  "password1": "StrongPass123",
  "password2": "StrongPass123"
}
```

The password is validated using Django's configured password validators. The
response has the same `token` and `username` shape as token authentication.

### GET `/api/auth/check-username/?username=apiuser`

Check whether a username is already registered.

Auth required: No

Response: `{"exists": true}` or `{"exists": false}`.

### POST `/api/auth/token/revoke/`

Revoke the current user's token.

Auth required: Yes

Response: `204 No Content`

## Discovery

### GET `/api/`

Returns top-level API links.

Auth required: Yes

Response keys:

- `token_auth`
- `token_revoke`
- `signup`
- `username_check`
- `profile`
- `dashboard`
- `accounts`
- `periods`
- `tax_codes`
- `journal_entries`
- `audit_logs`
- `ai_journal_entries`
- `receipt_invoice_create`
- `receipt_invoice_generate`
- `receipt_invoice_xml`
- `compliance`
- `bir_z_reading`

## Profile

### GET `/api/profile/`

Return the authenticated user's accounting profile.

### PATCH `/api/profile/`

Partially update the authenticated user's accounting profile.

Writable fields:

- `business_name`
- `trade_name`
- `registered_name`
- `vat_status`
- `tin_branch`
- `registered_address`

Read-only fields:

- `username`
- `created_at`

## Dashboard

### GET `/api/dashboard/`

Return summary counters and recent journal entries.

Response keys:

- `accounts_count`
- `entries_count`
- `recent_entries`

## Accounts

### GET `/api/accounts/`

List the authenticated user's accounts.

### POST `/api/accounts/`

Create an account.

Request body:

```json
{
  "code": "1100",
  "name": "Petty Cash",
  "account_type": "ASSET",
  "notes": "Optional",
  "is_active": true
}
```

### GET `/api/accounts/{id}/`

Return one account.

### PUT `/api/accounts/{id}/`

Replace one account.

### PATCH `/api/accounts/{id}/`

Partially update one account.

### DELETE `/api/accounts/{id}/`

Delete one account.

## Accounting Periods

### GET `/api/periods/`

List the authenticated user's periods.

### POST `/api/periods/`

Create an accounting period.

Request body:

```json
{
  "year": 2026,
  "month": 4
}
```

Notes:

- `start_date` and `end_date` are system-generated from `year` and `month`
- `label` is read-only

### GET `/api/periods/{id}/`

Return one period.

### PUT `/api/periods/{id}/`

Replace one period.

### PATCH `/api/periods/{id}/`

Partially update one period.

### DELETE `/api/periods/{id}/`

Delete one period.

## Tax Codes

### GET `/api/tax-codes/`

List the authenticated user's tax codes.

### POST `/api/tax-codes/`

Create a tax code.

Request body:

```json
{
  "code": "VAT12",
  "description": "VAT 12%",
  "rate": "12.00",
  "is_withholding": false
}
```

### GET `/api/tax-codes/{id}/`

Return one tax code.

### PUT `/api/tax-codes/{id}/`

Replace one tax code.

### PATCH `/api/tax-codes/{id}/`

Partially update one tax code.

### DELETE `/api/tax-codes/{id}/`

Delete one tax code.

## Journal Entries

### GET `/api/journal-entries/`

List journal entries created by the authenticated user.

### POST `/api/journal-entries/`

Create a journal entry.

Request body:

```json
{
  "book_type": "GJ",
  "period_id": 1,
  "transaction_date": "2026-04-10",
  "reference_no": "API-001",
  "description": "Service income from API",
  "line_items": [
    {
      "account": 1,
      "particulars": "Cash received",
      "debit_amount": "1000.00",
      "credit_amount": "0.00"
    },
    {
      "account": 6,
      "particulars": "Service income",
      "debit_amount": "0.00",
      "credit_amount": "1000.00"
    }
  ]
}
```

Validation rules:

- At least two lines are required
- Each line must have either debit or credit, not both
- Total debit must equal total credit
- Accounts and tax codes must belong to the authenticated user
- Inactive accounts cannot be used

Book type values:

- `GJ` = General Journal
- `GL` = General Ledger
- `CR` = Cash Receipts Book
- `CD` = Cash Disbursements Book
- `SJ` = Sales Journal
- `PJ` = Purchases Journal

### GET `/api/journal-entries/{id}/`

Return one journal entry.

### POST `/api/journal-entries/{id}/void/`

Void a posted journal entry.

Request body:

```json
{
  "void_reason": "Duplicate entry"
}
```

### POST `/api/journal-entries/{id}/receipt-image/`

Attach or replace the entry's receipt image. Use `multipart/form-data` with an
`image` field.

Journal-entry responses expose `receipt_invoice_image` as this authenticated
endpoint URL, not a direct media-storage URL.

### GET `/api/journal-entries/{id}/receipt-image/`

Stream the attached image for the authenticated owner. Returns `404` when no
image is attached.

## Receipt / Invoice Endpoints

### POST `/api/receipt-invoices/`

Create a journal entry and its receipt/invoice metadata.

Auth required: Yes

The request uses the journal-entry fields shown above and also accepts
`buyer_registered_name`, `buyer_address`, and `buyer_tin`. Invoice issue
requirements are validated against the business profile.

Response: `201 Created`, with `message`, `entry`, and `receipt_invoice` fields.

### POST `/api/receipt-invoices/generate/`

Generate receipt/invoice JSON without creating a journal entry.

Auth required: Yes

Provide either:

- `entry_id` to generate from an existing journal entry; or
- `book_type`, `transaction_date`, `description`, and `line_items` to generate
  a preview. This form accepts the same buyer fields listed above.

Returns the receipt/invoice payload as JSON. When `entry_id` is supplied, the
existing entry's data is used.

## Audit Logs

### GET `/api/audit-logs/`

List audit logs performed by the authenticated user.

### GET `/api/audit-logs/{id}/`

Return one audit log.

## AI-Assisted Journal Creation

### POST `/api/ai/journal-entries/`

Generate a journal entry from narrative text.

Request body:

```json
{
  "transaction_text": "Received cash for consulting services worth 1000 pesos"
}
```

Response keys:

- `message`
- `entry`

## Report Endpoints

### GET `/api/reports/journal/`

Paginated journal report of the authenticated user's entries.

Filters:

- `start_date`
- `end_date`
- `book_type`
- `reference_no`
- `search`
- `is_voided`
- `period_id`

### GET `/api/reports/sales-journal/`

Paginated report for `SJ` entries.

Filters:

- `start_date`
- `end_date`
- `reference_no`
- `search`
- `is_voided`
- `period_id`

### GET `/api/reports/purchases-journal/`

Paginated report for `PJ` entries.

Filters:

- `start_date`
- `end_date`
- `reference_no`
- `search`
- `is_voided`
- `period_id`

### GET `/api/reports/inventory-book/`

Paginated report of asset-account journal lines.

Filters:

- `start_date`
- `end_date`
- `account_id`
- `account_type`
- `tax_code`
- `search`
- `is_voided`

### GET `/api/reports/audit-trail/`

Paginated audit trail report.

Filters:

- `start_date`
- `end_date`
- `search`

### GET `/api/reports/receipt-invoices/`

Paginated list of journal entries available as receipt or invoice style output.

Filters:

- `start_date`
- `end_date`
- `book_type`
- `reference_no`
- `search`
- `is_voided`
- `period_id`

### GET `/api/reports/receipt-invoices/{entry_id}/`

Return receipt or invoice detail for a specific journal entry.

Response includes:

- document metadata
- seller info
- item rows
- VAT breakdown

The response includes `download_url` and `xml_url` links for the corresponding
PDF and XML endpoints.

### GET `/api/reports/receipt-invoices/{entry_id}/download/`

Download a generated receipt/invoice PDF.

Auth required: Yes

Returns `application/pdf` as an attachment.

### GET `/api/reports/receipt-invoices/{entry_id}/xml/`

Return the structured receipt/invoice XML.

Auth required: Yes

Returns `application/xml`.

### GET `/api/reports/tax-summary/`

Paginated tax summary report for journal lines with tax codes.

Filters:

- `start_date`
- `end_date`
- `account_id`
- `account_type`
- `tax_code`
- `search`
- `is_voided`

Response also includes:

- `summary_rows`
- `total_base`
- `total_tax`

### GET `/api/reports/ledger/`

Paginated ledger summary by account.

Filters:

- `account_type`
- `search`

Response also includes:

- `journal_line_rows`

### GET `/api/reports/trial-balance/`

Paginated trial balance by account.

Filters:

- `account_type`
- `search`

Response also includes:

- `total_debit`
- `total_credit`

### GET `/api/reports/financial-statements/`

Return financial statement aggregates and quarterly breakdowns.

Filters:

- `start_date`
- `end_date`
- `period_id`
- `is_voided`
- `report_year`

Response includes:

- income accounts
- expense accounts
- assets
- liabilities
- equity
- `gross_revenue`
- `total_expense`
- `net_income`
- `quarterly_reports`
- `filters`
- taxpayer and software metadata

Notes:

- If `is_voided` is omitted, this endpoint defaults to non-voided entries.
- `report_year` controls quarterly grouping and defaults to `end_date` year (if provided), otherwise current year.

### GET `/api/reports/system-generated/`

Return a small list of system-generated reports and counts.

### GET `/api/reports/bir/z-reading/`

Return the authenticated user's accumulated sales summary. Optional query
parameters: `as_of=YYYY-MM-DD` and `year=YYYY`.

### GET `/api/reports/bir/sales-journal/`

Return the electronic sales journal as JSON. Accepts the same `as_of` and
`year` parameters.

### GET `/api/reports/bir/backend/`

Return the BIR back-end sales dataset with headers, rows, row count, and totals.
Accepts the same `as_of` and `year` parameters.

### Compliance CRUD

The authenticated compliance endpoints are mounted under `/api/compliance/`:

- `/companies/` (including `/{id}/dashboard/`)
- `/compliance-requirements/`
- `/submissions/`
- `/documents/` (multipart upload supported)
- `/documents/{id}/download/` (authenticated file download)
- `/tax-filings/`
- `/filing-schedules/`

The CRUD resources support the standard list, create, retrieve, update, partial
update, and delete methods provided by Django REST Framework.
Document serializers expose protected download URLs rather than direct
media-storage URLs.

Compliance models currently represent a shared organization-wide dataset, not
tenant-owned records. Any authenticated user can access those records. Do not
use this deployment for multiple unrelated organizations without adding
company-level authorization and data isolation.

## Service health

Both `GET /` and `GET /health/` return
`{"service":"CAS Application API","status":"ok"}` without requiring
authentication.

## BIR EIS callback

### PUT `/api/v1/receive_invoice_result`

BIR push-mode callback for electronic-invoice submission results. The callback
path intentionally has no trailing slash; use this exact path when configuring
the BIR callback URL and creating the request signature.

Auth required: BIR EIS signed headers (not a DRF token).

Required headers:

- `accreditationId`
- `authToken`
- `datetime` in `yyyyMMddHHmmss` format (Asia/Manila, within 10 minutes of the
  server time)
- `authorization`: `Bearer <base64 HMAC-SHA256 signature>`

The signature uses the tenant session key and the concatenation of the datetime
header, uppercase HTTP method, and request path.

Request body:

```json
{
  "data": "<base64 encrypted callback payload>"
}
```

Successful responses return HTTP 200 with `status: "ACCEPTED"`, `submitId`,
`created`, and `submissionStatus`. Error responses include `responseCode` and
`description`. Repeated pushes are handled idempotently.

`POST /api/v1/receive_invoice_result` is also accepted for compatibility; BIR's
documented push method is `PUT`, and the signature must match the method used.

## Notes For Testing

- Router-backed list endpoints use paginated responses with `count`, `next`, `previous`, and `results`
- User-scoped resources only show data owned by the authenticated user
- Journal entry numbers are system-generated
- Voiding is supported through a custom action, not by updating the main journal entry endpoint
- The standalone frontend sends `Authorization: Token …` and does not send
  cookies. Configure the backend's `CAS_FRONTEND_ORIGINS` allowlist for the
  deployed UI origin.
- DRF tokens do not expire automatically. The frontend keeps the token in
  `sessionStorage` and its Sign out action revokes it; serve the UI over HTTPS
  and protect it against cross-site scripting.