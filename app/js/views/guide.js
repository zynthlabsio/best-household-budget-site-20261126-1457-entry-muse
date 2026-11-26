// HearthBudget Guide page: the 50/30/20 rule, sinking funds, monthly routine.
import { loadRoutine, saveRoutine } from "../state.js";
import { esc } from "../format.js";

const ROUTINE_STEPS = [
  { title: "Pay yourself first", text: "On payday, move the emergency top-up before anything else — before the money has a chance to wander." },
  { title: "Check the next 7 days", text: "Open Bills & calendar and look at what is due this week, so no due date catches you short." },
  { title: "Compare groceries and eating out", text: "Put this month next to last month. A drift of $50 here is usually the whole story." },
  { title: "Sweep what is left", text: "Send the leftover to a goal — even $25 moves the date. Idle money gets spent." },
  { title: "Review one subscription", text: "Pick one: streaming, an app, the gym. Still worth it? Cancel it or keep it on purpose." },
  { title: "Check the emergency fund", text: "Run the calculator on the Savings goals page and see how many months of essentials you now cover." },
];

export function render(root) {
  let done = loadRoutine();

  root.innerHTML = `
  <section class="hero">
    <h1>The guide</h1>
    <p class="lede">Three ideas run this whole site: give every dollar a job, keep the split sane,
    and automate the boring parts.</p>
  </section>

  <div class="grid-2-even">
    <section class="card" aria-labelledby="split-title">
      <h2 id="split-title">The 50/30/20 rule, in plain words</h2>
      <ul class="guide-list">
        <li><strong>50% needs:</strong> rent, groceries, utilities, transport, insurance, the minimum debt payment.</li>
        <li><strong>30% wants:</strong> eating out, holidays, streaming, the gym — the fun that makes the plan livable.</li>
        <li><strong>20% saving and extra debt payoff:</strong> the emergency fund first, then your goals.</li>
      </ul>
      <p class="callout">A compass, not a law. Needs at 60% with saving still at 20% beats a perfect
      split that collapses in February. Get the direction right; the exact numbers can wait.</p>
    </section>

    <section class="card" aria-labelledby="sinking-title">
      <h2 id="sinking-title">Sinking funds: no surprises</h2>
      <p>Big costs that rarely arrive still need paying. List each one with its month, then divide by
      the months left: a $1,200 insurance bill due in 10 months is $120 a month, starting now.</p>
      <ul class="guide-list">
        <li>Give every sinking fund its own row in the Planner — never borrow from one fund to feed another without writing it down.</li>
        <li>When the bill lands, the money is already there. That is the whole trick.</li>
        <li>Start with the ones you know: car insurance, yearly subscriptions, holiday travel, school costs.</li>
      </ul>
      <p class="callout">A sinking fund is a goal with a deadline. Add it on the Savings goals page and let the date do the nagging.</p>
    </section>
  </div>

  <section class="card section-gap" aria-labelledby="routine-title">
    <h2 id="routine-title">The monthly routine</h2>
    <p class="hint">Fifteen minutes, once a month, on payday. Tick each step as you do it — your ticks are saved on this device.</p>
    <ul class="checklist">
      ${ROUTINE_STEPS.map((step, i) => `
        <li><label class="${done.includes(i) ? "done" : ""}">
          <input type="checkbox" data-routine="${i}" ${done.includes(i) ? "checked" : ""}>
          <span class="step-text"><strong>${esc(step.title)}</strong>${esc(step.text)}</span>
        </label></li>`).join("")}
    </ul>
    <p class="routine-status" id="routine-note"></p>
  </section>`;

  const note = root.querySelector("#routine-note");

  function updateNote() {
    const count = done.length;
    if (count >= ROUTINE_STEPS.length) {
      note.textContent = "All 6 done — the month is in good shape.";
      note.classList.add("all");
    } else {
      note.textContent = `${count} of 6 done this month`;
      note.classList.remove("all");
    }
  }

  root.querySelectorAll("[data-routine]").forEach((box) => {
    box.addEventListener("change", () => {
      const index = Number(box.dataset.routine);
      done = box.checked ? [...new Set([...done, index])] : done.filter((n) => n !== index);
      saveRoutine(done);
      box.closest("label").classList.toggle("done", box.checked);
      updateNote();
    });
  });

  updateNote();
}
