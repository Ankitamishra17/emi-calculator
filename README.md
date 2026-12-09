# Loan EMI Calculator (React)

A small, dependency-free EMI calculator built for the Credit Samadhaan Frontend task.

**Live demo:** <add CodeSandbox / Vercel link>

## What it does
- Inputs: loan amount, annual interest rate, tenure (years or months)
- Validation: required fields, min/max ranges, errors shown after the field is touched
- Output: monthly EMI, total interest, total payment, principal vs interest split
- Bonus: month-by-month amortization schedule, reset button

## Formula
`EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)`
where `P` = principal, `r` = annual rate / 12 / 100, `n` = tenure in months.
Rate = 0% is handled separately (`P / n`) to avoid division by zero.

## Decisions
- **Zero dependencies** beyond React, so it runs anywhere with `npm install && npm run dev`.
- **Calculation is a pure function** (`calculateEMI`), separate from the UI, so it is easy to test.
- **Derived state with `useMemo`**: results are computed from inputs, never stored separately, so they can't go out of sync.
- **Inputs are kept as strings** so the user can clear a field while typing; they are converted to numbers only for validation and maths.
- **Accessibility**: labels tied to inputs, `aria-invalid`, `role="alert"` errors, `aria-live` results, visible keyboard focus.
- **Responsive**: two columns on desktop, single column under 720px.
- Amounts formatted with `Intl.NumberFormat("en-IN")`.

## Sample check
₹5,00,000 at 10.5% for 5 years gives an EMI of about ₹10,747.

## Run locally
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in /dist
```

## Project structure
```
src/
  EMICalculator.jsx   # component + calculateEMI()
  App.jsx
  main.jsx
index.html
package.json
vite.config.js
```

## With more time
Unit tests for `calculateEMI` (Vitest), prepayment option, CSV export of the schedule.
