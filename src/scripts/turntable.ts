import { bindRecord } from "./record";

const deck = document.querySelector<HTMLElement>(".turntable")!;
const tracks = Array.from(deck.querySelectorAll<HTMLAnchorElement>(".track"));
const toggle = document.querySelector<HTMLButtonElement>(".switch-view")!;
const list = document.querySelector<HTMLElement>(".archive-list")!;
const record = deck.querySelector<HTMLButtonElement>(".record")!;
const count = deck.querySelector("strong")!;
const announcement = deck.querySelector<HTMLElement>(".announcement")!;
const previous = deck.querySelector<HTMLButtonElement>(".prev")!;
const next = deck.querySelector<HTMLButtonElement>(".next")!;
const total = tracks.length;
let index = 0;
let angle = 0;

function setView(isList: boolean) {
  deck.hidden = isList;
  list.hidden = !isList;
  toggle.classList.toggle("list-mode", isList);
  toggle.querySelector("span")!.textContent = isList ? "唱片视图" : "列表视图";
  try { sessionStorage.setItem("kpect-list", String(isList)); } catch {}
}

function rotate(degrees: number) {
  record.style.setProperty("--angle", degrees + "deg");
}

function select(step: number) {
  const moveFocus = tracks.some(track => track === document.activeElement);
  index = (index + step + total) % total;
  angle += step * 360;
  rotate(angle);
  tracks.forEach((track, i) => {
    // Two records share one neighbour. Never render a second copy.
    let slot = i - index;
    if (total > 2 && Math.abs(slot) === total - 1) slot = -Math.sign(slot);
    track.hidden = Math.abs(slot) > 1;
    track.dataset.slot = String(slot);
    track.tabIndex = slot === 0 ? 0 : -1;
    track.setAttribute("aria-label", (slot === 0 ? "阅读" : "选中") + track.querySelector("h2")!.textContent);
  });
  count.textContent = String(index + 1).padStart(2, "0");
  if (step) {
    announcement.textContent = `第 ${index + 1} 篇，共 ${total} 篇，${tracks[index].querySelector("h2")!.textContent}`;
    if (moveFocus) tracks[index].focus({ preventScroll: true });
  }
  try { sessionStorage.setItem("kpect-track", tracks[index].pathname); } catch {}
}

if (total) {
  let asList = false;
  try {
    asList = sessionStorage.getItem("kpect-list") === "true";
    const saved = sessionStorage.getItem("kpect-track");
    index = Math.max(0, tracks.findIndex(track => track.pathname === saved));
  } catch {}
  select(0);
  setView(asList);
  toggle.hidden = false;
  toggle.addEventListener("click", () => setView(!deck.hidden));
  tracks.forEach(track => track.addEventListener("click", event => {
    if (track === tracks[index] || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    select(Number(track.dataset.slot));
  }));
}

if (total > 1) {
  previous.addEventListener("click", () => select(-1));
  next.addEventListener("click", () => select(1));
  document.addEventListener("keydown", event => {
    if (deck.hidden || document.querySelector("dialog[open]") || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.defaultPrevented) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      select(event.key === "ArrowLeft" ? -1 : 1);
    }
  });

  bindRecord(record, {
    move(delta) {
      rotate(angle + delta);
      deck.style.setProperty("--scrub", Math.max(-4, Math.min(4, delta / 12)) + "deg");
    },
    release(delta) {
      deck.style.removeProperty("--scrub");
      if (Math.abs(delta) >= 330) angle += Math.round(delta / 360) * 360;
      else if (Math.abs(delta) > 22) select(Math.sign(delta));
      rotate(angle);
    },
    click: () => select(1),
  });
} else {
  previous.hidden = next.hidden = true;
  record.disabled = true;
  record.setAttribute("aria-label", "唱片");
}
