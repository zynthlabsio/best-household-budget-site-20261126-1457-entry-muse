// HearthBudget router: hash routes, lazy views, document title, active nav.
const ROUTES = {
  planner: { title: "Planner — HearthBudget", load: () => import("./views/planner.js") },
  goals: { title: "Savings goals — HearthBudget", load: () => import("./views/goals.js") },
  bills: { title: "Bills & calendar — HearthBudget", load: () => import("./views/bills.js") },
  guide: { title: "The guide — HearthBudget", load: () => import("./views/guide.js") },
};

const view = document.querySelector("#view");
const navLinks = [...document.querySelectorAll(".site-nav a")];

function routeFromHash() {
  const name = window.location.hash.replace(/^#\/?/, "").split("/")[0];
  return ROUTES[name] ? name : "planner";
}

async function navigate() {
  const name = routeFromHash();
  const route = ROUTES[name];
  window.__shotReady = false;
  document.title = route.title;
  for (const link of navLinks) {
    const active = link.dataset.route === name;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  window.scrollTo(0, 0);
  try {
    const module = await route.load();
    module.render(view);
  } catch (error) {
    console.error(error);
    view.innerHTML = `<section class="card"><h1>Something went wrong</h1><p>This page could not load. Please reload and try again.</p></section>`;
  }
  requestAnimationFrame(() => {
    window.__shotReady = true;
  });
}

window.addEventListener("hashchange", navigate);
navigate();
