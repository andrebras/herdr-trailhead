// How many rows fit in the popup. Herdr reports the popup's height (on_size_change on the
// root), never the window's, so the list works it out from that: what is left after the
// popup's other parts, divided by a row's height. Nothing here knows about Herdr, so the
// tests run under Node.js.

// The fewest and the most rows the list shows, whatever the popup's height.
export const MIN_ROWS = 5;
export const MAX_ROWS = 20;
// The rows shown before the popup's height is known, so the first frame looks as it always did.
export const FIRST_ROWS = 12;
// A row's height, in the mod's pixels.
export const ROW_PX = 34;

// The height the popup's other parts take, in the mod's pixels, as main.js draws them. The
// text heights were measured in Herdr at zoom 1 (on_size_change on each part).
const PADDING_PX = 18 + 18; // the popup's padding, top and bottom
const HEADER_PX = 24.5; // "Open a project", 15px text
const SEARCH_PX = 36; // the search field
const LIST_MARGIN_PX = 6; // the space under the list
const FOOTER_PX = 18; // the key hints, 11px text
const GAPS_PX = 3 * 10; // between the header, the search field, the list and the footer
const ERROR_PX = 18.5 + 10; // the error line, 11.5px text, and the gap after it
const CHROME_PX = PADDING_PX + HEADER_PX + SEARCH_PX + LIST_MARGIN_PX + FOOTER_PX + GAPS_PX;

/**
 * How many rows fit in a popup this high: as many as fit, at least MIN_ROWS and at most
 * MAX_ROWS, and FIRST_ROWS while the height isn't known yet.
 * @param {number | null | undefined} height the popup's height as Herdr reports it, in window
 *   pixels (the mod's pixels times the zoom)
 * @param {unknown} zoom Herdr's zoom, `settings().zoom`; anything but a positive number counts as 1
 * @param {boolean} [error] whether the error line shows
 * @returns {number}
 */
export function fitRows(height, zoom, error = false) {
  if (typeof height !== "number" || !Number.isFinite(height) || height <= 0) return FIRST_ROWS;
  const scale = typeof zoom === "number" && Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
  const free = height / scale - CHROME_PX - (error ? ERROR_PX : 0);
  return Math.max(MIN_ROWS, Math.min(MAX_ROWS, Math.floor(free / ROW_PX)));
}
