const test = require('node:test');
const assert = require('node:assert/strict');
const { widgetBounds, panelBounds, contains } = require('./window-placement.cjs');

test('restores and clamps offscreen positions after a monitor disconnect', () => {
  const area = { x: 0, y: 25, width: 1440, height: 875 };
  assert.deepEqual(widgetBounds({ x: 3000, y: -900 }, area), {
    x: 1328,
    y: 25,
    width: 112,
    height: 56,
  });
  assert.deepEqual(widgetBounds({ x: 60, y: 70 }, area), { x: 60, y: 70, width: 112, height: 56 });
});
test('supports negative-coordinate displays and flips panel to left at right edge', () => {
  const area = { x: -1440, y: 0, width: 1440, height: 900 };
  const widget = widgetBounds({ x: -112, y: 800 }, area);
  assert.deepEqual(panelBounds(widget, area), { x: -520, y: 236, width: 400, height: 620 });
  assert.equal(contains(widget, { x: -100, y: 810 }), true);
  assert.equal(contains(widget, { x: 0, y: 810 }), false);
});
test('panel remains in a small work area and invalid saved positions use default', () => {
  const area = { x: 0, y: 40, width: 360, height: 400 };
  const widget = widgetBounds({ x: NaN, y: 4 }, area);
  assert.deepEqual(widget, { x: 224, y: 360, width: 112, height: 56 });
  assert.deepEqual(panelBounds(widget, area), { x: 0, y: 40, width: 360, height: 400 });
});
