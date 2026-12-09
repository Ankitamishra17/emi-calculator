import { useMemo, useState } from "react";

// ---------- Business rules (kept in one place so they are easy to change) ----------
const LIMITS = {
  amount: { min: 10000, max: 100000000, label: "Loan amount" },
  rate: { min: 0.1, max: 40, label: "Interest rate" },
  tenure: { min: 1, max: 360, label: "Tenure" }, // always stored in months
};

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

// ---------- Pure calculation (easy to unit test) ----------
// EMI = P * r * (1+r)^n / ((1+r)^n - 1), r = annual rate / 12 / 100
export function calculateEMI(principal, annualRate, months) {
  const r = annualRate / 12 / 100;
  if (r === 0) return principal / months;
  const f = Math.pow(1 + r, months);
  return (principal * r * f) / (f - 1);
}

function validate({ amount, rate, tenureMonths }) {
  const errors = {};
  const check = (key, value, extra = "") => {
    const { min, max, label } = LIMITS[key];
    if (value === "" || Number.isNaN(value)) errors[key] = `${label} is required`;
    else if (value < min || value > max)
      errors[key] = `${label} must be between ${min.toLocaleString("en-IN")} and ${max.toLocaleString("en-IN")}${extra}`;
  };
  check("amount", amount);
  check("rate", rate, "%");
  check("tenure", tenureMonths, " months");
  return errors;
}

// ---------- Component ----------
export default function EMICalculator() {
  const [amount, setAmount] = useState("500000");
  const [rate, setRate] = useState("10.5");
  const [tenure, setTenure] = useState("5");
  const [unit, setUnit] = useState("years"); // years | months
  const [touched, setTouched] = useState({});
  const [showSchedule, setShowSchedule] = useState(false);

  const nums = {
    amount: amount === "" ? "" : Number(amount),
    rate: rate === "" ? "" : Number(rate),
    tenureMonths: tenure === "" ? "" : Math.round(Number(tenure) * (unit === "years" ? 12 : 1)),
  };
  const errors = validate({ amount: nums.amount, rate: nums.rate, tenureMonths: nums.tenureMonths });
  const isValid = Object.keys(errors).length === 0;

  const result = useMemo(() => {
    if (!isValid) return null;
    const emi = calculateEMI(nums.amount, nums.rate, nums.tenureMonths);
    const total = emi * nums.tenureMonths;
    return { emi, total, interest: total - nums.amount };
  }, [isValid, nums.amount, nums.rate, nums.tenureMonths]);

  const schedule = useMemo(() => {
    if (!result || !showSchedule) return [];
    const r = nums.rate / 12 / 100;
    let balance = nums.amount;
    return Array.from({ length: nums.tenureMonths }, (_, i) => {
      const interest = balance * r;
      const principal = result.emi - interest;
      balance = Math.max(balance - principal, 0);
      return { month: i + 1, principal, interest, balance };
    });
  }, [result, showSchedule, nums.amount, nums.rate, nums.tenureMonths]);

  const touch = (k) => setTouched((t) => ({ ...t, [k]: true }));
  const principalPct = result ? (nums.amount / result.total) * 100 : 0;

  const reset = () => {
    setAmount("500000");
    setRate("10.5");
    setTenure("5");
    setUnit("years");
    setTouched({});
    setShowSchedule(false);
  };

  return (
    <div style={S.page}>
      <style>{css}</style>
      <main style={S.card} aria-labelledby="emi-title">
        <h1 id="emi-title" style={S.title}>Loan EMI calculator</h1>
        <p style={S.sub}>Enter your loan details to see your monthly payment and total interest.</p>

        <div className="emi-grid">
          <section aria-label="Loan details">
            <Field
              id="amount"
              label="Loan amount (₹)"
              value={amount}
              onChange={setAmount}
              onBlur={() => touch("amount")}
              error={touched.amount && errors.amount}
              step="1000"
              inputMode="numeric"
            />
            <Field
              id="rate"
              label="Interest rate (% per year)"
              value={rate}
              onChange={setRate}
              onBlur={() => touch("rate")}
              error={touched.rate && errors.rate}
              step="0.1"
              inputMode="decimal"
            />
            <div style={S.field}>
              <label htmlFor="tenure" style={S.label}>Tenure</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  id="tenure"
                  className="emi-input"
                  type="number"
                  inputMode="numeric"
                  value={tenure}
                  min="1"
                  onChange={(e) => setTenure(e.target.value)}
                  onBlur={() => touch("tenure")}
                  aria-invalid={Boolean(touched.tenure && errors.tenure)}
                  aria-describedby="tenure-err"
                  style={{ ...S.input, flex: 1, borderColor: touched.tenure && errors.tenure ? "#C0392B" : "#C9D6E4" }}
                />
                <div role="group" aria-label="Tenure unit" style={S.toggle}>
                  {["years", "months"].map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnit(u)}
                      aria-pressed={unit === u}
                      style={{ ...S.toggleBtn, ...(unit === u ? S.toggleOn : {}) }}
                    >
                      {u === "years" ? "Yr" : "Mo"}
                    </button>
                  ))}
                </div>
              </div>
              <p id="tenure-err" role="alert" style={S.error}>{touched.tenure && errors.tenure}</p>
            </div>

            <button type="button" onClick={reset} style={S.ghost}>Reset</button>
          </section>

          <section aria-live="polite" aria-label="Result" style={S.result}>
            {result ? (
              <>
                <p style={S.resLabel}>Monthly EMI</p>
                <p style={S.emi}>{inr.format(result.emi)}</p>

                <div style={S.bar} aria-hidden="true">
                  <div style={{ ...S.barPrincipal, width: `${principalPct}%` }} />
                </div>
                <div style={S.legend}>
                  <span><i style={{ ...S.dot, background: "#0B4F8A" }} /> Principal {principalPct.toFixed(0)}%</span>
                  <span><i style={{ ...S.dot, background: "#1E9E5A" }} /> Interest {(100 - principalPct).toFixed(0)}%</span>
                </div>

                <dl style={S.dl}>
                  <Row k="Principal amount" v={inr.format(nums.amount)} />
                  <Row k="Total interest" v={inr.format(result.interest)} highlight />
                  <Row k="Total payment" v={inr.format(result.total)} bold />
                </dl>
              </>
            ) : (
              <p style={{ color: "#5B6B7C", margin: 0 }}>
                Fix the highlighted fields to see your EMI.
              </p>
            )}
          </section>
        </div>

        {result && (
          <div style={{ marginTop: 24 }}>
            <button type="button" onClick={() => setShowSchedule((s) => !s)} style={S.link} aria-expanded={showSchedule}>
              {showSchedule ? "Hide" : "Show"} month-by-month schedule
            </button>
            {showSchedule && (
              <div style={S.tableWrap}>
                <table style={S.table}>
                  <thead>
                    <tr>{["Month", "Principal", "Interest", "Balance"].map((h) => <th key={h} style={S.th}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {schedule.map((row) => (
                      <tr key={row.month}>
                        <td style={S.td}>{row.month}</td>
                        <td style={S.td}>{inr.format(row.principal)}</td>
                        <td style={S.td}>{inr.format(row.interest)}</td>
                        <td style={S.td}>{inr.format(row.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function Field({ id, label, value, onChange, onBlur, error, step, inputMode }) {
  return (
    <div style={S.field}>
      <label htmlFor={id} style={S.label}>{label}</label>
      <input
        id={id}
        className="emi-input"
        type="number"
        inputMode={inputMode}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-err`}
        style={{ ...S.input, borderColor: error ? "#C0392B" : "#C9D6E4" }}
      />
      <p id={`${id}-err`} role="alert" style={S.error}>{error}</p>
    </div>
  );
}

function Row({ k, v, bold, highlight }) {
  return (
    <div style={S.row}>
      <dt style={{ color: "#5B6B7C" }}>{k}</dt>
      <dd style={{ margin: 0, fontWeight: bold ? 700 : 600, color: highlight ? "#1E9E5A" : "#0F2A43" }}>{v}</dd>
    </div>
  );
}

// ---------- Styles (inline hex, no dependencies, runs anywhere) ----------
const S = {
  page: { minHeight: "100vh", background: "#F3F7FB", padding: "32px 16px", fontFamily: "'Segoe UI', system-ui, sans-serif", color: "#0F2A43" },
  card: { maxWidth: 880, margin: "0 auto", background: "#FFFFFF", borderRadius: 16, padding: "32px 28px", boxShadow: "0 8px 30px rgba(15,42,67,0.08)" },
  title: { margin: 0, fontSize: 28, fontWeight: 700, color: "#0B4F8A" },
  sub: { margin: "6px 0 28px", color: "#5B6B7C" },
  field: { marginBottom: 14 },
  label: { display: "block", fontSize: 14, fontWeight: 600, marginBottom: 6 },
  input: { width: "100%", boxSizing: "border-box", padding: "12px 14px", fontSize: 16, borderRadius: 10, border: "1.5px solid #C9D6E4", background: "#FFFFFF", color: "#0F2A43" },
  error: { minHeight: 18, margin: "4px 0 0", fontSize: 13, color: "#C0392B" },
  toggle: { display: "flex", border: "1.5px solid #C9D6E4", borderRadius: 10, overflow: "hidden" },
  toggleBtn: { padding: "0 14px", border: "none", background: "#FFFFFF", color: "#5B6B7C", cursor: "pointer", fontWeight: 600 },
  toggleOn: { background: "#0B4F8A", color: "#FFFFFF" },
  ghost: { padding: "10px 18px", borderRadius: 10, border: "1.5px solid #0B4F8A", background: "transparent", color: "#0B4F8A", fontWeight: 600, cursor: "pointer" },
  result: { background: "#EAF2FB", borderRadius: 14, padding: 24 },
  resLabel: { margin: 0, fontSize: 14, color: "#5B6B7C" },
  emi: { margin: "4px 0 18px", fontSize: 40, fontWeight: 800, color: "#0B4F8A" },
  bar: { height: 10, borderRadius: 99, background: "#1E9E5A", overflow: "hidden" },
  barPrincipal: { height: "100%", background: "#0B4F8A", transition: "width .3s ease" },
  legend: { display: "flex", gap: 16, flexWrap: "wrap", margin: "10px 0 18px", fontSize: 13, color: "#5B6B7C" },
  dot: { display: "inline-block", width: 9, height: 9, borderRadius: 99, marginRight: 6 },
  dl: { margin: 0 },
  row: { display: "flex", justifyContent: "space-between", padding: "10px 0", borderTop: "1px solid #D3E1F0", fontSize: 15 },
  link: { background: "none", border: "none", padding: 0, color: "#0B4F8A", fontWeight: 600, cursor: "pointer", textDecoration: "underline", fontSize: 15 },
  tableWrap: { marginTop: 12, maxHeight: 320, overflow: "auto", border: "1px solid #D3E1F0", borderRadius: 10 },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 14 },
  th: { position: "sticky", top: 0, background: "#0B4F8A", color: "#FFFFFF", textAlign: "right", padding: "10px 12px" },
  td: { textAlign: "right", padding: "8px 12px", borderTop: "1px solid #E6EEF7" },
};

const css = `
  .emi-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; }
  .emi-input:focus-visible, button:focus-visible { outline: 3px solid #1E9E5A; outline-offset: 2px; }
  @media (max-width: 720px) { .emi-grid { grid-template-columns: 1fr; } }
`;
