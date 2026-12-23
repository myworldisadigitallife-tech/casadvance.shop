# BIR Post-Evaluation Reports

Artifacts for the BIR evaluation of a CAS / Computerized Books of Accounts:
**Z-Reading**, **electronic sales journal**, and **back-end sales report**.

**289 tests passing.** Verified against live data and in a browser.

---

## 1. Where to find it

| Artifact | Page | Download | URL |
|---|---|---|---|
| Z-Reading | ✅ | JSON | `/reports/bir/z-reading/` |
| Electronic sales journal | ✅ | JSON | `/reports/bir/sales-journal/` |
| Back-end sales report | ✅ | CSV, .dat | `/reports/bir/backend/` |

All three accept the same query string:

```
?as_of=YYYY-MM-DD     cut-off, inclusive (defaults to today)
?year=YYYY            optional taxable year (Jan 1 .. min(as_of, Dec 31))
```

The download links carry the current filter, so the file always matches the page.

They appear in the navigation bar as their own **BIR** group (after Statements):
Z-Reading · Sales Journal · Back-End Report.

---

## 2. What "Z-Reading" means here — read this before the evaluation

Your answer to my earlier question was **(b): a derived sum**, not a persisted
counter. So this is a **report**, not a stored register. That has consequences:

**What it does:** sums Sales Journal income credits up to the cut-off date.
Accumulates from the first transaction and never resets.

**What it cannot do:** prove the counter was never tampered with. A true
POS-style Z-counter is a persisted, monotonically increasing value with its own
audit trail; a derived sum is only as trustworthy as the journal underneath it.
BIR evaluators sometimes ask "can you show me the counter?" and the honest answer
here is "we derive it, here is the query definition" — which the page states
explicitly under *How this figure is defined*.

**If the evaluator wants a true counter**, that is a different build: a
`ZReading` model with a posting hook and a `grand_total` that can only increase.
Ask me and I'll build it.

### The definition, in one place

| Question | Answer | Why |
|---|---|---|
| Which entries? | `book_type = 'SJ'` only | See assumption A1 |
| Cut-off | `transaction_date <= as_of` | Inclusive, matches "as of" |
| Taxable year | `Jan 1 <= date <= min(as_of, Dec 31)` | Closed at both ends |
| Sales amount | Credits to INCOME accounts − debits to INCOME accounts | Returns reduce the total |
| Voided | Excluded from totals, reported separately | Reconciles against the book |
| Resets? | Never | Accumulated, not per-cycle |
| Untagged tax code | `unclassified`, **not** folded into exempt | See assumption A2 |

---

## 3. Assumptions I made — flagged, as you asked

### A1. Only the Sales Journal counts as "sales"

**Decision:** `SALES_BOOKS = (BookType.SALES,)`.

Cash Receipts (`CR`) entries are **excluded**. In your data, CR entries are
collections, loans, and capital — including them would inflate revenue and fail
a BIR reconciliation. But a business that records cash sales in CR instead of SJ
would show zero sales here.

**Verify:** confirm with whoever prepares the books that every sale lands in the
Sales Journal. If cash sales are booked to CR, change `SALES_BOOKS` in
`accounting/bir_reports.py` — one line.

### A2. An untagged sale is "unclassified", not "exempt"

**Decision:** a sale with no tax code, or a code that is neither VAT, zero-rated,
nor exempt, goes into `unclassifiedSales` and is shown in red.

Treating it as exempt would understate VAT liability. It is surfaced so you can
fix the tagging rather than discover it in an assessment.

Your current data has this problem: tax code **`NV`** (rate 0) is not
`VATEX`/`VATZR`, so it lands in unclassified. That is correct behaviour — `NV` is
not a recognised VAT class. If `NV` genuinely means "non-VAT/exempt", map it in
`_EXEMPT_MARKERS`.

### A3. Ownership is `created_by`

**Decision:** a report shows only entries created by the logged-in user, matching
every other report in this project.

**Risk:** if one taxpayer's books are split across several Django users, each sees
only their own slice. Your data has this: `comp1` and `companytest1` are separate
users, so a complete taxpayer Z-Reading across both is not possible today.

**Verify:** confirm the intended model is one user per taxpayer. If not, the
report needs to scope by `AccountingProfile` or a tenant instead of `created_by`.

### A4. Back-end column layout is **unverified**

**Decision:** 16 columns (`TIN`, `BRANCH_CODE`, `REGISTERED_NAME`,
`DOCUMENT_TYPE`, `DOCUMENT_NO`, `TRANSACTION_DATE`, `BUYER_TIN`, `BUYER_NAME`,
`GROSS_AMOUNT`, `VATABLE_AMOUNT`, `VAT_AMOUNT`, `ZERO_RATED_AMOUNT`,
`EXEMPT_AMOUNT`, `DISCOUNT`, `NET_AMOUNT`, `IS_VOIDED`).

BIR prescribes exact layouts per dataset, and **that specification is not in this
repository**. Do not submit this file without checking the layout against the
current BIR back-end specification. Changing it is one edit:
`BACKEND_SALES_COLUMNS` in `accounting/bir_reports.py`.

The file ends with a `TOTAL` trailer row. If a strict parser rejects it, remove
the trailer in `accounting/bir_views.py::backend_export`.

### A5. "MO" = Month Of

**Decision:** treated `as_of` as the relevant date and offered a taxable-year
filter. The literal "date of service of MO" is just an `as_of` value — pass it on
the URL.

---

## 4. Blocker: there is no 2025 data

**Your Dec 31, 2025 Z-Reading will be ₱0.00.**

Verified against the live database:

```
date range of all journal entries: 2026-01-19 .. 2026-10-28
entries dated 2025: 0
Sales Journal entries: 3
```

You said the data is test data. That is fine for a dry run, but if the evaluator
asks for a Dec 31 2025 accumulated sales total, **the figure will be zero and they
will ask why**. Options:

1. **Import Dec 2025 sales** as Sales Journal entries before the evaluation.
2. **State plainly** that the system went live in January 2026 and the prior-year
   figure is nil — but then the Z-Reading is not really being demonstrated.
3. **Create representative test entries** and label them as such.

I have not created any data. That is your call and your books.

### Data problems I found in your current database

| Finding | Detail | Effect |
|---|---|---|
| Orphaned sales entry | `SJ-20260530-0001` has **no owner** (`created_by IS NULL`) and **no lines** | Excluded from every report; now surfaced as a warning on the Z-Reading page |
| Sales split across users | `comp1` and `companytest1` hold different sales | No single user sees the whole picture (assumption A3) |
| Untagged tax codes | `SJ-20260531-0001` line has no tax code | Falls into `unclassified` |
| `NV` tax code | Rate 0, not VATEX/VATZR | Falls into `unclassified` |

---

## 5. Tests

```sh
env/bin/python -m pytest accounting/tests_bir_reports.py -q    # 31 tests
env/bin/python -m pytest eis/tests accounting/tests_bir_reports.py   # 289 total
```

What they pin:

- Z-Reading equals the journal (reconciliation test)
- Cut-off is inclusive and never bleeds forward
- **Taxable year is closed at Dec 31** — a real bug I found and fixed; the first
  version let 2027 sales into TY2026
- `VATZR` vs `VATEX` land in different buckets despite both being 0%
- Untagged sales are `unclassified`, not `exempt`
- Sales returns subtract rather than being ignored
- Voids excluded but reported; orphans reported but never counted
- Another user's sales never leak into your total
- Back-end totals equal the Z-Reading totals
- A blank buyer is emitted blank, never fabricated

---

## 6. Files

```
accounting/bir_reports.py                                  NEW  reporting engine
accounting/bir_views.py                                    NEW  HTTP layer
accounting/tests_bir_reports.py                            NEW  31 tests
accounting/urls.py                                         +6 routes
templates/accounting/reports/z_reading_report.html         NEW
templates/accounting/reports/electronic_sales_journal.html NEW
templates/accounting/reports/backend_report.html           NEW
templates/accounting/reports/_bir_date_controls.html       NEW  shared filter
```

No migrations, no model changes — everything derives from existing journal entries.
