// HearthBudget Planner page: hero, KPI band, editable money rows, donut, 50/30/20.
import { loadPlan, savePlan, resetPlan, computeTotals, newId } from "../state.js";
import { money, pct, esc } from "../format.js";
import { drawDonut } from "../charts.js";

const SLICE_COLORS = [
  "#a34a24", "#cf8a1d", "#3e7c4f", "#7a5c3e", "#c96f4a",
  "#5b7d6e", "#b3372a", "#8a6d9b", "#4a7a96", "#d9a441",
  "#6b8e4e", "#a34a6e", "#3f6d8e", "#c2a24d", "#7e6b8f",
];

const KIND_LABEL = { need: "Need", want: "Want", save: "Saving", income: "Income" };

function rowHtml(row, list) {
  return `<li class="row-line" data-row="${row.id}">
    <span class="row-name">${esc(row.name)}</span>
    ${list === "expense" ? `<span class="kind-badge ${row.kind}">${KIND_LABEL[row.kind]}</span>` : `<span class="kind-badge income">Income</span>`}
    <input class="amount-input" type="number" min="0" step="1" inputmode="numeric"
      data-list="${list}" data-id="${row.id}" value="${row.amount}" aria-label="Monthly amount for ${esc(row.name)}">
    <button class="icon-btn" type="button" data-remove="${list}:${row.id}" aria-label="Remove ${esc(row.name)}">×</button>
  </li>`;
}

function checkRowHtml(label, actual, target) {
  const diff = actual - target;
  const verdict = Math.abs(diff) <= 0.5 ? "on target" : diff > 0 ? "over" : "under";
  const fillClass = verdict === "over" ? "over" : verdict === "under" ? "under" : "";
  const width = Math.min(actual, 100);
  return `<div class="check-row">
    <div class="check-head"><span>${label}</span><span class="check-pct">${pct(actual)} <span class="verdict ${verdict}">${verdict}</span></span></div>
    <div class="check-track" role="img" aria-label="${label}: ${pct(actual)} of income, target ${target} percent">
      <div class="check-fill ${fillClass}" style="width:${width}%"></div>
      <span class="check-target" style="left:${target}%"></span>
    </div>
    <div class="check-meta"><span>Target ${target}%</span><span>${actual > target ? pct(actual - target) + " over" : actual < target ? pct(target - actual) + " under" : "Right on the line"}</span></div>
  </div>`;
}

export function render(root) {
  let plan = loadPlan();

  root.innerHTML = `
  <section class="hero">
    <h1>Know where the money goes <span class="accent-word">before</span> the month does.</h1>
    <p class="lede">One page for the whole budget: what comes in, what goes out, what is left, and
    whether the split fits the 50/30/20 rule. Change any figure and every page follows — and it is
    saved on this device.</p>
    <div class="badge-row">
      <span class="badge">✓ Saved on this device</span>
      <span class="badge neutral">No account, no uploads</span>
    </div>
  </section>

  <section id="kpi-band" class="kpi-band" aria-label="Budget summary"></section>

  <div class="grid-2">
    <section class="card" aria-labelledby="money-title">
      <h2 id="money-title">Money in &amp; out</h2>
      <p class="hint">Type a new figure and the whole site recalculates. The × removes a row.</p>
      <h3>Money in</h3>
      <ul class="row-list" id="income-rows"></ul>
      <h3 style="margin-top:1rem">Money out</h3>
      <ul class="row-list" id="expense-rows"></ul>
      <form class="add-form" id="add-row-form">
        <input type="text" id="add-name" placeholder="New row name, e.g. Bus pass" maxlength="80" required aria-label="Row name">
        <select id="add-kind" aria-label="Row kind">
          <option value="need">Need</option>
          <option value="want">Want</option>
          <option value="save">Saving</option>
          <option value="income">Income</option>
        </select>
        <button class="btn" type="submit">Add row</button>
      </form>
      <div class="panel-foot">
        <span class="total-line">Total out <span id="out-total"></span> a month</span>
        <button class="btn ghost small" type="button" id="reset-example">Reset example</button>
      </div>
    </section>

    <div class="stack">
      <section class="card" aria-labelledby="donut-title">
        <h2 id="donut-title">Where it goes</h2>
        <div class="donut-wrap">
          <canvas id="donut" width="210" height="210" role="img" aria-label="Donut chart of monthly spending by row"></canvas>
          <ul class="legend" id="donut-legend"></ul>
        </div>
      </section>

      <section class="card" aria-labelledby="check-title">
        <h2 id="check-title">The 50/30/20 check</h2>
        <p class="hint">Needs, wants and saving as a share of what comes in. Saving counts what you
        set aside plus what is left over.</p>
        <div id="check-rows"></div>
        <p class="check-note" id="check-note"></p>
      </section>
    </div>
  </div>`;

  const kpiBand = root.querySelector("#kpi-band");

  function updateDerived() {
    const t = computeTotals(plan);
    kpiBand.innerHTML = `
      <div class="kpi"><div class="kpi-label">Money in</div><div class="kpi-value">${money(t.income)}</div><div class="kpi-sub">per month, after tax</div></div>
      <div class="kpi"><div class="kpi-label">Money out</div><div class="kpi-value">${money(t.out)}</div><div class="kpi-sub">Needs ${money(t.need)} · Wants ${money(t.want)} · Saving ${money(t.save)}</div></div>
      <div class="kpi"><div class="kpi-label">Left to assign</div><div class="kpi-value ${t.left < 0 ? "warn" : "good"}">${money(t.left)}</div><div class="kpi-sub">give this a job: a goal, or extra debt payoff</div></div>
      <div class="kpi"><div class="kpi-label">Savings rate</div><div class="kpi-value">${pct(t.savingsRate)}</div><div class="kpi-sub">of income saved, counting what is left</div></div>`;
    root.querySelector("#out-total").textContent = money(t.out);

    const slices = plan.expenses
      .filter((row) => row.amount > 0)
      .map((row, i) => ({ label: row.name, value: row.amount, color: SLICE_COLORS[i % SLICE_COLORS.length] }));
    drawDonut(root.querySelector("#donut"), slices, money(t.out));
    root.querySelector("#donut-legend").innerHTML = slices
      .map((s) => `<li><span class="swatch" style="background:${s.color}"></span>${esc(s.label)}<span class="legend-amount">${money(s.value)} · ${pct((s.value / t.out) * 100)}</span></li>`)
      .join("");

    root.querySelector("#check-rows").innerHTML =
      checkRowHtml("Needs", t.needsPct, 50) +
      checkRowHtml("Wants", t.wantsPct, 30) +
      checkRowHtml("Saving", t.savingPct, 20);
    root.querySelector("#check-note").textContent =
      t.needsPct > 55
        ? `Needs are running hot at ${pct(t.needsPct)} of income — usually rent or childcare. The Guide shows how to rebalance without pretending the rent is a want.`
        : `This plan sits close to the classic split, and the trend is what matters: keep needs steady, and let the savings line climb a little each month.`;
  }

  function drawRows() {
    root.querySelector("#income-rows").innerHTML = plan.income.map((row) => rowHtml(row, "income")).join("");
    root.querySelector("#expense-rows").innerHTML = plan.expenses.map((row) => rowHtml(row, "expense")).join("");
  }

  function bindRowEvents() {
    root.querySelectorAll(".amount-input").forEach((input) => {
      input.addEventListener("input", () => {
        const list = input.dataset.list;
        const row = plan[list].find((r) => r.id === input.dataset.id);
        if (!row) return;
        const value = Number(input.value);
        row.amount = Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;
        savePlan(plan);
        updateDerived();
      });
    });
    root.querySelectorAll("[data-remove]").forEach((button) => {
      button.addEventListener("click", () => {
        const [list, id] = button.dataset.remove.split(":");
        plan[list] = plan[list].filter((r) => r.id !== id);
        savePlan(plan);
        drawRows();
        bindRowEvents();
        updateDerived();
      });
    });
  }

  root.querySelector("#add-row-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = root.querySelector("#add-name").value.trim();
    const kind = root.querySelector("#add-kind").value;
    if (!name) return;
    const row = { id: newId(kind === "income" ? "inc" : "exp"), name, amount: 0 };
    if (kind === "income") {
      plan.income.push(row);
    } else {
      row.kind = kind;
      plan.expenses.push(row);
    }
    savePlan(plan);
    root.querySelector("#add-name").value = "";
    drawRows();
    bindRowEvents();
    updateDerived();
  });

  root.querySelector("#reset-example").addEventListener("click", () => {
    plan = resetPlan();
    drawRows();
    bindRowEvents();
    updateDerived();
  });

  drawRows();
  bindRowEvents();
  updateDerived();
}
