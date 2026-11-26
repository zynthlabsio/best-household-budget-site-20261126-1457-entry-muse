// HearthBudget canvas charts: the spending donut and the goals projection line.
import { money } from "./format.js";

/** Donut of spending slices, with the monthly total written in the middle. */
export function drawDonut(canvas, slices, centerText) {
  const ctx = canvas.getContext("2d");
  const size = canvas.width;
  const cx = size / 2;
  const cy = size / 2;
  const outer = size / 2 - 6;
  const inner = outer * 0.62;
  ctx.clearRect(0, 0, size, size);
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  if (total <= 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, outer, 0, Math.PI * 2);
    ctx.fillStyle = "#efe6d4";
    ctx.fill();
  } else {
    let angle = -Math.PI / 2;
    for (const slice of slices) {
      const sweep = (slice.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, outer, angle, angle + sweep);
      ctx.closePath();
      ctx.fillStyle = slice.color;
      ctx.fill();
      angle += sweep;
    }
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(cx, cy, inner, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.fillStyle = "#2b2118";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "700 22px 'Iowan Old Style', Palatino, Georgia, serif";
  ctx.fillText(centerText, cx, cy - 8);
  ctx.fillStyle = "#6f5d4b";
  ctx.font = "13px 'Avenir Next', 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("a month", cx, cy + 16);
}

/** 36-month projection: combined goal balance against the combined target. */
export function drawProjection(canvas, balances, target, finalLabel) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const padL = 58;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  ctx.clearRect(0, 0, w, h);
  const maxValue = Math.max(target, ...balances) * 1.08;
  const x = (i) => padL + (i / (balances.length - 1)) * (w - padL - padR);
  const y = (v) => padT + (1 - v / maxValue) * (h - padT - padB);

  ctx.strokeStyle = "#e3d7c3";
  ctx.fillStyle = "#6f5d4b";
  ctx.font = "12px 'Avenir Next', 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let step = 0; step <= 4; step += 1) {
    const value = (maxValue / 4) * step;
    ctx.beginPath();
    ctx.moveTo(padL, y(value));
    ctx.lineTo(w - padR, y(value));
    ctx.stroke();
    ctx.fillText(money(value), padL - 8, y(value));
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let month = 0; month <= 36; month += 6) {
    ctx.fillText(month === 0 ? "now" : `+${month} mo`, x(month), h - padB + 8);
  }

  // Dashed target line.
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = "#a34a24";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padL, y(target));
  ctx.lineTo(w - padR, y(target));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#a34a24";
  ctx.textAlign = "right";
  ctx.fillText(`target ${money(target)}`, w - padR, y(target) - 10);

  // Balance curve.
  ctx.strokeStyle = "#3e7c4f";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  balances.forEach((value, i) => {
    if (i === 0) ctx.moveTo(x(i), y(value));
    else ctx.lineTo(x(i), y(value));
  });
  ctx.stroke();
  const lastX = x(balances.length - 1);
  const lastY = y(balances[balances.length - 1]);
  ctx.fillStyle = "#3e7c4f";
  ctx.beginPath();
  ctx.arc(lastX, lastY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2b2118";
  ctx.font = "700 13px 'Avenir Next', 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.fillText(finalLabel, Math.min(lastX - 8, w - padR), lastY - 8);
}

/** Balance each month for 36 months at an annual rate, from a starting pot. */
export function projectBalances(start, monthly, annualRatePct) {
  const monthlyRate = annualRatePct / 100 / 12;
  const out = [];
  let balance = start;
  out.push(balance);
  for (let month = 1; month <= 36; month += 1) {
    balance = balance * (1 + monthlyRate) + monthly;
    out.push(balance);
  }
  return out;
}
