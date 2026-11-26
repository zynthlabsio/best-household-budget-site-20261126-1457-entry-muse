// HearthBudget plan data: the example household, localStorage, and the math
// every page shares (totals, the 50/30/20 split, goal dates, bill due dates).
export const STORAGE_KEY = "hearthbudget-v1";
export const ROUTINE_KEY = "hearthbudget-routine-v1";

let counter = 0;
export function newId(prefix) {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

/** The starter household, with the exact figures the site ships with. */
export function examplePlan() {
  return {
    income: [
      { id: "inc-alex", name: "Alex's salary", amount: 4600 },
      { id: "inc-sam", name: "Sam's salary", amount: 1850 },
      { id: "inc-side", name: "Side income", amount: 150 },
    ],
    expenses: [
      { id: "exp-rent", name: "Rent", amount: 1850, kind: "need" },
      { id: "exp-childcare", name: "Childcare", amount: 620, kind: "need" },
      { id: "exp-groceries", name: "Groceries", amount: 786, kind: "need" },
      { id: "exp-transport", name: "Transport & fuel", amount: 356, kind: "need" },
      { id: "exp-insurance", name: "Insurance", amount: 268, kind: "need" },
      { id: "exp-utilities", name: "Utilities", amount: 214, kind: "need" },
      { id: "exp-debt", name: "Debt minimum", amount: 190, kind: "need" },
      { id: "exp-health", name: "Health & pharmacy", amount: 145, kind: "need" },
      { id: "exp-eating", name: "Eating out", amount: 236, kind: "want" },
      { id: "exp-shopping", name: "Shopping", amount: 172, kind: "want" },
      { id: "exp-holiday", name: "Holiday fund", amount: 150, kind: "want" },
      { id: "exp-gym", name: "Gym", amount: 58, kind: "want" },
      { id: "exp-streaming", name: "Streaming & apps", amount: 44, kind: "want" },
      { id: "exp-emergency", name: "Emergency fund", amount: 400, kind: "save" },
      { id: "exp-retirement", name: "Retirement top-up", amount: 300, kind: "save" },
    ],
    goals: [
      { id: "goal-emergency", name: "Emergency fund", target: 15000, saved: 6200, monthly: 400 },
      { id: "goal-house", name: "House deposit", target: 40000, saved: 8500, monthly: 300 },
      { id: "goal-holiday", name: "Family holiday", target: 3600, saved: 900, monthly: 150 },
    ],
    bills: [
      { id: "bill-rent", name: "Rent", amount: 1850, day: 1 },
      { id: "bill-insurance", name: "Insurance", amount: 268, day: 3 },
      { id: "bill-childcare", name: "Childcare", amount: 620, day: 5 },
      { id: "bill-phone", name: "Phone", amount: 84, day: 9 },
      { id: "bill-electricity", name: "Electricity", amount: 118, day: 14 },
      { id: "bill-water", name: "Water", amount: 46, day: 14 },
      { id: "bill-streaming", name: "Streaming & apps", amount: 44, day: 17 },
      { id: "bill-internet", name: "Internet", amount: 60, day: 21 },
      { id: "bill-gym", name: "Gym", amount: 58, day: 25 },
    ],
  };
}

function saneNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function sanePlan(raw) {
  if (!raw || typeof raw !== "object") return examplePlan();
  const clean = (rows, kinds) =>
    Array.isArray(rows)
      ? rows
          .filter((r) => r && typeof r.name === "string" && r.name.trim())
          .map((r) => ({
            id: typeof r.id === "string" ? r.id : newId("row"),
            name: r.name.trim().slice(0, 80),
            amount: saneNumber(r.amount),
            ...(kinds ? { kind: kinds.includes(r.kind) ? r.kind : "want" } : {}),
            ...(typeof r.day !== "undefined" ? { day: Math.min(28, Math.max(1, Math.round(Number(r.day)) || 15)) } : {}),
            ...(typeof r.target !== "undefined" ? { target: saneNumber(r.target), saved: saneNumber(r.saved), monthly: saneNumber(r.monthly) } : {}),
          }))
      : [];
  return {
    income: clean(raw.income),
    expenses: clean(raw.expenses, ["need", "want", "save"]),
    goals: clean(raw.goals),
    bills: clean(raw.bills),
  };
}

export function loadPlan() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return examplePlan();
    return sanePlan(JSON.parse(raw));
  } catch {
    return examplePlan();
  }
}

export function savePlan(plan) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
  } catch {
    // Private mode or a full store: the page still works for this visit.
  }
}

export function resetPlan() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore: the example below is loaded either way.
  }
  return examplePlan();
}

/** Shared totals: income, spending by kind, what is left, savings rate. */
export function computeTotals(plan) {
  const income = plan.income.reduce((sum, row) => sum + row.amount, 0);
  const byKind = { need: 0, want: 0, save: 0 };
  let out = 0;
  for (const row of plan.expenses) {
    out += row.amount;
    if (byKind[row.kind] !== undefined) byKind[row.kind] += row.amount;
  }
  const left = income - out;
  const saving = byKind.save + Math.max(left, 0);
  const share = (part) => (income > 0 ? (part / income) * 100 : 0);
  return {
    income,
    out,
    need: byKind.need,
    want: byKind.want,
    save: byKind.save,
    left,
    saving,
    savingsRate: share(saving),
    needsPct: share(byKind.need),
    wantsPct: share(byKind.want),
    savingPct: share(saving),
    billsTotal: plan.bills.reduce((sum, bill) => sum + bill.amount, 0),
  };
}

/** Months from now until a goal lands at its current monthly amount. */
export function goalEta(goal, now = new Date()) {
  const remaining = goal.target - goal.saved;
  if (remaining <= 0) return { status: "reached", months: 0, date: null };
  if (!goal.monthly || goal.monthly <= 0) return { status: "no-rate", months: null, date: null };
  const months = Math.ceil(remaining / goal.monthly);
  const date = new Date(now.getFullYear(), now.getMonth() + months, 1);
  return { status: "dated", months, date };
}

/** The next calendar date a bill falls due, and how many days away it is. */
export function billNext(bill, today = new Date()) {
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let due = new Date(today.getFullYear(), today.getMonth(), bill.day);
  if (due < startOfToday) due = new Date(today.getFullYear(), today.getMonth() + 1, bill.day);
  const days = Math.round((due - startOfToday) / 86400000);
  const label = days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
  return { date: due, days, label };
}

/** Bills due within the next `windowDays` days, soonest first. */
export function billsDueSoon(plan, windowDays = 7, today = new Date()) {
  return plan.bills
    .map((bill) => ({ bill, ...billNext(bill, today) }))
    .filter((entry) => entry.days <= windowDays)
    .sort((a, b) => a.days - b.days);
}

/** Monthly routine checklist state, kept under its own storage key. */
export function loadRoutine() {
  try {
    const raw = JSON.parse(localStorage.getItem(ROUTINE_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((n) => Number.isInteger(n)) : [];
  } catch {
    return [];
  }
}

export function saveRoutine(done) {
  try {
    localStorage.setItem(ROUTINE_KEY, JSON.stringify(done));
  } catch {
    // Ignore: the checklist still works for this visit.
  }
}
