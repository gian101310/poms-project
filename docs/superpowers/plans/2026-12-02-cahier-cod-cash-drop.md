# Cahier COD Cash-Drop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Record Instashop, Web, and Phone Order COD cash separately and include it in the expected Cahier money drop.

**Architecture:** Put the cash-drop arithmetic in a small shared TypeScript module so the client form and server action use one formula. Persist the three COD channels as numeric columns on `cash_reports`, then expose them in the Cahier audit detail, management overview, reports table, and closing receipt.

**Tech Stack:** Next.js 14 App Router, React 18, TypeScript 5.6, Supabase/Postgres, Tailwind CSS, Node test runner

**Spec:** `docs/superpowers/specs/2026-12-02-cahier-cod-cash-drop-design.md`

## Global Constraints

- Expected money drop is `Hike cash + Instashop COD + Web COD + Phone Order COD - card tips - expenses`.
- COD values never change expected card or card variance.
- Opening reports hide and store no COD amounts; shift-change and closing reports accept them.
- Existing rows with null COD values behave as zero.
- The migration is idempotent and must be applied through the Supabase SQL editor.
- Keep the current Cahier styling and page structure.

## Review Focus

- Blank COD inputs must calculate as zero and never produce `NaN`.
- More than one populated COD channel must be added exactly once.
- Tips and expenses must still be subtracted after COD is added.
- Browser-submitted calculated values must not override the server calculation.
- Old rows with null COD columns must render as AED 0.00 without breaking report pages.

---

### Task 1: Shared Cash-Drop Calculation

**Files:**
- Create: `lib/cashier-calculations.ts`
- Create: `tests/cashier-calculations.test.ts`
- Create: `tsconfig.tests.json`
- Modify: `package.json`

**Interfaces:**
- Produces: `calculateExpectedMoneyDrop(input: CashDropInput): number`
- Produces: `CashDropInput` with numeric `hikeCash`, `instashopCod`, `webCod`, `phoneOrderCod`, `cardTips`, and `expenses`.

- [ ] **Step 1: Write failing calculation tests**

Add tests named `returns the existing result when COD is zero`, `adds all COD channels before deductions`, and `handles zero and decimal values` with exact assertions for `100 - 10 - 5 = 85`, `100 + 20 + 30 + 40 - 10 - 5 = 175`, and decimal currency input.

- [ ] **Step 2: Run the focused test and verify RED**

Run: `npm test -- --test-name-pattern="COD|existing result|decimal"`
Expected: FAIL because `lib/cashier-calculations.ts` does not exist.

- [ ] **Step 3: Implement the shared function and test runner**

Create the typed pure function, configure `tsconfig.tests.json` to emit only the helper and test to `.test-dist`, and add `test`/`test:cashier` scripts that compile then run `node --test`.

- [ ] **Step 4: Run the focused tests and verify GREEN**

Run: `npm run test:cashier`
Expected: all cashier calculation tests pass.

- [ ] **Step 5: Commit**

Commit message: `Add tested cashier cash-drop calculation`.

### Task 2: Persist and Submit COD Values

**Files:**
- Create: `supabase/migrations/026_cashier_cod_channels.sql`
- Modify: `app/cashier/actions.ts`
- Modify: `app/cashier/cashier-form.tsx`
- Test: `tests/cashier-calculations.test.ts`

**Interfaces:**
- Consumes: `calculateExpectedMoneyDrop(input: CashDropInput): number` from Task 1.
- Produces: nullable numeric columns `instashop_cod`, `web_cod`, and `phone_order_cod` on `cash_reports`.
- Produces: form fields with the same snake_case names.

- [ ] **Step 1: Extend the failing test for the approved example**

Assert that Hike cash `1000`, COD channels `125`, `75`, and `50`, tips `40`, and expenses `10` yield expected money drop `1200`.

- [ ] **Step 2: Run the focused test and verify RED**

Run: `npm run test:cashier`
Expected: FAIL until the approved scenario is supported by the shared interface.

- [ ] **Step 3: Add the idempotent migration**

Add three `numeric(10,2)` nullable columns with `add column if not exists` statements inside a transaction.

- [ ] **Step 4: Add form state and inputs**

Add the three non-negative AED inputs under a clearly labeled `Cash on delivery` subsection for shift-change and closing reports. Show their combined total and reset all three after successful submission.

- [ ] **Step 5: Use the shared calculation on client and server**

Pass each field in `FormData`, read them with `moneyOrZero` in the server action, recalculate expected money drop server-side, persist each column, and include the COD breakdown in `cashierNotes` and `varianceSummary`.

- [ ] **Step 6: Run focused tests and type-check**

Run: `npm run test:cashier && npx tsc --noEmit`
Expected: tests pass and TypeScript exits 0.

- [ ] **Step 7: Commit**

Commit message: `Add COD channels to cashier reports`.

### Task 3: Receipt and Audit Reporting

**Files:**
- Modify: `app/cashier/cashier-form.tsx`
- Modify: `app/cashier/page.tsx`
- Modify: `app/(app)/overview/page.tsx`
- Modify: `app/(app)/reports/page.tsx`

**Interfaces:**
- Consumes: `instashop_cod`, `web_cod`, and `phone_order_cod` from Task 2.
- Produces: COD rows in the receipt, Cahier log details, Command Center cashier summary, and cashier report table.

- [ ] **Step 1: Add receipt fields and calculation explanation**

Show each COD channel and the COD total on the printed closing receipt. Update help text and automatic analysis so it states that COD cash is added to Hike cash before tips and expenses are deducted.

- [ ] **Step 2: Add COD values to Cahier audit details**

Render Instashop COD, Web COD, Phone Order COD, and their total for non-opening reports, treating null as zero.

- [ ] **Step 3: Add COD values to management queries and views**

Select the three columns in Overview and Reports, display a COD total in Overview, and add the three channel columns to the detailed cashier report table.

- [ ] **Step 4: Run tests and type-check**

Run: `npm test && npx tsc --noEmit`
Expected: all tests pass and TypeScript exits 0.

- [ ] **Step 5: Commit**

Commit message: `Show cashier COD in receipts and reports`.

### Task 4: Full Verification and Handoff

**Files:**
- Modify: `HANDOFF.md`

**Interfaces:**
- Consumes: the completed migration and application changes.
- Produces: current operational instructions for applying migration 026.

- [ ] **Step 1: Run the full automated checks**

Run: `npm test && npx tsc --noEmit && npx next build`
Expected: all commands exit 0.

- [ ] **Step 2: Review the final diff against the approved design**

Confirm all three channels are present in form, persistence, formula, receipt, Cahier details, Overview, and Reports; confirm opening behavior and old-row null handling.

- [ ] **Step 3: Update the operational handoff**

Document migration `026_cashier_cod_channels.sql`, its pending/applied status, the new formula, and validation results without claiming the migration is live unless verified in Supabase.

- [ ] **Step 4: Commit**

Commit message: `Update handoff for cashier COD support`.

