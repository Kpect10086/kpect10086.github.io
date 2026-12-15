const resume = document.querySelector<HTMLButtonElement>(".resume")!;
const disc = document.querySelector<HTMLAnchorElement>(".progress-disc")!;
const key = "read:" + location.pathname;
let maximum = 0;
try {
  const saved = localStorage.getItem(key);
  maximum = saved === "done" ? 1 : Number(saved) || 0;
} catch {}
if (maximum > .06 && maximum < .98 && scrollY < 30 && !location.hash) {
  const position = maximum;
  resume.textContent = "继续阅读 · " + Math.round(position * 100) + "% ↓";
  resume.hidden = false;
  resume.onclick = () => {
    resume.hidden = true;
    window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * position);
  };
}
function update() {
  const distance = document.documentElement.scrollHeight - innerHeight;
  const ratio = distance < 1 ? 1 : Math.max(0, Math.min(scrollY / distance, 1));
  maximum = Math.max(maximum, ratio);
  if (scrollY > 100) resume.hidden = true;
  disc.hidden = distance < 300 || scrollY < 120;
  disc.style.setProperty("--progress", ratio * 360 + "deg");
  disc.querySelector("span")!.textContent = Math.round(ratio * 100) + "%";
}
function save() {
  if (maximum <= .06) return;
  try { localStorage.setItem(key, maximum >= .98 ? "done" : String(maximum)); } catch {}
}
window.addEventListener("scroll", update, { passive: true });
window.addEventListener("resize", update);
window.addEventListener("pageshow", update);
window.addEventListener("pagehide", save);
document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
for (const pre of document.querySelectorAll(".prose pre")) {
  if (!navigator.clipboard) break;
  const copy = document.createElement("button");
  copy.className = "copy-code";
  copy.textContent = "复制代码";
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent || "");
      copy.textContent = "COPIED!";
    } catch { copy.textContent = "请手动复制"; }
    window.setTimeout(() => copy.textContent = "复制代码", 1600);
  };
  pre.before(copy);
}
update();
export {};
