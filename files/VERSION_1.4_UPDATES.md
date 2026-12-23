# CAS System — Version 1.4 Updates

- **Release Date:** December 23, 2026
- **Base Version:** 1.3.0
- **Deployment Profile:** Paratara host-project integration

> This update summary describes CAS as integrated into the Paratara Django
> project. In this deployment, CAS uses the host's Django process, user model,
> and default database. This differs from the standalone package profile, which
> can use its own CAS database.

---

## Summary of Changes

Version 1.4 packages the CAS accounting experience for the Paratara deployment:
the API runs inside the existing Django service, the frontend can be hosted
separately, and CAS users authenticate with the host's existing accounts. The
release also aligns the frontend/backend domains, tightens CAS API access
controls, and updates integration and deployment documentation.

This is an integration and deployment update. It does not change the
double-entry accounting rules or represent BIR approval or certification.

---

## 1. Integrated Django Application

- CAS is registered as `cas_application` in the host Django project.
- CAS API endpoints are mounted under `/api/`; the BIR EIS callback remains at
  `/api/v1/receive_invoice_result`.
- The host's existing admin, site routes, and Django process remain in place.
- The separate `cas_service` runtime and its `manage_cas.py` entry point are no
  longer used in this deployment.
- The CAS installation guide and API endpoint reference have been updated for
  the integrated setup.

---

## 2. Host User Accounts and Database

- CAS authentication uses the existing
  `userProfile.UserCredentials` user model; there is no separate CAS user
  account in this deployment.
- CAS records and API tokens are stored in the host project's default
  database. No separate `cas_application` database alias or CAS database
  router is used.
- Existing host users can sign in to CAS. Their accounting profile and starter
  chart of accounts are initialized on their first CAS login.
- Creating an unrelated host account does not automatically create CAS
  accounting records.
- `backup_cas` now exports CAS application records only. Back up the full host
  database and uploaded files using the host project's normal backup
  procedures as well.

### Database isolation notice

The Paratara integration intentionally shares the host database. CAS therefore
does not have the database-outage or performance isolation that a separate
database would provide. Take a full backup before applying migrations.

Data from a previous standalone CAS database is not imported automatically.
Export and verify any existing CAS records before switching deployments.

---

## 3. Frontend and Backend Deployment

- The browser interface remains a static HTML, CSS, and JavaScript frontend and
  can be deployed independently of Django.
- The Paratara deployment uses:
  - **Frontend:** `https://casadvance.shop`
  - **Backend API:** `https://paratara.com/api/`
- The frontend configures the backend origin in `config.js`; it appends `/api/`
  when constructing API requests.
- `casadvance.shop` and `www.casadvance.shop` are allowed as frontend origins
  for CORS and CSRF. `paratara.com` and `www.paratara.com` are allowed backend
  hosts.
- The frontend uses token authentication and does not rely on cross-origin
  cookies.

---

## 4. CAS Advace Branding and Demo Landing Page

- The browser UI is branded **CAS Advace** and uses the supplied CAS play-mark
  logo.
- The refreshed dashboard organizes account summaries, recent activity,
  reports, and quick actions in a finance-focused layout while retaining the
  CAS color direction.
- A public landing page explains the accounting workflow as a short story
  about Ana's business:
  1. Ana makes a purchase and receives a receipt.
  2. She records the transaction in her books.
  3. She attaches the receipt for reference.
  4. She reviews the dashboard, ledger, and trial balance.
  5. She prepares reports to review with her accountant.
- Ana's demo video is bundled with the frontend and opens in the landing
  page's video player.
- The static frontend has no framework build step or runtime package
  installation requirement.

---

## 5. API Access, CORS, and Audit Attribution

- CAS API views explicitly require an authenticated user, except for token
  login, signup, username availability, health status, and the signed BIR EIS
  callback.
- Token authentication is enabled for CAS API views without changing the
  host project's global DRF permission policy or adding token authentication
  to unrelated host APIs.
- Authenticated API requests retain the correct audit actor, including
  requests authenticated with a DRF token.
- The host CORS middleware supports the separate frontend origin and
  preflight requests. Cross-origin credentials are not required by the CAS UI.
- Health status is available at `/api/health/`.

---

## 6. API Coverage and Endpoint Documentation

The integrated API includes the accounting and reporting endpoints from
version 1.3, along with frontend and compliance workflows:

- Public signup, username availability, and token login
- Accounting profile, dashboard, accounts, periods, tax codes, journal entries,
  and audit logs
- Journal, ledger, trial balance, financial statement, tax, inventory, and BIR
  reports
- Receipt/invoice generation, PDF and XML output, and protected receipt-image
  upload/retrieval
- Compliance companies, requirements, submissions, tax filings, schedules,
  document uploads, and authenticated document downloads
- BIR EIS signed-result callback at `/api/v1/receive_invoice_result`

The endpoint reference documents request paths, authentication, filters,
response formats, protected file routes, and the EIS callback signature
requirements.

---

## 7. Runtime, Dependencies, and Migration Readiness

- The host runtime is aligned to **Python 3.13.13**, matching the project's
  Django 6 dependency.
- The host requirements include the CAS dependencies and use Django REST
  Framework 3.17.1.
- CAS migrations depend on the host's configured user model.
- The migration plan must be reviewed and applied to the host database after a
  full backup. The normal host database has not been migrated as part of this
  update.

Recommended deployment sequence:

```shell
python manage.py check
python manage.py migrate --plan
python manage.py migrate
```

Do not point the integrated setup at a standalone CAS database or change
`AUTH_USER_MODEL` to a CAS-specific user.

---

## 8. Operations and Data Protection

- `backup_cas` exports CAS app records from the host's default database; it is
  not a substitute for a full host database backup.
- Continue backing up private uploaded media separately.
- Receipt images and compliance documents are served through authenticated
  endpoints; do not expose the media directory publicly.
- BIR EIS fake-transport mode remains enabled by default. Configure live
  credentials and a stable `EIS_KMS_KEY` only after completing the applicable
  sandbox and security checks.
- Compliance records are shared among authenticated CAS users and are not
  tenant-scoped. This deployment is intended for one organization unless
  company-level authorization is added.

---

## 9. Verification Performed

The integrated project was checked using an isolated in-memory test database:

- Django system checks passed.
- CAS migration state reported no model changes.
- Eight focused CAS API tests passed, covering health, endpoint access,
  signup/login, host-user behavior, audit attribution, CORS, report validation,
  protected file URLs, and the EIS callback route.
- The configured frontend origin passed a CORS preflight check.

These checks do not replace a production migration rehearsal, backup, or
deployment smoke test.

---

## Suggested BIR Update Email (v1.4)

Use this as a draft only. Confirm the system's registration details and the
documents required by the relevant RDO before sending.

- **Subject:** CAS System v1.4 Update Notice and Supporting Documents
- **To:** [RDO official email]

Dear Sir/Madam,

Good day.

We are submitting this notice regarding the **Version 1.4** deployment of our
Computerized Accounting System for your review.

This update integrates the CAS API into the existing Django service, uses the
host project's existing user accounts, and supports a separately hosted
frontend. It also includes updated API documentation, frontend CORS
configuration, and protected receipt and compliance-document access.

This notice is provided for review and does not state or imply prior approval
or certification. Please advise us if additional materials or procedures are
required.

Respectfully,

```text
[Authorized Representative Name]
[Position/Title]
[Company/Taxpayer Registered Name]
[TIN]
[Contact Number]
[Email Address]
```

**Possible supporting documents:**

- Version update summary (`VERSION_1.4_UPDATES.md`)
- Updated API endpoint reference
- System profile and deployment configuration
- Backup and audit-trail control documentation
- Any signed cover letter or attestation required by the RDO

---

## Unchanged in v1.4

- Double-entry validation and balanced debit/credit requirements
- System-generated journal entry numbers and irreversible voiding controls
- Core bookkeeping, BIR tax-code, and report functionality introduced in v1.3
- AI-assisted journal entry workflow
- Receipt/invoice PDF and XML generation
- EIS fake transport as the default until live credentials are configured
