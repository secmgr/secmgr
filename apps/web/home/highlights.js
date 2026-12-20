export function mountHighlights({ reduce }) {
  const section = document.getElementById("highlights");
  const grid = document.getElementById("bento");
  if (!section || !grid) return;
  const tiles = Array.prototype.slice.call(grid.querySelectorAll(".bt"));
  if (!tiles.length) return;

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ease = (t) => 1 - (1 - t) ** 2.4;

  let frame = 0;
  let last = -1;

  function place() {
    const w = grid.clientWidth;
    const h = grid.clientHeight;
    tiles.forEach((tile) => {
      const cx = tile.offsetLeft + tile.offsetWidth / 2 - w / 2;
      const cy = tile.offsetTop + tile.offsetHeight / 2 - h / 2;
      tile.style.setProperty("--ox", (cx / (w / 2)).toFixed(3));
      tile.style.setProperty("--oy", (cy / (h / 2)).toFixed(3));
    });
  }

  function progress() {
    const box = grid.getBoundingClientRect();
    const vh = window.innerHeight;
    const end = Math.max(vh - box.height - 32, 72);
    const raw = (vh - box.top) / Math.max(vh - end, 1);
    return ease(clamp(raw, 0, 1));
  }

  function update() {
    frame = 0;
    const p = progress();
    if (Math.abs(p - last) < 0.0005) return;
    last = p;
    grid.style.setProperty("--p", p.toFixed(4));
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  place();

  if (reduce) {
    grid.style.setProperty("--p", "1");
    tiles.forEach((tile) => {
      tile.classList.add("is-playing");
    });
    return;
  }

  update();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("load", () => {
    place();
    schedule();
  });
  window.addEventListener("resize", () => {
    place();
    last = -1;
    schedule();
  });

  if ("IntersectionObserver" in window) {
    const play = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          en.target.classList.toggle("is-playing", en.isIntersecting);
        });
      },
      { threshold: 0.35 },
    );
    tiles.forEach((tile) => {
      play.observe(tile);
    });
  } else {
    tiles.forEach((tile) => {
      tile.classList.add("is-playing");
    });
  }
}
