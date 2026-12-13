const wrap = (body: string) =>
  `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS: Record<number, string> = {
  1: wrap(
    `<path d="M4 41H44"/><path d="M5 33L43 23"/><path d="M26 40.5L31 27.6L36 40.5Z"/>` +
      `<rect x="6" y="22" width="9" height="9" rx="1" transform="rotate(-15 10.5 26.5)"/>` +
      `<path d="M41 5V18"/><path d="M37.5 14.5L41 18.5L44.5 14.5"/>`,
  ),
  2: wrap(
    `<circle cx="18" cy="29" r="11" stroke-width="4.2" stroke-dasharray="3.1 3.8"/><circle cx="18" cy="29" r="7.2"/><circle cx="18" cy="29" r="1.6"/>` +
      `<circle cx="35.5" cy="13.5" r="6.4" stroke-width="4.2" stroke-dasharray="3 3.7"/><circle cx="35.5" cy="13.5" r="3.4"/>`,
  ),
  3: wrap(
    `<path d="M4 25H21"/><path d="M21 25C28 25 29 15 39 15"/><path d="M35 11.5L39.5 15L35 18.5"/>` +
      `<path d="M21 25C27 25 28 33 34 33"/><path d="M36 30c1.5-1.6 3-1.6 4.5 0s3 1.6 4.5 0"/><path d="M36 36c1.5-1.6 3-1.6 4.5 0s3 1.6 4.5 0"/>`,
  ),
  4: wrap(
    `<path d="M5 31Q24 45 43 31"/><path d="M8 35L4.5 41H11.5Z"/><path d="M40 35L36.5 41H43.5Z"/>` +
      `<rect x="18.5" y="8" width="11" height="9" rx="1"/><path d="M24 17V30"/><path d="M20.8 26.5L24 30L27.2 26.5"/>`,
  ),
  5: wrap(
    `<rect x="3" y="18" width="16" height="12" rx="6"/><rect x="29" y="18" width="16" height="12" rx="6"/>` +
      `<rect x="15.5" y="20.5" width="17" height="7" rx="3.5"/><path d="M25 13l-3 5 4 2.5-3 6.5" stroke-width="2.2"/>`,
  ),
  6: wrap(
    `<path d="M4 31H44"/><path d="M9 35l-4 5M17 35l-4 5M25 35l-4 5M33 35l-4 5M41 35l-4 5" stroke-width="2"/>` +
      `<rect x="14" y="16" width="19" height="15" rx="2"/><path d="M2 23.5H10"/><path d="M7 20.5L10.5 23.5L7 26.5"/>` +
      `<path d="M36 27l5-2.5M36 30.5h5.5" stroke-width="2"/>`,
  ),
  7: wrap(
    `<path d="M24 7C24 7 14 19 14 27a10 10 0 0 0 20 0C34 19 24 7 24 7Z"/>` +
      `<path d="M11 27H4"/><path d="M7 24L4 27L7 30"/><path d="M37 27H44"/><path d="M41 24L44 27L41 30"/>` +
      `<path d="M24 40V46"/><path d="M21 43L24 46L27 43"/>`,
  ),
  8: wrap(
    `<circle cx="22" cy="26" r="12"/><circle cx="22" cy="26" r="3"/><path d="M22 14V23M22 29V38M10 26H19M25 26H34"/>` +
      `<path d="M33 8.5A19 19 0 0 1 41.5 25"/><path d="M44.5 21.5L41.5 25.5L38 22"/>`,
  ),
  9: wrap(
    `<path d="M10 9a4 4 0 0 1 8 0v18.5a7 7 0 1 1-8 0Z"/><path d="M14 15V31"/>` +
      `<rect x="25" y="22" width="18" height="8" rx="1"/><path d="M28.5 17c1.6-2.2 1.6-4 0-6M34 17c1.6-2.2 1.6-4 0-6M39.5 17c1.6-2.2 1.6-4 0-6" stroke-width="2"/>` +
      `<path d="M24 37H44"/><path d="M27 34L24 37L27 40"/><path d="M41 34L44 37L41 40"/>`,
  ),
};

export const ICON_HALL = wrap(
  `<path d="M6 42V20L24 8L42 20V42"/><path d="M6 42H42"/><circle cx="24" cy="29" r="7" stroke-dasharray="2.6 2.4" stroke-width="3.6"/><circle cx="24" cy="29" r="2.4"/>`,
);
export const ICON_CAR = wrap(
  `<path d="M5 31V25l5-8h22l8 8h3v6"/><path d="M5 31h4M17 31h14M39 31h4"/><circle cx="13" cy="32" r="4"/><circle cx="35" cy="32" r="4"/><path d="M12 25h26"/>`,
);
export const ICON_REVIEW = wrap(`<path d="M9 24a15 15 0 1 0 4.4-10.6"/><path d="M9 8v7h7"/><path d="M24 16v9l6 4"/>`);
export const ICON_GEAR = wrap(
  `<circle cx="24" cy="24" r="6"/><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2"/>`,
);
export const ICON_LOCK = wrap(`<rect x="11" y="21" width="26" height="20" rx="3"/><path d="M16 21v-6a8 8 0 0 1 16 0v6"/>`);
export const ICON_CHECK = wrap(`<path d="M10 25l9 9 19-20"/>`);
export const ICON_BACK = wrap(`<path d="M30 10L16 24l14 14"/>`);
export const ICON_PLAY = wrap(`<path d="M16 10v28l22-14Z" fill="currentColor"/>`);
export const ICON_SEARCH = wrap(`<circle cx="21" cy="21" r="12"/><path d="M30 30l11 11"/>`);
export const ICON_WRENCH = wrap(
  `<path d="M29 7a10 10 0 0 0-9.5 13.2L7 32.7a3.5 3.5 0 0 0 5 5l12.5-12.5A10 10 0 0 0 38.5 15l-6 6-5.5-1.5-1.5-5.5 6-6A10 10 0 0 0 29 7Z"/>`,
);
