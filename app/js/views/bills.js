// HearthBudget Bills & calendar page: monthly total, due-soon list, editable table.
import { loadPlan, savePlan, billNext, billsDueSoon, newId } from "../state.js";
import { money, longDate, monthYear, esc } from "../format.js";

export function render(root) {
  let plan = loadPlan();
  const today = new Date();

  root.innerHTML = `
  <section class="hero">
    <h1>Bills &amp; calendar</h1>
    <p class="lede">The dates the money leaves, every month. Bills due in the next seven days are
    highlighted, so next week never surprises you. Today is ${longDate(today)}.</p>
  </section>

  <section id="bills-kpis" class="kpi-band" aria-label="Bills summary"></section>

  <div class="grid-2">
    <section class="card" aria-labelledby="bills-title">
      <h2 id="bills-title">Every bill</h2>
      <p class="hint">Sorted by the day of the month it is due. Edit an amount and it is saved; the × removes a bill.</p>
      <table class="bills">
        <thead><tr><th>Bill</th><th>Due day</th><th class="amount">Amount</th><th>Next due</th><th><span class="sr-only">Remove</span></th></tr></thead>
        <tbody id="bills-body"></tbody>
      </table>
      <form class="add-form" id="add-bill-form">
        <input type="text" id="add-bill-name" placeholder="Bill name, e.g. Water" maxlength="80" required aria-label="Bill name">
        <button class="btn" type="submit">Add bill</button>
      </form>
      <p class="hint" style="margin-top:.6rem">A new bill starts at $0, due on the 15th — set its amount and day in the table.</p>
    </section>

    <section class="card" aria-labelledby="soon-title">
      <h2 id="soon-title">Due in the next 7 days</h2>
      <div id="soon-list"></div>
    </section>
  </div>`;

  function sortedBills() {
    return [...plan.bills].sort((a, b) => a.day - b.day);
  }

  function updateDerived() {
    const total = plan.bills.reduce((sum, bill) => sum + bill.amount, 0);
    const soon = billsDueSoon(plan, 7, today);
    const soonTotal = soon.reduce((sum, entry) => sum + entry.bill.amount, 0);
    const biggest = plan.bills.reduce((best, bill) => (bill.amount > (best?.amount ?? -1) ? bill : best), null);
    root.querySelector("#bills-kpis").innerHTML = `
      <div class="kpi"><div class="kpi-label">Bills each month</div><div class="kpi-value">${money(total)}</div><div class="kpi-sub">across ${plan.bills.length} bills</div></div>
      <div class="kpi"><div class="kpi-label">Due in 7 days</div><div class="kpi-value">${money(soonTotal)}</div><div class="kpi-sub">${soon.length} bill${soon.length === 1 ? "" : "s"} due in the next 7 days</div></div>
      <div class="kpi"><div class="kpi-label">Biggest single bill</div><div class="kpi-value">${biggest ? money(biggest.amount) : "$0"}</div><div class="kpi-sub">${biggest ? esc(biggest.name) : "no bills yet"}</div></div>
      <div class="kpi"><div class="kpi-label">Next bill due</div><div class="kpi-value" style="font-size:1.4rem">${soon.length ? esc(soon[0].bill.name) : "—"}</div><div class="kpi-sub">${soon.length ? `${soon[0].label} · ${money(soon[0].bill.amount)}` : "nothing in the next week"}</div></div>`;

    const list = root.querySelector("#soon-list");
    if (soon.length === 0) {
      const all = plan.bills
        .map((bill) => ({ bill, ...billNext(bill, today) }))
        .sort((a, b) => a.days - b.days);
      list.innerHTML = all.length
        ? `<p class="empty-note">Nothing is due in the next 7 days. The nearest bill is ${esc(all[0].bill.name)} — ${money(all[0].bill.amount)}, ${all[0].label} (${monthYear(all[0].date)} ${all[0].date.getDate()}).</p>`
        : `<p class="empty-note">No bills yet. Add one and it will show up here.</p>`;
    } else {
      list.innerHTML = `<ul class="row-list">${soon
        .map((entry) => `<li class="row-line"><span class="row-name">${esc(entry.bill.name)}</span><span class="due-tag">${entry.label}</span><span>${money(entry.bill.amount)}</span></li>`)
        .join("")}</ul>`;
    }
  }

  function drawTable() {
    const body = root.querySelector("#bills-body");
    body.innerHTML = sortedBills()
      .map((bill) => {
        const next = billNext(bill, today);
        return `<tr class="${next.days <= 7 ? "due-soon" : ""}">
          <td>${esc(bill.name)}</td>
          <td>${bill.day}${bill.day === 1 ? "st" : bill.day === 2 ? "nd" : bill.day === 3 ? "rd" : "th"}</td>
          <td class="amount"><input class="amount-input bill-amount" type="number" min="0" step="1" inputmode="numeric"
            data-list="bill" data-id="${bill.id}" value="${bill.amount}" aria-label="Monthly amount for ${esc(bill.name)}"></td>
          <td>${next.label}${next.days <= 7 ? ` <span class="due-tag">due soon</span>` : ""}</td>
          <td><button class="icon-btn" type="button" data-remove-bill="${bill.id}" aria-label="Remove bill ${esc(bill.name)}">×</button></td>
        </tr>`;
      })
      .join("");
    body.querySelectorAll(".amount-input").forEach((input) => {
      input.addEventListener("input", () => {
        const bill = plan.bills.find((b) => b.id === input.dataset.id);
        if (!bill) return;
        const value = Number(input.value);
        bill.amount = Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;
        savePlan(plan);
        updateDerived();
      });
    });
    body.querySelectorAll("[data-remove-bill]").forEach((button) => {
      button.addEventListener("click", () => {
        plan.bills = plan.bills.filter((b) => b.id !== button.dataset.removeBill);
        savePlan(plan);
        drawTable();
        updateDerived();
      });
    });
  }

  root.querySelector("#add-bill-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = root.querySelector("#add-bill-name").value.trim();
    if (!name) return;
    plan.bills.push({ id: newId("bill"), name, amount: 0, day: 15 });
    savePlan(plan);
    root.querySelector("#add-bill-name").value = "";
    drawTable();
    updateDerived();
  });

  drawTable();
  updateDerived();
}
