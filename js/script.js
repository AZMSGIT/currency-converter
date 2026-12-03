/* script.js — user interface. Uses getRates / convert / pairRate from api.js */

// Currencies offered in the lists (only those present in the API answer are shown)
const CURRENCIES = {
  USD: ["US Dollar", "$"], EUR: ["Euro", "€"], GBP: ["British Pound", "£"],
  KGS: ["Kyrgyzstani Som", "с"], RUB: ["Russian Ruble", "₽"], KZT: ["Kazakhstani Tenge", "₸"],
  CNY: ["Chinese Yuan", "¥"], JPY: ["Japanese Yen", "¥"], TRY: ["Turkish Lira", "₺"],
  CHF: ["Swiss Franc", "Fr"], CAD: ["Canadian Dollar", "$"], AUD: ["Australian Dollar", "$"],
  INR: ["Indian Rupee", "₹"], KRW: ["South Korean Won", "₩"], AED: ["UAE Dirham", "د.إ"],
  UZS: ["Uzbekistani Som", "so'm"], TJS: ["Tajikistani Somoni", "SM"], UAH: ["Ukrainian Hryvnia", "₴"],
  GEL: ["Georgian Lari", "₾"], PLN: ["Polish Złoty", "zł"], SEK: ["Swedish Krona", "kr"],
  SGD: ["Singapore Dollar", "$"], SAR: ["Saudi Riyal", "﷼"], BRL: ["Brazilian Real", "R$"],
};
const HISTORY_KEY = "cc_history";
const MAX_HISTORY = 5;

const $ = (id) => document.getElementById(id);
const el = { amount: $("amount"), from: $("from"), to: $("to"), hint: $("hint") || $("amount-hint"), swap: $("swap") };
let state = { rates: null, updated: null };
let historyTimer = null;
let lastText = ""; // text for the Copy button, e.g. "100 USD = 8,746.4728 KGS"

/* ---------- helpers ---------- */
const nf = (n, min, max) => n.toLocaleString("en-US", { minimumFractionDigits: min, maximumFractionDigits: max });
const fmtRate = (r) => nf(r, 4, r < 0.1 ? 6 : 4);
const fmtOut = (n) => (n !== 0 && Math.abs(n) < 1 ? nf(n, 2, 6) : nf(n, 2, 4));
const fmtIn = (n) => nf(n, 0, 6);

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show"), 2200);
}

/** Parse what the user typed. Returns {value} or {error}. */
function parseAmount(raw) {
  const s = raw.trim().replace(/\s/g, "").replace(",", ".");
  if (s === "") return { error: "Enter an amount to convert." };
  if (!/^-?\d*\.?\d+$|^-?\d+\.$/.test(s)) return { error: "Use digits only, for example 150.50." };
  const v = Number(s);
  if (v < 0) return { error: "The amount can't be negative." };
  if (v === 0) return { error: "Enter an amount greater than 0." };
  if (v > 1e12) return { error: "That amount is too large." };
  return { value: v };
}

/* ---------- history (localStorage) ---------- */
function loadHistory() {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY));
    // keep only well-formed entries in case the stored data was edited
    return Array.isArray(list) ? list.filter((h) => h && typeof h.from === "string" && typeof h.to === "string" && Number.isFinite(h.amount) && Number.isFinite(h.result) && Number.isFinite(h.rate)).slice(0, MAX_HISTORY) : [];
  } catch { return []; }
}
function saveHistory(list) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list)); } catch { /* ignore */ }
}
function addHistory(entry) {
  const list = loadHistory();
  const last = list[0];
  // skip duplicates: same pair and amount as the newest entry
  if (last && last.from === entry.from && last.to === entry.to && last.amount === entry.amount) return;
  list.unshift(entry);
  saveHistory(list.slice(0, MAX_HISTORY));
  renderHistory();
}
function renderHistory() {
  const list = loadHistory();
  const ul = $("history");
  ul.replaceChildren();
  list.forEach((h) => {
    const li = document.createElement("li");
    const main = document.createElement("b");
    main.textContent = `${fmtIn(h.amount)} ${h.from} → ${fmtOut(h.result)} ${h.to}`;
    const rate = document.createElement("span");
    rate.textContent = `rate ${fmtRate(h.rate)}`;
    li.append(main, rate);
    ul.append(li);
  });
  $("empty").hidden = list.length > 0;
  $("clear").disabled = list.length === 0;
}

/* ---------- rendering ---------- */
function updateSelectLabels() {
  for (const side of ["from", "to"]) {
    const code = el[side].value;
    $(side + "-code").textContent = code;
    $(side + "-name").textContent = CURRENCIES[code][0];
    $(side + "-badge").textContent = code.slice(0, 2);
  }
  $("symbol").textContent = CURRENCIES[el.from.value][1];
}

function render(animate = false) {
  if (!state.rates) return;
  updateSelectLabels();
  const from = el.from.value, to = el.to.value;
  const parsed = parseAmount(el.amount.value);
  el.hint.textContent = parsed.error || "";
  clearTimeout(historyTimer);
  if (parsed.error) { $("result-body").hidden = true; return; }

  const result = convert(parsed.value, from, to, state.rates);
  const rate = pairRate(from, to, state.rates);
  const back = pairRate(to, from, state.rates);
  if (result === null) {
    el.hint.textContent = "No rate is available for this currency pair.";
    $("result-body").hidden = true;
    return;
  }
  $("result-body").hidden = false;
  lastText = `${fmtIn(parsed.value)} ${from} = ${fmtOut(result)} ${to}`;
  $("eq").textContent = `${fmtIn(parsed.value)} ${from} =`;
  $("out").textContent = fmtOut(result);
  $("out-code").textContent = to;
  $("rate-a").textContent = `1 ${from} = ${fmtRate(rate)} ${to}`;
  $("rate-b").textContent = `1 ${to} = ${fmtRate(back)} ${from}`;
  if (animate) {
    $("result-body").classList.remove("pop");
    void $("result-body").offsetWidth; // restart the CSS animation
    $("result-body").classList.add("pop");
  }
  // save to history only after the user stops typing for 1.2 s
  historyTimer = setTimeout(() => addHistory({ from, to, amount: parsed.value, result, rate, time: Date.now() }), 1200);
}

function showUpdated(info) {
  const when = info.updated.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
  $("updated").textContent = `Rates last updated by the provider: ${when}` + (info.stale ? " (saved copy)" : "");
}

/* ---------- loading rates ---------- */
async function loadRates(force = false) {
  $("alert").hidden = true;
  $("loading").hidden = false;
  $("result-body").hidden = true;
  try {
    const info = await getRates(force);
    state = { rates: info.rates, updated: info.updated };
    fillSelects();
    showUpdated(info);
    if (info.stale) {
      showError("Can't reach the rate service. Showing saved rates.");
    } else if (force) {
      toast("Rates updated");
    }
    render(true);
  } catch (err) {
    showError("Couldn't load exchange rates. Check your connection and try again.");
  } finally {
    $("loading").hidden = true;
  }
}
function showError(msg) {
  $("alert-text").textContent = msg;
  $("alert").hidden = false;
}

/** Fill both selects once, only with currencies the API really returned. */
function fillSelects() {
  if (el.from.options.length) return;
  const codes = Object.keys(CURRENCIES).filter((c) => state.rates[c] > 0);
  for (const sel of [el.from, el.to]) {
    for (const c of codes) sel.add(new Option(`${c} — ${CURRENCIES[c][0]}`, c));
  }
  el.from.value = "USD";
  el.to.value = "KGS";
}

/* ---------- copy result ---------- */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text); // modern API (needs https or localhost)
    return true;
  } catch {
    // fallback for older browsers: copy from a hidden textarea
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { /* ignore */ }
    ta.remove();
    return ok;
  }
}
$("copy").addEventListener("click", async () => {
  if (!lastText) return;
  const ok = await copyText(lastText);
  toast(ok ? `Copied: ${lastText}` : "Couldn't copy. Please select the text manually.");
  if (ok) {
    $("copy").textContent = "Copied ✓";
    setTimeout(() => ($("copy").textContent = "Copy result"), 1500);
  }
});

/* ---------- events ---------- */
el.amount.addEventListener("input", () => render());
el.from.addEventListener("change", () => render(true));
el.to.addEventListener("change", () => render(true));
el.swap.addEventListener("click", () => {
  if (!state.rates) return;
  [el.from.value, el.to.value] = [el.to.value, el.from.value]; // amount stays the same
  el.swap.classList.toggle("spin");
  render(true);
  toast(`Swapped: ${el.from.value} → ${el.to.value}`);
});
$("refresh").addEventListener("click", () => loadRates(true));
$("retry").addEventListener("click", () => loadRates(true));
$("clear").addEventListener("click", () => {
  saveHistory([]);
  renderHistory();
  toast("History cleared");
});

renderHistory();
loadRates();
