/* APIx dashboard. Reads the open tier at /public. Every panel renders on its
   own, so one failing panel cannot empty the page. */
const $ = id => document.getElementById(id);
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const inr = v => v == null ? "—" : "₹" + Math.round(v).toLocaleString("en-IN");
const num = v => v == null ? "—" : Number(v).toLocaleString("en-IN");
const signed = (v, d = 1) => v == null ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d) + "%";
const bytes = n => n >= 1048576 ? (n / 1048576).toFixed(2) + " MB" : n >= 1024 ? (n / 1024).toFixed(1) + " KB" : num(n) + " bytes";
const day = s => new Date(s + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const ahead = w => w === 1 ? "1 day" : w + " days";
const move = v => Math.abs(v) < .05 ? "flat" : v > 0 ? "up" : "down";
const CITY = { DEL: "Delhi", BOM: "Mumbai", BLR: "Bengaluru", CCU: "Kolkata", HYD: "Hyderabad", MAA: "Chennai" };
const cities = code => code.split("-").map(c => CITY[c] || c).join(" to ");

const state = { freq: "daily", data: null, route: "ALL", cell: null };
const plots = {};
function plot(id) {
  const el = $(id);
  if (typeof echarts === "undefined" || !el.clientWidth) return null;   // hidden views draw when shown
  return plots[id] ||= echarts.init(el);
}

/* ---------------------------------------------------------------- router -- */
const VIEWS = ["index", "leadtime", "basket", "quality", "api", "about"];
function show(v) {
  if (!VIEWS.includes(v)) v = "index";
  VIEWS.forEach(x => { $("v-" + x).hidden = x !== v; });
  document.querySelectorAll("#tabs button").forEach(b =>
    b.setAttribute("aria-current", b.dataset.v === v ? "page" : "false"));
  document.querySelector('#tabs [aria-current="page"]').scrollIntoView({ inline: "center", block: "nearest" });
  history.replaceState(null, "", "#" + v);
  window.scrollTo(0, 0);
  drawSized();
}
$("tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) show(b.dataset.v); });
window.addEventListener("hashchange", () => show(location.hash.slice(1)));
let rz;
window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => {
  Object.values(plots).forEach(p => p.resize()); drawSized(); }, 130); });

function guarded(name, fn) { try { fn(); } catch (e) { console.error("APIx: " + name, e); } }
/* Panels that need a real width, so they draw when their view is visible. */
function drawSized() {
  const d = state.data; if (!d) return;
  guarded("main", () => renderMain(d));
  guarded("hist", () => renderHist(d));
  guarded("curve", () => renderCurve(d.lead_time));
}

/* -------------------------------------------------------------- overview -- */
function fact(id, value, note) {
  $(id).innerHTML = `${value}<small>${note}</small>`;
}
function renderHero(d) {
  const t = d.latest; if (!t) return;
  const s = d.series, first = s[0], prev = s[s.length - 2];
  const at = r => r.observation_date || r.period_start;
  $("asof").textContent = day(d.observation_date);
  $("hero-val").textContent = t.apix.toFixed(2);
  $("hero-chg").textContent = t.change_pct == null ? "Base period"
    : `${t.change_pct > 0 ? "▲" : "▼"} ${Math.abs(t.change_pct).toFixed(1)}% since ${prev && /^\d{4}-\d\d-\d\d$/.test(at(prev)) ? day(at(prev)) : "the period before"}`;
  const gap = t.apix - 100;
  $("hero-say").textContent = `The six-route basket costs ${Math.abs(gap).toFixed(1)}% ${gap < 0 ? "less" : "more"} than in the base period`
    + (first && /^\d{4}-\d\d-\d\d$/.test(at(first)) ? `, ${day(at(first))}, which is set to 100.` : ", which is set to 100.");
  fact("g-cov", Math.round(t.coverage * 100) + "%", t.n_observed != null ? `${t.n_observed} of ${t.n_expected} cells` : `${t.n_days} days averaged`);
  fact("g-grade", t.confidence, t.confidence === "A" ? "Two portals agree" : t.confidence === "B" ? "Complete, one source" : "Coverage below 70%, provisional");
  if (d.spread.n) {
    fact("g-fares", num(d.spread.n), `${d.carriers.length} carriers`);
    fact("g-med", inr(d.spread.median), `${inr(d.spread.min)} to ${inr(d.spread.max)}`);
  }
}

/* Cities sit at their real longitude and latitude. `bend` keeps two routes
   that share a corridor apart. */
const POS = { DEL: [77.1, 28.6], BOM: [72.9, 19.1], BLR: [77.7, 13.2], CCU: [88.4, 22.6], HYD: [78.4, 17.2], MAA: [80.2, 13.0] };
const BEND = { "DEL-BLR": 34, "MAA-DEL": 46, "DEL-BOM": 26, "DEL-CCU": -34, "BOM-BLR": -26, "BLR-HYD": 0 };
const LABEL = { DEL: [0, -20, "middle"], BOM: [-4, 32, "middle"], BLR: [-14, 30, "middle"], CCU: [0, 34, "middle"], HYD: [18, 5, "start"], MAA: [18, 14, "start"] };
const xy = c => [60 + (POS[c][0] - 72.9) * 25.2, 48 + (28.6 - POS[c][1]) * 25.6];
function renderNetwork(d) {
  const rows = d.routes.filter(r => r.route_index != null).sort((a, b) => a.route_index - b.route_index);
  const kind = v => ({ up: "dear", down: "cheap", flat: "same" })[move(v)];
  $("net-note").textContent = `Each route has its own index. The base is 100. Red costs more than the base, green costs less.`;
  const legs = rows.map(r => {
    const [a, b] = r.route_code.split("-"), [x1, y1] = xy(a), [x2, y2] = xy(b), k = BEND[r.route_code] || 0;
    const len = Math.hypot(x2 - x1, y2 - y1), q = `M${x1} ${y1}Q${(x1 + x2) / 2 - (y2 - y1) / len * k * 2} ${(y1 + y2) / 2 + (x2 - x1) / len * k * 2} ${x2} ${y2}`;
    return `<path class="leg ${kind(r.route_index - 100)}" data-r="${r.route_code}" d="${q}"/><path class="hit" data-r="${r.route_code}" d="${q}"/>`;
  }).join("");
  $("map").innerHTML = legs + Object.keys(POS).map(c => {
    const [x, y] = xy(c), [dx, dy, an] = LABEL[c];
    return `<circle cx="${x}" cy="${y}" r="9" fill="${css("--beam")}" stroke="${css("--ink")}" stroke-width="4"/>
      <text x="${x + dx}" y="${y + dy}" text-anchor="${an}">${CITY[c]} <tspan class="code">${c}</tspan></text>`;
  }).join("");
  $("rlist").innerHTML = rows.map(r => {
    const v = r.route_index - 100;
    return `<li><button data-r="${r.route_code}"><b>${cities(r.route_code)}</b><span class="ix">${r.route_index.toFixed(1)}</span>
      <span class="pc ${move(v)}">${v > 0 ? "▲" : "▼"} ${signed(v)}</span></button></li>`;
  }).join("");
}
function lit(code) {
  const n = $("net");
  code ? n.setAttribute("data-on", code) : n.removeAttribute("data-on");
  n.querySelectorAll(".leg, .rlist button").forEach(e => e.classList.toggle("on", e.dataset.r === code));
}
["pointerover", "focusin"].forEach(ev => $("net").addEventListener(ev, e => lit(e.target.closest("[data-r]")?.dataset.r)));
["pointerleave", "focusout"].forEach(ev => $("net").addEventListener(ev, () => lit()));
$("net").addEventListener("click", e => {
  const r = e.target.closest("[data-r]"); if (r) { pickRoute(r.dataset.r); show("leadtime"); }
});

const FONT = { fontFamily: '"B612", sans-serif' };
const axis = () => ({ axisLine: { show: false }, axisTick: { show: false },
  axisLabel: { color: css("--text-3"), fontSize: 12, ...FONT }, splitLine: { lineStyle: { color: css("--edge-soft") } } });
const tip = () => ({ backgroundColor: css("--ink"), borderWidth: 0, textStyle: { color: "#fff", fontSize: 13, ...FONT } });
function rebase(rows) {
  const b = rows.length && rows[0][1];
  return b ? rows.map(p => [p[0], 100 * p[1] / b]) : [];
}
// A null between two points breaks the line, so days with no fares are never drawn as measured.
function gaps(rows, maxDays) {
  return rows.flatMap((p, i) => {
    const a = i && +new Date(rows[i - 1][0]), b = +new Date(p[0]);
    return i && b - a > maxDays * 864e5 ? [[(a + b) / 2, null], p] : [p];
  });
}
function renderMain(d) {
  const p = plot("p-main"); if (!p) return;
  const mo = state.mospi?.available ? state.mospi.observations.map(o => [o.period + "-15", o.index]) : [];
  // Measured and generated values are separate series with separate names, so
  // nobody can read one as the other.
  const live = d.source_class === "LIVE";
  const pairs = rows => rebase(rows.filter(r => r.apix != null).map(r => [r.period_start || r.observation_date, r.apix]));
  // The two periods do not overlap, so they sit side by side on one scale.
  const official = rebase(mo), gen = pairs(live ? d.context_series : d.series), own = live ? gaps(pairs(d.series), { weekly: 7, monthly: 31 }[d.frequency] || 1) : [];
  const ys = [...official, ...gen, ...own].map(r => r[1]).filter(v => v != null), lo = Math.floor(Math.min(...ys) / 10) * 10, hi = Math.ceil(Math.max(...ys) / 10) * 10;
  const narrow = p.getWidth() < 640, split = narrow ? "48%" : "43%", x = i => ({ type: "time", gridIndex: i, splitNumber: narrow ? 2 : 4, ...axis(), splitLine: { show: false },
    axisLabel: { ...axis().axisLabel, hideOverlap: true, formatter: v => new Date(v).toLocaleDateString("en-GB", i ? { day: "numeric", month: "short" } : { month: "short", year: "numeric" }) } });
  const head = (text, left, color) => ({ text, left, top: 4, textStyle: { color, fontSize: 14, fontWeight: 700, ...FONT } });
  p.setOption({
    animationDuration: 500, textStyle: FONT,
    title: [head(narrow ? "Official" : "Official figure, once a month", 48, css("--official")), head(narrow ? "APIx" : "APIx, every collection day", split, css("--ink"))],
    legend: { top: 4, right: 16, icon: "rect", itemWidth: 18, itemHeight: 4, data: narrow ? [] : ["Measured", "Generated by a model"], textStyle: { color: css("--text-2"), fontSize: 13, ...FONT } },
    tooltip: { trigger: "axis", valueFormatter: v => v == null ? "—" : Number(v).toFixed(2), ...tip() },
    grid: [{ left: 48, width: narrow ? "24%" : "34%", top: 40, bottom: 32 }, { left: split, right: 28, top: 40, bottom: 32 }],
    xAxis: [x(0), x(1)],
    yAxis: [0, 1].map(i => ({ type: "value", gridIndex: i, min: lo, max: hi, ...axis(), axisLabel: { ...axis().axisLabel, show: !i } })),
    series: [
      { name: "Official", type: "line", step: "end", data: official, color: css("--official"), lineStyle: { width: 2.5 }, symbolSize: 7, symbol: "circle" },
      { name: "Generated by a model", type: "line", xAxisIndex: 1, yAxisIndex: 1, showSymbol: false, data: gen, color: "#8A949D", lineStyle: { width: 1.5, type: "dashed" } },
      { name: "Measured", type: "line", xAxisIndex: 1, yAxisIndex: 1, data: own, lineStyle: { width: narrow ? 2 : 4, color: css("--ink") }, symbol: "circle", symbolSize: narrow ? 6 : 12,
        itemStyle: { color: css("--beam"), borderColor: css("--ink"), borderWidth: narrow ? 1.5 : 3 }, z: 5 },
    ],
  }, true);
}

/* ---------------------------------------------------------- when to book -- */
function chosen(lt) {
  const r = lt.by_route.find(x => x.route_code === state.route);
  return r ? { name: cities(r.route_code), pts: r.points } : { name: "All six routes", pts: lt.curve };
}
const ends = pts => { const p = pts.filter(x => x.median != null).sort((a, b) => a.median - b.median); return [p[0], p[p.length - 1]]; };
function pickRoute(code) { state.route = code; guarded("leadtime", () => renderLead(state.data.lead_time)); }

function renderLead(lt) {
  if (!lt?.available) { $("lt-say").textContent = "No booking curve for this day yet."; return; }
  $("routes").innerHTML = ["ALL", ...lt.by_route.map(r => r.route_code)].map(c =>
    `<button data-r="${c}" aria-pressed="${c === state.route}">${c === "ALL" ? "All routes" : c}</button>`).join("");
  const c = chosen(lt), [lo, hi] = ends(c.pts), top = Math.max(...c.pts.map(p => p.median || 0));
  $("lt-title").textContent = `${c.name}: cheapest ${ahead(lo.window_days)} before departure`;
  $("lt-say").textContent = `${ahead(hi.window_days)} before departure costs ${(100 * (hi.median / lo.median - 1)).toFixed(0)}% more than ${ahead(lo.window_days)} before.`;
  $("lt-bars").innerHTML = [...c.pts].sort((a, b) => b.window_days - a.window_days).map(p =>
    `<li class="${p === lo ? "best" : ""}"><span>${ahead(p.window_days)}</span><span class="b" style="width:${100 * (p.median || 0) / top}%"></span><span>${inr(p.median)}</span></li>`).join("");
  $("t-lead").innerHTML = lt.by_route.map(r => { const [a, b] = ends(r.points);
    return `<tr><td><strong>${cities(r.route_code)}</strong></td><td>${ahead(a.window_days)} before</td><td class="num">${inr(a.median)}</td>
      <td class="num">${inr(b.median)} at ${ahead(b.window_days)}</td><td class="num">${(100 * (b.median / a.median - 1)).toFixed(0)}%</td></tr>`; }).join("");
  renderCurve(lt);
}
$("routes").addEventListener("click", e => {
  const c = e.target.closest("button")?.dataset.r; if (!c) return;
  pickRoute(c); $("routes").querySelector(`[data-r="${c}"]`).focus();
});
function renderCurve(lt) {
  const el = $("curve"), W = el.clientWidth, H = el.clientHeight; if (!lt?.available || !W) return;
  const all = lt.by_route.flatMap(r => r.points.map(p => p.median)).filter(Boolean);
  const lo = Math.floor(Math.min(...all) / 2000) * 2000, hi = Math.ceil(Math.max(...all) / 2000) * 2000;
  const L = 58, R = 34, T = 26, B = 46, days = lt.curve.map(c => c.window_days), far = Math.max(...days);
  const x = w => L + (W - L - R) * (far - w) / (far - 1), y = v => T + (H - T - B) * (hi - v) / (hi - lo);
  const line = pts => pts.filter(p => p.median != null).sort((a, b) => b.window_days - a.window_days).map((p, i) => (i ? "L" : "M") + x(p.window_days).toFixed(1) + " " + y(p.median).toFixed(1)).join("");
  const c = chosen(lt), [min] = ends(c.pts); let g = "";
  for (let v = lo; v <= hi; v += 4000) g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 10}" y="${y(v) + 4}" text-anchor="end">₹${v / 1000}k</text>`;
  g += days.map(w => `<text x="${x(w)}" y="${H - 18}" text-anchor="middle">${w === far || W > 560 && w === 1 ? ahead(w) : w}</text>`).join("");
  g += lt.by_route.filter(r => r.route_code !== state.route).map(r => `<path d="${line(r.points)}"/>`).join("") + `<path class="on" d="${line(c.pts)}"/>`;
  const [, max] = ends(c.pts);
  g += c.pts.filter(p => p.median != null).map(p => `<circle class="${p === min ? "min" : "pt"}" cx="${x(p.window_days)}" cy="${y(p.median)}" r="${p === min ? 10 : 6}"/>
    <text class="v" ${W < 560 && p !== min && p !== max ? "hidden" : ""} x="${x(p.window_days)}" y="${y(p.median) + (p === min ? 32 : -16)}" text-anchor="${p.window_days === 1 ? "end" : p.window_days === far ? "start" : "middle"}">${inr(p.median)}</text>`).join("");
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${c.name}: median fare by days before departure. The bars beside it hold the same figures.">${g}</svg>`;
}

/* ----------------------------------------------------------------- fares -- */
const RAMP = [[255, 246, 214], [255, 214, 74], [240, 154, 26], [184, 71, 26]];
function shade(k) {
  const i = Math.min(2, Math.floor(k * 3)), f = k * 3 - i;
  return `rgb(${RAMP[i].map((v, j) => Math.round(v + (RAMP[i + 1][j] - v) * f)).join(",")})`;
}
function renderFares(d) {
  const cells = d.cells; if (!cells.length) return;
  const routes = [...new Set(cells.map(c => c.route_code))], wins = [...new Set(cells.map(c => c.window_days))].sort((a, b) => b - a);
  const vals = cells.map(c => c.median_fare).filter(v => v != null), lo = Math.min(...vals), hi = Math.max(...vals);
  $("sc-lo").textContent = inr(lo); $("sc-hi").textContent = inr(hi);
  state.cell ||= { route: routes.includes("DEL-BOM") ? "DEL-BOM" : routes[0], win: wins[Math.floor(wins.length / 2)] };
  $("fares").innerHTML = `<thead><tr><th scope="col">Route</th>${wins.map(w => `<th scope="col">${ahead(w)} before</th>`).join("")}</tr></thead><tbody>` + routes.map(r => {
    const row = cells.filter(c => c.route_code === r), best = Math.min(...row.map(c => c.median_fare ?? Infinity));
    return `<tr><th scope="row"><b>${r}</b>${cities(r)}</th>` + wins.map(w => {
      const c = row.find(z => z.window_days === w), v = c?.median_fare, k = v == null ? 0 : (v - lo) / (hi - lo || 1);
      return `<td><button data-r="${r}" data-w="${w}" class="${k > .85 ? "dk" : ""}" style="background:${v == null ? css("--surface-2") : shade(k)}">${v == null ? c?.status || "—" : inr(v)}${v === best ? "<small>Lowest</small>" : ""}</button></td>`;
    }).join("") + "</tr>"; }).join("") + "</tbody>";
  markCell();
}
function markCell() {
  document.querySelectorAll("#fares button").forEach(b =>
    b.setAttribute("aria-pressed", String(b.dataset.r === state.cell.route && +b.dataset.w === state.cell.win)));
}
$("fares").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  state.cell = { route: b.dataset.r, win: +b.dataset.w }; markCell(); openTrail();
  if (matchMedia("(max-width: 1100px)").matches) $("trail").scrollIntoView({ block: "start" });
});

async function openTrail() {
  const { route, win } = state.cell, d = state.data, el = $("trail");
  let L; el.firstChild || (el.innerHTML = "<p>Loading the record…</p>");
  try { L = await getJSON(`/public/lineage/${d.observation_date}/${route}/${win}?source_class=${d.source_class}`); }
  catch (err) { el.innerHTML = `<h3>${cities(route)}</h3><p>No stored record for this price: ${err.message}</p>`; return; }
  if (state.cell.route !== route || state.cell.win !== win) return;   // a later click won
  const g = L.gold || {}, raw = L.bronze.find(b => b.payload_sha256) || L.bronze[0];
  const fares = L.silver.filter(f => f.total_fare != null), sorted = fares.sort((a, b) => a.total_fare - b.total_fare),
    sample = [...new Set([0, .25, .5, .75, 1].map(q => sorted[Math.round(q * (sorted.length - 1))]).filter(Boolean))];
  el.innerHTML = `<h3>${cities(route)}, ${ahead(win)} before</h3><p>${day(d.observation_date)}${d.source_class === "LIVE" ? "" : ", generated data"}</p><ol>
    <li><h4>Published price</h4><p class="v">${inr(g.median_fare)}</p>
      <p>The median of ${num(L.used_in_median)} fares. ${L.flagged ? `${L.flagged} were flagged as unusual and kept.` : "None were flagged as unusual."}</p></li>
    <li><h4>Fares read from the page</h4><p class="v">${num(L.silver_count)} rows</p>
      <table><thead><tr><th>Carrier</th><th class="num">Base</th><th class="num">Tax</th><th class="num">Total</th></tr></thead><tbody>
      ${sample.map(f => `<tr><td>${f.carrier || "—"}</td><td class="num">${inr(f.base_fare)}</td><td class="num">${inr(f.taxes)}</td><td class="num">${inr(f.total_fare)}</td></tr>`).join("")}</tbody></table>
      <p style="margin-top:8px">${sample.length} fares shown, from the lowest to the highest.</p></li>
    <li><h4>Stored page</h4>${raw ? `<p class="v">${bytes(raw.payload_bytes)}</p>
      <p>From ${raw.source_id}, ${(raw.fetched_at_utc || "").slice(0, 16).replace("T", " ")} UTC. Saved before anything read it.${L.attempts > 1 ? ` ${L.attempts} attempts are on record.` : ""}</p>
      ${raw.payload_sha256 ? `<div class="hashbox">SHA-256<br>${raw.payload_sha256}</div>` : ""}` : `<p class="v">None</p>`}</li></ol>`;
}
function renderComposition(c) {
  if (!c?.available) { $("comp-note").textContent = c?.reason || "This source does not split the fare."; $("comp").innerHTML = ""; return; }
  $("comp-note").textContent = `Taxes and fees are ${c.tax_share_pct}% of the average fare.`;
  const top = Math.max(...c.by_route.map(r => r.total));
  $("comp").innerHTML = c.by_route.map(r => `<li><span>${r.route_code}</span><span class="t"><i style="width:${100 * r.base_fare / top}%"></i><i style="width:${100 * (r.taxes + r.fees) / top}%"></i></span><span>${inr(r.total)}</span></li>`).join("");
}

/* --------------------------------------------------------------- quality -- */
function renderQuality(d) {
  const n = Object.fromEntries(d.status_mix.map(r => [r.status, r.n]));
  document.querySelectorAll("#t-status [data-s]").forEach(td => { td.textContent = num(n[td.dataset.s] || 0); });
  const s = d.spread;
  if (s?.n) $("dist-note").textContent = `${num(s.n)} fares, from ${inr(s.min)} to ${inr(s.max)}. A few very dear fares pull the mean to ${inr(s.mean)}. The median is ${inr(s.median)}.`;
  $("t-out").innerHTML = d.outliers?.length ? d.outliers.slice(0, 14).map(r =>
    `<tr><td><strong>${r.route_code}</strong></td><td>${r.window_days}</td><td>${r.carrier || "—"}</td><td class="num">${inr(r.total_fare)}</td><td class="num">${r.outlier_score?.toFixed(2) ?? "—"}</td></tr>`).join("")
    : `<tr><td colspan="5">No fares flagged.</td></tr>`;
}
function renderHist(d) {
  const p = plot("p-hist"), h = d.histogram, m = d.spread?.median; if (!p || !h.length) return;
  const mi = h.findIndex(b => m >= b.from && m < b.to);
  p.setOption({
    animationDuration: 400, textStyle: FONT, grid: { left: 56, right: 20, top: 34, bottom: 34 },
    tooltip: { trigger: "axis", ...tip(), formatter: a => { const b = h[a[0].dataIndex]; return `${inr(b.from)} to ${inr(b.to)}<br>${num(b.count)} fares`; } },
    xAxis: { type: "category", data: h.map(b => "₹" + Math.round(b.from / 1000) + "k"), ...axis() },
    yAxis: { type: "value", ...axis() },
    series: [{ type: "bar", barCategoryGap: "12%", data: h.map((b, i) => ({ value: b.count, itemStyle: { color: css(i === mi ? "--beam" : "--ink") } })),
      markLine: mi < 0 ? undefined : { silent: true, symbol: "none", lineStyle: { color: css("--ink"), type: "dashed", width: 1.5 },
        label: { formatter: `Median ${inr(m)}`, color: css("--ink"), fontSize: 13, fontWeight: 700, ...FONT }, data: [{ xAxis: mi }] } }],
  }, true);
}
function renderSources(c, date) {
  if (!c) return;
  $("src-title").textContent = `${c.permitted} of ${c.total} sources were cleared on ${day(date)}`;
  $("rail").innerHTML = c.sources.map(s => { const ok = s.verdict === "PERMITTED";
    return `<div><b>${s.name}<span class="chip ${ok ? "c-ok" : "c-no"}">${ok ? "Permitted" : s.verdict[0] + s.verdict.slice(1).toLowerCase()}</span></b>
      <p>${s.reason}${s.sha256 && s.sha256 !== "-" ? `. Hash ${s.sha256.slice(0, 16)}` : ""}</p></div>`; }).join("");
}

/* ------------------------------------------------------------------ load -- */
async function getJSON(path) {
  const r = await fetch(path, { cache: "no-store", credentials: "same-origin" });
  if (!r.ok) throw new Error(path + " returned " + r.status);
  return r.json();
}
function warn(msg) { $("alert").hidden = !msg; if (msg) $("alert").innerHTML = msg; }

async function load() {
  let d;
  try {
    [d, state.mospi] = await Promise.all([getJSON(`/public/overview?freq=${state.freq}`), getJSON("/public/mospi").catch(() => null)]);
  } catch (err) {
    warn(`<strong>The API does not answer.</strong> Start it with <code>python -m webapp.run</code> and reload.`);
    return;
  }
  state.data = d;
  warn(d.using_generated_history ? `<strong>You see the generated series.</strong> No measured day is indexed yet, so every figure comes from the documented model, not from an observed fare.` : null);
  guarded("hero", () => renderHero(d));
  guarded("network", () => renderNetwork(d));
  guarded("leadtime", () => renderLead(d.lead_time));
  guarded("fares", () => renderFares(d));
  guarded("composition", () => renderComposition(d.composition));
  guarded("quality", () => renderQuality(d));
  drawSized();
  if (state.cell) openTrail();
  // The check that applies is the one from the day the fares were collected.
  if (d.observation_date) getJSON(`/public/compliance/report?on=${d.observation_date}`).then(c => renderSources(c, d.observation_date)).catch(() => {});
  $("api-sample").innerHTML = `<b>GET /public/apix/latest</b>\n\n` + JSON.stringify({ available: !!d.latest, source_class: d.source_class, ...d.latest }, null, 2);
}
$("api-curl").innerHTML = `# open, no key\ncurl <b>${location.origin}/public/apix/latest</b>\n\n# with a key\ncurl -H "<b>Authorization: Bearer</b> apix_live_..." \\\n     ${location.origin}/v1/apix/latest`;
$("freq").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  state.freq = b.dataset.f;
  document.querySelectorAll("#freq button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  await load();
});

show(location.hash.slice(1) || "index");
load();
