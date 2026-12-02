# Cahier COD Cash-Drop Design

## Intent

Allow the cashier to record cash-on-delivery money received through Instashop,
the website, and phone orders so the closing money drop includes cash that is
not part of the Hike cash-sales total.

## Goals

- Add separate AED amount fields for Instashop COD, Web COD, and Phone Order COD.
- Calculate expected money drop as Hike cash plus all three COD amounts, less
  card tips and cash expenses.
- Save each COD channel separately for reporting and audit purposes.
- Show the COD breakdown and total in the closing summary and printed receipt.
- Show COD values in Cahier report details and relevant cash-report exports.

## Non-goals

- This does not track individual COD orders, customer names, or order numbers.
- COD does not change Hike card expectations or card variance.
- Existing submitted reports remain valid and treat missing COD values as zero.

## Constraints

- The existing Supabase `cash_reports` table needs three nullable numeric
  columns. The migration must be applied through the Supabase SQL editor.
- Opening reports do not show or store COD amounts; shift-change and closing
  reports do.
- Existing styling and page structure remain unchanged apart from the new COD
  group and audit details.

## Approaches

1. Store three dedicated columns. Chosen because it keeps calculations,
   filtering, audit views, and exports simple and explicit.
2. Store one COD total. Rejected because the business cannot later identify
   which ordering channel produced the cash.
3. Store the breakdown only in notes. Rejected because notes are difficult to
   validate, calculate, and report reliably.

## Expected Calculation

`Expected money drop = Hike cash + Instashop COD + Web COD + Phone Order COD - card tips - expenses`

The server recalculates this value independently from the submitted amounts so
the saved variance cannot be altered by browser-side form manipulation.

## Validation

- Add focused calculation tests covering zero COD and multiple COD channels.
- Run the full available test suite, `npx tsc --noEmit`, and `npx next build`.

