// Use the signed angle across the ±180° seam so reversing a drag unwinds it.
export function bindRecord(record: HTMLButtonElement, handlers: {
  move: (degrees: number) => void;
  release: (degrees: number) => void;
  click: () => void;
}) {
  let pointer: number | undefined;
  let last = 0, delta = 0, cx = 0, cy = 0;
  let dragged = false, distance = 0, started = 0;
  const bearing = (e: PointerEvent) => Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI;
  record.addEventListener("pointerdown", e => {
    if (e.button !== 0 || pointer !== undefined) return;
    const rect = record.getBoundingClientRect();
    cx = rect.left + rect.width / 2;
    cy = rect.top + rect.height / 2;
    dragged = false;
    delta = distance = 0;
    last = bearing(e);
    started = performance.now();
    record.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
  });
  record.addEventListener("pointermove", e => {
    if (pointer !== e.pointerId || Math.hypot(e.clientX - cx, e.clientY - cy) < 15) return;
    const current = bearing(e);
    const change = (current - last + 540) % 360 - 180;
    last = current;
    if (Math.abs(change) > 100) return;
    distance += Math.abs(change);
    delta += change;
    if (distance > 6) dragged = true;
    if (dragged) {
      record.classList.add("dragging");
      handlers.move(delta);
    }
  });
  function end(e: PointerEvent) {
    if (e.pointerId !== pointer) return;
    pointer = undefined;
    record.classList.remove("dragging");
    if (!dragged) return;
    const amount = e.type === "pointerup" ? delta : 0;
    handlers.release(amount);
    if (Math.abs(amount) >= 330) document.dispatchEvent(new Event("flip-record"));
    else if (distance > 165 && performance.now() - started < 1100) document.dispatchEvent(new Event("scratch"));
  }
  record.addEventListener("pointerup", end);
  record.addEventListener("lostpointercapture", end);
  record.addEventListener("pointercancel", end);
  record.addEventListener("click", e => {
    if (dragged && e.detail) return;
    handlers.click();
  });
}

export function bindPlayer(record: HTMLButtonElement) {
  const label = record.querySelector<HTMLElement>(".label")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let angle = 0, velocity = 0, goal = 0, frame = 0, last = 0;
  let presses = 0, previous = 0;
  function draw() {
    label.style.transform = "rotate(" + (angle - 13) + "deg)";
    record.style.setProperty("--glint", angle * .45 + "deg");
  }
  function tick(now: number) {
    const dt = Math.min(50, now - last);
    last = now;
    velocity += (goal - velocity) * (1 - Math.exp(-dt / (goal ? 170 : 280)));
    angle += velocity * dt;
    draw();
    frame = Math.abs(velocity) > .001 || goal ? requestAnimationFrame(tick) : 0;
  }
  function play(value: boolean) {
    goal = value && !reduced.matches ? .112 : 0;
    record.setAttribute("aria-pressed", String(!!goal));
    record.setAttribute("aria-label", goal ? "停止唱片" : "旋转唱片");
    if (reduced.matches) {
      velocity = 0;
      angle = value ? angle + 45 : 0;
      draw();
    } else if (!frame && (goal || velocity)) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  reduced.addEventListener("change", () => play(false));
  let start = 0;
  bindRecord(record, {
    move(delta) {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = velocity = 0;
      }
      label.style.transform = "rotate(" + (start + delta - 13) + "deg)";
      record.style.setProperty("--glint", (start + delta) * .45 + "deg");
    },
    release(delta) {
      angle = start + delta;
      if (Math.abs(delta) >= 330) play(false);
      else if (goal) play(true);
      else if (!reduced.matches) {
        velocity = Math.min(.15, Math.max(-.15, delta / 750));
        play(false);
      }
      draw();
    },
    click() {
      const now = performance.now();
      presses = now - previous < 500 ? presses + 1 : 1;
      previous = now;
      if (presses === 3) {
        presses = 0;
        play(false);
        document.dispatchEvent(new Event("flip-record"));
      } else play(!goal);
    }
  });
  record.addEventListener("pointerdown", () => { start = angle; });
  document.addEventListener("vanilla", () => play(false));
}
