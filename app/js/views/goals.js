// HearthBudget Savings goals page: goal cards, 36-month projection, emergency fund.
import { loadPlan, savePlan, computeTotals, goalEta, newId } from "../state.js";
import { money, digits, pct, monthYear, esc } from "../format.js";
import { drawProjection, projectBalances } from "../charts.js";

function etaText(goal, now) {
  const eta = goalEta(goal, now);
  if (eta.status === "reached") return { text: "reached", reached: true };
  if (eta.status === "no-rate") return { text: "set a monthly amount to get a date", reached: false };
  return {
    text: `${eta.months} month${eta.months === 1 ? "" : "s"} away — ${monthYear(eta.date)}`,
    reached: false,
  };
}

export function render(root) {
  let plan = loadPlan();
  const now = new Date();

  root.innerHTML = `
  <section class="hero">
    <h1>Savings goals</h1>
    <p class="lede">A goal without a date is just a wish. Every goal here has a target, what is saved
    so far, and the month it lands at today&rsquo;s monthly amount — change the amount and the date moves.</p>
  </section>

  <div class="grid-2">
    <div>
      <div id="goal-list"></div>
      <section class="card" aria-labelledby="add-goal-title">
        <h2 id="add-goal-title">Add a goal</h2>
        <form class="add-form" id="add-goal-form" style="border-top:none;margin-top:0;padding-top:0">
          <input type="text" id="add-goal-name" placeholder="Goal name, e.g. New car" maxlength="80" required aria-label="Goal name">
          <button class="btn" type="submit">Add goal</button>
        </form>
        <p class="hint" style="margin-top:.6rem">A new goal starts at a $5,000 target, $0 saved, and $100 a month — edit it below once it is listed.</p>
      </section>
    </div>

    <div class="stack">
      <section class="card" aria-labelledby="projection-title">
        <h2 id="projection-title">All goals, projected</h2>
        <p class="hint">Combined balance over the next 36 months, with interest. The dashed line is
        the combined target of all goals.</p>
        <canvas id="projection" width="520" height="260" role="img" aria-label="Line chart of combined goal balances over 36 months"></canvas>
        <div class="slider-row">
          <label for="rate-slider">Interest</label>
          <input type="range" id="rate-slider" min="0" max="8" step="0.5" value="3" aria-label="Annual interest rate in percent">
          <span class="slider-value" id="rate-value">3% a year</span>
        </div>
        <p class="hint" id="projection-note"></p>
      </section>

      <section class="card" aria-labelledby="emergency-title">
        <h2 id="emergency-title">Emergency fund calculator</h2>
        <p class="hint">A fund should cover the essentials — currently <strong id="needs-monthly"></strong>
        a month from the Planner&rsquo;s need rows — for a few bad months.</p>
        <div class="month-picks" role="group" aria-label="Months of essentials to cover">
          <button type="button" data-months="3" aria-pressed="false">3 months</button>
          <button type="button" data-months="6" aria-pressed="true">6 months</button>
          <button type="button" data-months="9" aria-pressed="false">9 months</button>
        </div>
        <div id="emergency-result" style="margin-top:.9rem"></div>
      </section>
    </div>
  </div>`;

  const goalList = root.querySelector("#goal-list");
  let rate = 3;
  let coverMonths = 6;

  function drawGoalCards() {
    goalList.innerHTML = plan.goals
      .map((goal) => {
        const done = goal.target > 0 ? Math.min(100, (goal.saved / goal.target) * 100) : 0;
        const eta = etaText(goal, now);
        return `<article class="card goal-card" data-goal="${goal.id}">
          <div class="goal-head">
            <h3>${esc(goal.name)}</h3>
            <button class="icon-btn" type="button" data-remove-goal="${goal.id}" aria-label="Remove goal ${esc(goal.name)}">×</button>
          </div>
          <div class="goal-amounts"><strong>${money(goal.saved)}</strong> of ${money(goal.target)} · ${pct(done)}</div>
          <div class="progress-track"><div class="progress-fill" style="width:${done}%"></div></div>
          <div class="goal-controls">
            <label>Monthly <input class="amount-input" type="number" min="0" step="1" inputmode="numeric"
              data-goal-monthly="${goal.id}" value="${goal.monthly}" aria-label="Monthly amount for ${esc(goal.name)}"></label>
            <span class="goal-eta ${eta.reached ? "reached" : ""}" data-goal-eta="${goal.id}">${esc(eta.text)}</span>
          </div>
        </article>`;
      })
      .join("");
    goalList.querySelectorAll("[data-remove-goal]").forEach((button) => {
      button.addEventListener("click", () => {
        plan.goals = plan.goals.filter((g) => g.id !== button.dataset.removeGoal);
        savePlan(plan);
        drawGoalCards();
        bindGoalInputs();
        updateDerived();
      });
    });
  }

  function bindGoalInputs() {
    goalList.querySelectorAll("[data-goal-monthly]").forEach((input) => {
      input.addEventListener("input", () => {
        const goal = plan.goals.find((g) => g.id === input.dataset.goalMonthly);
        if (!goal) return;
        const value = Number(input.value);
        goal.monthly = Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;
        savePlan(plan);
        updateDerived();
      });
    });
  }

  function updateDerived() {
    // Goal dates.
    for (const goal of plan.goals) {
      const eta = etaText(goal, now);
      const el = goalList.querySelector(`[data-goal-eta="${goal.id}"]`);
      if (el) {
        el.textContent = eta.text;
        el.classList.toggle("reached", eta.reached);
      }
    }
    // Projection.
    const savedTotal = plan.goals.reduce((sum, g) => sum + g.saved, 0);
    const monthlyTotal = plan.goals.reduce((sum, g) => sum + g.monthly, 0);
    const targetTotal = plan.goals.reduce((sum, g) => sum + g.target, 0);
    const balances = projectBalances(savedTotal, monthlyTotal, rate);
    const finalBalance = balances[balances.length - 1];
    drawProjection(root.querySelector("#projection"), balances, targetTotal, money(finalBalance));
    const gap = targetTotal - finalBalance;
    root.querySelector("#projection-note").textContent =
      `Putting in ${money(monthlyTotal)} a month across ${plan.goals.length} goal${plan.goals.length === 1 ? "" : "s"} ` +
      `at ${rate}% grows the combined pot to about ${money(finalBalance)} in 36 months — ` +
      (gap > 0
        ? `${money(gap)} short of the ${money(targetTotal)} combined target.`
        : `${money(-gap)} past the ${money(targetTotal)} combined target.`);
    // Emergency fund.
    const totals = computeTotals(plan);
    const needs = totals.need;
    root.querySelector("#needs-monthly").textContent = money(needs);
    const emergencyGoal = plan.goals.find((g) => /emergency/i.test(g.name));
    const have = emergencyGoal ? emergencyGoal.saved : 0;
    const monthly = emergencyGoal ? emergencyGoal.monthly : 0;
    const target = needs * coverMonths;
    const short = Math.max(target - have, 0);
    const monthsToClose = short > 0 && monthly > 0 ? Math.ceil(short / monthly) : null;
    const covered = target > 0 ? (have / target) * 100 : 0;
    root.querySelector("#emergency-result").innerHTML = `
      <p><strong>${money(target)}</strong> would cover ${coverMonths} months of essentials.</p>
      <p>You already have <strong>${money(have)}</strong> in the emergency fund goal — ${pct(covered)} of the way there.</p>
      <p>${short <= 0
        ? "The fund already covers it. Nice work — keep the habit going."
        : monthsToClose
          ? `Still to save: <strong>${money(short)}</strong>, about <strong>${monthsToClose} month${monthsToClose === 1 ? "" : "s"}</strong> at the current ${money(monthly)} a month.`
          : `Still to save: <strong>${money(short)}</strong>. Set a monthly amount on the emergency fund goal to see how long it takes.`}</p>`;
  }

  root.querySelector("#rate-slider").addEventListener("input", (event) => {
    rate = Number(event.target.value);
    root.querySelector("#rate-value").textContent = `${rate}% a year`;
    updateDerived();
  });

  root.querySelectorAll("[data-months]").forEach((button) => {
    button.addEventListener("click", () => {
      coverMonths = Number(button.dataset.months);
      root.querySelectorAll("[data-months]").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      updateDerived();
    });
  });

  root.querySelector("#add-goal-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = root.querySelector("#add-goal-name").value.trim();
    if (!name) return;
    plan.goals.push({ id: newId("goal"), name, target: 5000, saved: 0, monthly: 100 });
    savePlan(plan);
    root.querySelector("#add-goal-name").value = "";
    drawGoalCards();
    bindGoalInputs();
    updateDerived();
  });

  drawGoalCards();
  bindGoalInputs();
  updateDerived();
}
