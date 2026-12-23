# Tax Tagging Policy

Date: 2026-02-21
Scope: CAS journal line tax code assignment (`JournalLine.tax_code`)

## Objective
Provide a consistent rule set for assigning tax codes to transactions for reporting and BIR readiness.

## Tax Code Mapping Rules

## 2551Q — Percentage Tax (Non-VAT)
Apply when:
- Transaction relates to non-VAT service income subject to percentage tax.
- Narrative or references include terms such as `percentage tax`, `3%`, `2551Q`, `non-vat`.
- Default for qualifying service income lines where policy requires percentage tax.

Do not apply when:
- Transaction is explicitly VAT-based or withholding-only.

## 1601EQ — Expanded Withholding Tax
Apply when:
- Transaction context includes withholding indicators (`withholding`, `ewt`, `1601eq`).
- Business event requires withholding tax treatment.

Do not apply when:
- No withholding event exists.

## 1701 — Graduated Income Tax
Apply when:
- Entry is specifically designated for graduated income tax monitoring/provision based on company policy.
- Narrative or references explicitly indicate `1701` or `graduated income tax`.

Do not apply when:
- Transaction is operational revenue/expense without income tax designation.

## Assignment Priority
1. Explicit tax code mention in narrative (`2551Q`, `1601EQ`, `1701`)
2. Withholding indicators -> `1601EQ`
3. Percentage tax indicators -> `2551Q`
4. Graduated income tax indicators -> `1701`
5. No match -> leave untagged and route to exception review

## Exception Handling
- Untagged but likely taxable lines must be listed in:
  - `TAX_TAGGING_EXCEPTIONS_YYYYMMDD.csv`
- Reviewer must decide tag and document rationale.

## Control Requirements
- Tax summary must reconcile to tagged source lines.
- Changes to tagging logic require change-log entry and reviewer approval.
- Monthly review must include tax-tagging completeness metric.
