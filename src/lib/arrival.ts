// Begin only when the destination room has mounted, including lazy deep links.
// One non-interactive wash reveals the actual page and its controls together.
export function runArrival() {
  const page = document.documentElement;
  if (page.dataset.arrive !== "1") return;
  const sky = document.getElementById("academy-sky");
  const finish = () => page.removeAttribute("data-arrive");
  if (!sky?.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finish();
    return;
  }
  page.dataset.arrive = "opening";
  const light = sky.animate(
    [
      { opacity: 1, "--academy-clearing": "-24%" },
      { opacity: 0.47, "--academy-clearing": "17%", offset: 0.36 },
      { opacity: 0, "--academy-clearing": "103%" },
    ],
    { duration: 850, easing: "cubic-bezier(.22,.61,.36,1)", fill: "both" },
  );
  light.finished.then(() => { finish(); light.cancel(); }, finish);
}
