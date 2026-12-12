import { test } from "node:test";
import assert from "node:assert/strict";
import { fitRows, MIN_ROWS, MAX_ROWS, FIRST_ROWS } from "../mods/trailhead/fit.js";

test("shows 12 rows until the popup's height is known", () => {
  assert.equal(FIRST_ROWS, 12);
  for (const height of [null, undefined, 0, -1, NaN, Infinity]) assert.equal(fitRows(height, 1), 12, String(height));
});

test("shows as many rows as fit a typical popup", () => {
  // 600px: 150.5px for the header, search field, footer, gaps and padding leaves 449.5px,
  // 13 rows of 34px.
  assert.equal(fitRows(600, 1), 13);
  // The 80% popup of an 821px window: 655px.
  assert.equal(fitRows(655, 1), 14);
});

test("counts a row only when all of it fits", () => {
  assert.equal(fitRows(150.5 + 10 * 34, 1), 10);
  assert.equal(fitRows(150.5 + 10 * 34 - 1, 1), 9);
});

test("never shows fewer than 5 rows or more than 20", () => {
  assert.equal(MIN_ROWS, 5);
  assert.equal(MAX_ROWS, 20);
  assert.equal(fitRows(100, 1), 5);
  assert.equal(fitRows(300, 1), 5);
  assert.equal(fitRows(5000, 1), 20);
});

test("the error line takes room from the rows", () => {
  assert.equal(fitRows(600, 1, true), 12);
});

test("undoes Herdr's zoom, which the reported height includes", () => {
  // At 110% the same window reports the same 655px, but each row is 37.4px.
  assert.equal(fitRows(655, 1.1), 13);
  assert.equal(fitRows(1310, 2), fitRows(655, 1));
  for (const zoom of [undefined, null, 0, -1, NaN, "2"]) assert.equal(fitRows(655, zoom), 14, String(zoom));
});
