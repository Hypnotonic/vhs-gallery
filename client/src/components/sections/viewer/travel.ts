/**
 * Grows the television out of a small screen on the page, or puts it back.
 * The transform lays the big screen exactly over the small one.
 */
export async function travel(
  { tv, screen, faded }: { tv: Element; screen: Element; faded: Element[] },
  origin: Element | null,
  back: boolean,
) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const from = (origin ?? screen).getBoundingClientRect();
  const big = screen.getBoundingClientRect();
  const box = tv.getBoundingClientRect();
  const k = from.width / big.width;
  const x = from.x - box.x - (big.x - box.x) * k;
  const y = from.y - box.y - (big.y - box.y) * k;
  const options: KeyframeAnimationOptions = {
    duration: calm ? 0 : back ? 380 : 560,
    easing: back ? "cubic-bezier(.6,0,.7,.25)" : "cubic-bezier(.3,.75,.2,1)",
    direction: back ? "reverse" : "normal",
    fill: "both",
  };
  const animations = [
    tv.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(${k})` },
        { transform: "none" },
      ],
      options,
    ),
    ...faded.map((node) =>
      node.animate([{ opacity: 0 }, { opacity: 1 }], options),
    ),
  ];
  try {
    await Promise.all(animations.map((animation) => animation.finished));
    if (!back) animations.forEach((animation) => animation.cancel());
  } catch {
    // Cancelled: the television is gone already
  }
}
