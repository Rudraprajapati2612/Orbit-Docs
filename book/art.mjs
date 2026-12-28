// Original engraved orbital plate. Coordinates are decorative.
export function plate() {
  let seed = 27;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  let stars = "",
    specks = "",
    lines = "",
    rings = "";
  for (let i = 0; i < 310; i++) {
    const x = rand() * 560,
      y = rand() * 450;
    if ((x - 280) ** 2 / 270 ** 2 + (y - 225) ** 2 / 207 ** 2 < 1)
      stars +=
        '<circle cx="' +
        x.toFixed(1) +
        '" cy="' +
        y.toFixed(1) +
        '" r="' +
        (rand() * 0.85 + 0.25).toFixed(2) +
        '" opacity="' +
        (0.12 + rand() * 0.5).toFixed(2) +
        '"/>';
  }
  for (let y = -150; y < 150; y += 2.2) {
    lines +=
      '<path d="M-145 ' +
      y +
      " Q0 " +
      (y + 38) +
      " 145 " +
      (y - 4) +
      '" stroke-width="' +
      (0.35 + (1.65 * (y + 150)) / 300).toFixed(2) +
      '"/>';
  }
  for (let i = 0; i < 4700; i++) {
    const x = rand() * 220 - 110,
      y = rand() * 220 - 110;
    if (x * x + y * y < 11900)
      specks += "M" + x.toFixed(1) + " " + y.toFixed(1) + "h.1";
  }
  const ring = (w, h, a, d = "") =>
    '<ellipse rx="' +
    w +
    '" ry="' +
    h +
    '" transform="rotate(' +
    a +
    ')" ' +
    d +
    "/>";
  rings =
    ring(254, 78, -24) +
    ring(232, 122, -32) +
    ring(175, 157, -62, 'stroke-dasharray="2 5"') +
    ring(199, 64, 46, 'stroke-dasharray="3 4"') +
    ring(212, 93, -21, 'opacity=".45"');
  return `<svg viewBox="0 0 560 450" role="img" aria-label="Illustration of a finely engraved orange planet with three crossing orbits and small satellites" xmlns="http://www.w3.org/2000/svg">
 <defs><clipPath id="globe"><circle r="107"/></clipPath><pattern id="engrave" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V3" stroke="currentColor" stroke-width="1.6"/></pattern></defs>
 <g fill="currentColor">${stars}</g><g transform="translate(280 225)">
 <g stroke="currentColor" fill="none" opacity=".78" stroke-width=".9">${rings}
 <path d="M-262 0H262M0-204V204" opacity=".4" stroke-dasharray="1 4"/>
 <path d="M-231-127h12m-6-6v12M190 127h12m-6-6v12M-123 172h10m-5-5v10M119-179h12m-6-6v12"/>
 </g>
 <g transform="rotate(-27)" clip-path="url(#globe)"><circle r="107" fill="#ff762f"/><g stroke="#7d250c" opacity=".62" fill="none">${lines}</g>
 <path d="${specks}" stroke-linecap="round" stroke="#661e06" stroke-width="1.35" opacity=".42"/></g>
 <g transform="rotate(-24)" fill="none"><path d="M-254 0 A254 78 0 0 0 254 0" stroke="var(--paper)" stroke-width="3.5"/><path d="M-254 0 A254 78 0 0 0 254 0" stroke="currentColor"/>
 <circle cx="-242" cy="23.7" r="10" fill="currentColor"/><circle cx="110" cy="70.3" r="5" fill="currentColor"/></g>
 <g transform="rotate(-32)"><circle cx="192" cy="-68.5" r="17" fill="var(--paper)" stroke="currentColor"/><circle cx="192" cy="-68.5" r="16" fill="url(#engrave)"/><circle cx="-47" cy="119.5" r="7" fill="#ee6020"/></g>
 <g transform="rotate(46)"><circle cx="-180" cy="-27" r="5" fill="currentColor"/><circle cx="192" cy="17" r="3.5" fill="currentColor"/></g>
 <g fill="none" stroke="currentColor" opacity=".8"><path d="M-156-40h-45l-16-17M117 72h72l26-26"/><circle cx="-155" cy="-40" r="2"/><circle cx="116" cy="72" r="2"/></g>
 <g font-size="10" fill="currentColor" font-family="monospace" letter-spacing="1"><text x="-247" y="-65">TOOLS</text><text x="190" y="38">CONTEXT</text></g>
 </g></svg>`;
}
