import { bindPlayer } from "./record";

const root = document.documentElement;
const theme = document.querySelector<HTMLButtonElement>("[data-theme]")!;
const matcha = document.querySelector<HTMLButtonElement>("[data-matcha]");
const dialog = document.querySelector<HTMLDialogElement>(".shortcuts")!;
const message = document.querySelector<HTMLElement>(".message")!;
const encore = document.querySelector<HTMLElement>(".encore")!;
const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')!;
const originalIcon = favicon.href;
let hideMessage = 0, hideEncore = 0, iconTimer = 0;

function badge() {
  favicon.href = "/mini-disc.svg";
  clearTimeout(iconTimer);
  iconTimer = window.setTimeout(() => favicon.href = originalIcon, 4200);
}
function say(text: string, name = "香草") {
  badge();
  message.querySelector("b")!.textContent = name;
  message.querySelector("span")!.textContent = text;
  message.hidden = false;
  clearTimeout(hideMessage);
  hideMessage = window.setTimeout(() => message.hidden = true, 4200);
}
message.querySelector("button")!.onclick = () => message.hidden = true;
function titleCard(text: string, duration = 1300) {
  badge();
  encore.classList.toggle("flip-notice", text.includes("SIDE"));
  encore.textContent = text;
  encore.hidden = false;
  clearTimeout(hideEncore);
  hideEncore = window.setTimeout(() => encore.hidden = true, duration);
}

function syncTheme() {
  const dark = root.classList.contains("side-b");
  theme.setAttribute("aria-pressed", String(dark));
  theme.querySelector("span")!.textContent = dark ? "浅色" : "深色";
  theme.setAttribute("aria-label", dark ? "切换到浅色" : "切换到深色");
  matcha?.setAttribute("aria-pressed", String(root.classList.contains("matcha")));
  for (const letter of document.querySelectorAll(".player .label span, .platter .label span")) {
    letter.textContent = dark ? "B" : "K";
  }
  const stamp = document.querySelector(".platter textPath");
  if (stamp) stamp.textContent = dark ? "DIVINE REALM" : "KPECT RECORDS";
}
function change(flag: "side-b" | "matcha") {
  const on = root.classList.toggle(flag);
  try { localStorage.setItem("kpect-" + flag, on ? "1" : "0"); } catch {}
  syncTheme();
  return on;
}
document.querySelector<HTMLElement>(".utilities")!.hidden = false;
syncTheme();
theme.onclick = () => change("side-b");
document.addEventListener("flip-record", () => {
  const dark = change("side-b");
  const disc = document.querySelector<HTMLElement>(".player .record, .turntable:not([hidden]) .record");
  if (disc && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    disc.animate([{rotate: "y 0deg"}, {rotate: "y -92deg",offset: .44}, {rotate: "y 0deg"}],
      { duration: 650, easing: "cubic-bezier(.24,.6,.28,1)" });
  }
  titleCard(dark ? "WELCOME TO THE B-SIDE." : "BACK TO SIDE A.", 1200);
});
document.querySelectorAll<HTMLButtonElement>(".player .record").forEach(bindPlayer);
if (matcha) matcha.onclick = () => say(change("matcha") ? "抹茶，少冰。" : "今天就喝到这里。", "MATCHA");

const lines = ["你一直戳这个干嘛？", "白白又在折腾什么东西……", "你是来看文章的，还是来玩唱片的？", "……你好像发现了不得了的东西。", "嘘，这里应该没人能找到的。"];
let line = Math.floor(Math.random() * lines.length);
function vanilla(text = lines[line++ % lines.length]) {
  clearTimeout(aiTimer);
  document.dispatchEvent(new Event("vanilla"));
  say(text);
}
document.addEventListener("scratch", () => vanilla("再转下去我要晕了。"));
document.querySelectorAll<HTMLButtonElement>("button.spark").forEach(star => {
  let taps = 0, last = 0, timer = 0, held = false;
  let singleTap = 0;
  star.setAttribute("aria-haspopup", "dialog");
  star.addEventListener("pointerdown", e => {
    clearTimeout(singleTap);
    if (!e.isPrimary || e.button !== 0) return;
    held = false;
    timer = window.setTimeout(() => {
      held = true;
      taps = 0;
      openReceiver();
    }, 800);
  });
  for (const event of ["pointerup", "pointercancel", "pointerleave"]) {
    star.addEventListener(event, () => clearTimeout(timer));
  }
  star.addEventListener("contextmenu", e => e.preventDefault());
  star.onclick = () => {
    if (held) { held = false; return; }
    const now = performance.now();
    taps = now - last < 1100 ? taps + 1 : 1;
    last = now;
    clearTimeout(singleTap);
    // Give a second tap time to cancel the single-tap action.
    if (taps === 1) {
      singleTap = window.setTimeout(() => {
        taps = 0;
        openReceiver();
      }, 360);
    }
    if (taps === 5) { taps = 0; vanilla(); }
  };
});
let aiTimer = 0;
document.querySelector("[data-ai]")?.addEventListener("click", () => {
  say("> VANILLA.EXE  ▋", "AI");
  clearTimeout(aiTimer);
  aiTimer = window.setTimeout(() => vanilla("我在。偷偷告诉你，唱片还有另一面。"), 750);
});

const grid = document.querySelector<HTMLButtonElement>("[data-grid]");
const blueprint = document.querySelector<HTMLElement>(".blueprint");
function measure() {
  if (!blueprint || blueprint.hidden) return;
  const headline = document.querySelector<HTMLElement>(".about h1")!;
  const width = headline.parentElement!.clientWidth;
  blueprint.textContent = width + " PX   /   12 COL   /   TYPE " + Math.round(parseFloat(getComputedStyle(headline).fontSize)) + " PX";
}
if (grid && blueprint) {
  grid.onclick = () => {
    blueprint.hidden = !blueprint.hidden;
    grid.setAttribute("aria-pressed", String(!blueprint.hidden));
    measure();
  };
  window.addEventListener("resize", measure);
}
let neonTimer = 0;
document.querySelector("[data-cyber]")?.addEventListener("click", () => {
  root.classList.add("neon");
  badge();
  clearTimeout(neonTimer);
  neonTimer = window.setTimeout(() => root.classList.remove("neon"), 3600);
});

let repeats = 0;
function replay() {
  dialog.close();
  titleCard(++repeats >= 3 ? "You really like this intro, don't you?" : "Welcome back to the Divine Realm.", 1850);
}
const logo = document.querySelector<HTMLAnchorElement>(".wordmark")!;
let logoClicks = 0, logoTimer = 0;
function resetLogo() {
  clearTimeout(logoTimer);
  logoClicks = 0;
}
logo.addEventListener("click", e => {
  // Keep keyboard navigation, middle clicks and modified clicks native.
  if (!e.detail || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) {
    resetLogo();
    return;
  }
  e.preventDefault();
  clearTimeout(logoTimer);
  if (++logoClicks === 3) {
    resetLogo();
    replay();
    return;
  }
  // Only the logo waits for the next tap. Navigating immediately drops the sequence.
  logoTimer = window.setTimeout(() => {
    resetLogo();
    if (location.pathname === "/" && !location.hash) window.scrollTo(0, 0);
    else location.assign(logo.href);
  }, 400);
});
window.addEventListener("pagehide", resetLogo);
document.addEventListener("pointerdown", e => {
  if (!logo.contains(e.target as Node)) resetLogo();
});
document.querySelector("[data-replay]")!.addEventListener("click", replay);
const receiver = document.querySelector<HTMLDialogElement>(".receiver")!;
const secret = receiver.querySelector<HTMLInputElement>("#secret-word")!;
const hint = receiver.querySelector<HTMLElement>("#secret-hint")!;
let letters = "";
function openReceiver() {
  if (receiver.open) return;
  if (dialog.open) dialog.close();
  letters = "";
  secret.value = "";
  hint.hidden = true;
  secret.removeAttribute("aria-invalid");
  receiver.showModal();
  secret.focus();
}
document.querySelector<HTMLButtonElement>("[data-help]")!.onclick = () => dialog.showModal();
dialog.querySelector<HTMLButtonElement>("[data-input]")!.onclick = openReceiver;
secret.oninput = () => {
  hint.hidden = true;
  secret.removeAttribute("aria-invalid");
};
receiver.querySelector<HTMLFormElement>(".secret-form")!.onsubmit = e => {
  e.preventDefault();
  const word = secret.value.normalize("NFKC").trim().toLowerCase();
  if (word === "404" || word === "00") {
    receiver.close();
    location.assign(word === "404" ? "/404.html" : "/track-00/");
  } else if (word === "vanilla" || word === "香草") {
    receiver.close();
    vanilla();
  } else {
    hint.hidden = false;
    secret.setAttribute("aria-invalid", "true");
    secret.focus();
    secret.select();
  }
};
document.addEventListener("keydown", e => {
  if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.repeat ||
      (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.matches("input,textarea,select")))) return;
  if (e.key === "Escape") {
    clearTimeout(aiTimer);
    message.hidden = encore.hidden = true;
    root.classList.remove("neon");
    if (blueprint && !blueprint.hidden) grid?.click();
    return;
  }
  if (receiver.open) return;
  if (e.key === "?") return dialog.open ? dialog.close() : dialog.showModal();
  if (e.key === "/") {
    e.preventDefault();
    openReceiver();
    return;
  }
  if (dialog.open) return;
  if (e.key.toLowerCase() === "d") theme.click();
  letters = /^[a-z]$/i.test(e.key) ? (letters + e.key.toUpperCase()).slice(-7) : "";
  if (letters === "VANILLA") { vanilla(); letters = ""; }
});

const title = document.title;
let away = 0;
document.addEventListener("visibilitychange", () => {
  clearTimeout(away);
  if (document.hidden) away = window.setTimeout(() => document.title = "Still listening?", 30000);
  else document.title = title;
});
function edition() {
  const sticker = document.querySelector<HTMLElement>(".edition");
  if (!sticker) return;
  const now = new Date();
  const anniversary = now.getMonth() === 11 && now.getDate() === 11 && now.getFullYear() > 2026;
  sticker.textContent = anniversary ? "ANNIV. " + (now.getFullYear() - 2026) : "LATE NIGHT SESSION";
  sticker.hidden = !anniversary && now.getHours() >= 5 && now.getHours() < 23;
}
edition();
window.addEventListener("pageshow", () => {
  edition();
  try {
    for (const flag of ["side-b", "matcha"]) root.classList.toggle(flag, localStorage.getItem("kpect-" + flag) === "1");
    document.querySelectorAll<HTMLAnchorElement>(".post-row,.track").forEach(row => {
      row.classList.toggle("finished", localStorage.getItem("read:" + row.pathname) === "done");
    });
  } catch {}
  syncTheme();
});
