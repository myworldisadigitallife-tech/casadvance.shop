# UI rewrite — what changed

> **Deployment update:** this document records the earlier Django-template UI
> redesign. The current project frontend is a separate static application in
> `frontend/`; the Django project now exposes API and admin routes only. See
> the latest separation details at the end of this document.

The interface was rebuilt around one idea: **this is a ledger, so it should look like
one.** Warm paper ground, hairline rules, serif headings, tabular figures. It is used
by Filipino bookkeepers and business owners and printed for BIR review, so print output
is a first-class case, not an afterthought.

A full visual pass was done in a real browser: login, dashboard, journal entries,
profile, trial balance, and ledger, at desktop and mobile widths, plus print media.

## Current packaged location

The stylesheet and templates have since been consolidated into the reusable
`cas_application` app. The live stylesheet is now
`cas_application/static/cas_application/css/cas.css`, and the root-level
`static/` and `templates/` copies are no longer used.

---

## What was wrong before

| Problem | Detail |
|---|---|
| **No stylesheet existed** | Every page's CSS was inline in `base.html` (917 lines) or duplicated per-template. There were **zero** `.css` files in the project. |
| **Two conflicting style systems** | `base.html` had two `<style>` blocks with duplicated, contradictory `:root` variables (`--bg` vs `--page-bg`, `--border` vs `--line`). |
| **Legacy `.button` styling fought the newer one** | `.button` was defined twice — once as solid blue, once as a pill — so buttons looked different depending on which rule won. |
| **Report pages were unstyled** | 12 report templates emitted bare `<table>` elements with no wrapper, no numeric alignment, no print treatment. |
| **`signup.html` didn't extend `base.html`** | It was a standalone document with its own `<style>`, so it had no branding and could drift. |
| **Invoice jargon in the UI** | "Print Tax Summary Report", "REF ID", "CAS Control Number" — unexplained. |
| **No focus states, no `aria-current`** | Keyboard users could not tell where focus was, or which page they were on. |
| **Mobile** | Tables with `min-width: 650px` inside no wrapper; the nav needed a hamburger that didn't exist on some pages. |

---

## What exists now

**`static/css/cas.css`** — one stylesheet, ~800 lines, organised as:
tokens → reset → typography → layout → masthead → nav → cards → tables →
buttons → forms → messages → stats → badges → auth → responsive → print.

**`templates/base.html`** — now 130 lines instead of 917. Single `<style>` source,
`{% static %}` for the stylesheet, semantic `<header>`/`<nav>`/`<main>`, message
rendering in one place, `aria-current="page"` on the active nav item.

**Rewritten templates:**
`accounting/dashboard.html`, `accounting/journal_entry_list.html`,
`registration/login.html`, `userprofiles/profile.html`, `userprofiles/signup.html`,
`accounting/reports/trial_balance_report.html`, `accounting/reports/ledger_report.html`.

**Unchanged templates inherit the new design automatically** — all 12 report pages
plus the receipt/invoice document now pick up table styling, numeric alignment,
and print rules without being edited.

---

## Design decisions worth knowing

**Numeric columns are right-aligned by content, not by class.**
Legacy report templates emit `<td>1234.56</td>` with no class. Rather than edit
every report template (and risk breaking print layout), `base.html` adds a small
script that detects cells whose entire content is a number. Tables now read as a
ledger. Cells with `colspan`, or already marked `.amount`/`.is-numeric`, are skipped.

**Print hides chrome, not content.** `@media print` removes masthead, nav, and
buttons, drops shadows and background images, borders tables in black, and prevents
rows breaking across pages. Verified by rendering the ledger with
`emulateMedia({media:'print'})`.

**Money uses tabular figures.** `font-feature-settings: "tnum" 1` on `.amount` and
numeric cells, so decimal points line up down a column.

**Mobile nav uses three real `<span>` bars.** The first attempt used
pseudo-elements; it was replaced because the result rendered unpredictably.

**Typography:** Fraunces (display) + Public Sans (body), loaded from Google Fonts
via `@import`. **This is a runtime dependency on Google's CDN.** On an air-gapped
or BIR-audited machine that must not call external hosts, download the fonts and
self-host them — see below.

---

## Bugs found and fixed during the visual pass

1. **Auth card overflowed the viewport on mobile.** `.auth__card` had
   `max-width: 400px` plus `padding: 2rem` but no `box-sizing: border-box`
   through the grid, so it exceeded a 390px screen. Fixed with
   `box-sizing: border-box`, `grid-template-columns: minmax(0, 1fr)`, and tighter
   mobile padding. Verified: card 326px wide, right edge 358px, no horizontal scroll.

2. **Masthead wrapped the user bar onto its own line** at medium widths. Changed
   `flex-wrap` and made `.masthead__user` collapse to a full-width row only below
   860px.

3. **Wordmark subtitle wrapped to three lines on a phone**, pushing actions
   off-screen. Now hidden below 860px — "CAS" alone identifies the app.

4. **Hamburger rendered as a single stray bar.** Replaced pseudo-element
   construction with three explicit `.nav-toggle__bar` elements.

5. **Statistical claim in my own test plan was wrong.** I wrote that the widths
   were measured at 1440px; the browser harness was silently capping the viewport
   at ~540px and ignoring `setViewportSize`. The desktop screenshots were actually
   mobile renders. Re-verified with headless Chrome at exact viewports.

---

## Verification performed

- All **19 templates compile** (`get_template` for every file, 0 failures)
- All **13 authenticated pages return HTTP 200**
- **258 EIS tests still pass** — the UI rewrite did not disturb the backend
- Rendered and inspected: login, dashboard, journal entries, profile, trial balance,
  ledger — at mobile (390px) and desktop widths, and in print media
- Nav toggle opens all four groups; `aria-expanded` toggles correctly

---

## Follow-ups I did **not** do

These are real gaps, listed so they aren't mistaken for finished work.

| Item | Why it matters |
|---|---|
| **Self-host the fonts** | `@import` from `fonts.googleapis.com` is an external call on every page load. If the CAS must run without outbound internet (likely for a BIR-audited system), download the two font families into `static/fonts/` and switch to `@font-face`. |
| **8 report templates not individually reviewed** | They inherit the new table/form/print styling, but I only hand-checked trial balance and ledger. `financial_statements_report.html` (9KB) and `receipt_invoice_document.html` (11KB) have custom markup worth a visual pass. |
| **`journal_entry_list v1.html` left untouched** | It's a stale duplicate, not referenced by any view. Should probably be deleted. |
| **`favicon.ico` 404** | Chrome requests it on every page; the dev server logs a 404. Cosmetic, but it's in the logs. |
| **No dark theme** | The ledger aesthetic was chosen light. A dark variant is a design decision, not an oversight. |
| **Not browser-tested beyond Chrome** | Safari and Firefox rendering of `font-feature-settings` and `@media print` should be spot-checked. |
| **`ui-demo` user left in the database** | `uidemo` / `demo12345`, `is_staff=True`, zero journal entries. I created it to view authenticated pages and could **not** delete it: `AuditLog.performed_by` is `on_delete=PROTECT` and its own auto-created chart-of-accounts audit rows block the cascade. It has no financial data. To remove it, delete its `AuditLog` rows first (that destroys an audit trail, so decide deliberately) or simply deactivate it: `User.objects.filter(username='uidemo').update(is_active=False, is_staff=False)`. **Do not leave it active with a known password above a dev machine.** |

---

## Rollback

Originals are in `archives/ui-backup-20261028/`:

```
base.html  dashboard.html  journal_entry_list.html  login.html  profile.html  signup.html
```

Restore by copying back over `templates/`. The old inline CSS lives inside those
files, so a straight copy restores the previous appearance exactly.

---

## Files touched

```
static/css/cas.css                                  NEW
templates/base.html                                 rewritten (917 -> ~130 lines)
templates/accounting/dashboard.html                 rewritten
templates/accounting/journal_entry_list.html        rewritten
templates/registration/login.html                   rewritten
templates/userprofiles/profile.html                 rewritten
templates/userprofiles/signup.html                  rewritten (now extends base.html)
templates/accounting/reports/trial_balance_report.html  rewritten
templates/accounting/reports/ledger_report.html          rewritten
cas_system/settings.py                              + STATICFILES_DIRS
archives/ui-backup-20261028/                        NEW (backups)
```

---

## Follow-up: separately deployable frontend and API

The Django-rendered screens were replaced as the integrated project's primary
interface by the independent, vanilla HTML/CSS/JavaScript client in `frontend/`.
It has no build step or runtime package dependencies and can be copied to any
static web host. Its deployment-time backend URL is set in `frontend/config.js`.

The Django project serves `/api/`, `/health/`, and `/admin/`; its root page is
an API service status response. The former accounting template routes are not
included in the project's active URL configuration. API additions for this
separation include token-based signup and username checks, protected receipt
image upload/retrieval, BIR JSON report endpoints, and authenticated compliance
document downloads. The frontend uses DRF tokens in tab-scoped `sessionStorage`,
and its sign-out action revokes the token.

Production CORS is restricted to the comma-separated `CAS_FRONTEND_ORIGINS`
allowlist. Configure `DJANGO_DEBUG=False`, a secret `DJANGO_SECRET_KEY`, and
`DJANGO_ALLOWED_HOSTS` on the backend, then deploy the static frontend over
HTTPS with `API_BASE_URL` set to the HTTPS backend origin. See
[`frontend/README.md`](frontend/README.md),
[`API_ENDPOINTS.md`](API_ENDPOINTS.md), and
[`cas_application/INSTALLATION.md`](cas_application/INSTALLATION.md) for
deployment and endpoint details.
