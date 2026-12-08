import assert from 'node:assert/strict';
import test from 'node:test';
import { clientToLocalPoint, hitTestTechTextGlyph } from '../src/components/widgets/techTextGeometry.ts';

const glyph = (x1, y1, x2, y2) => ({ box: { x1, y1, x2, y2 }, offset: { x: 0, y: 0 } });

test('the same x coordinate selects the glyph on the matching wrapped line', () => {
  const glyphs = [glyph(10, 0, 20, 17), glyph(10, 27, 20, 44), glyph(10, 54, 20, 71)];
  assert.equal(hitTestTechTextGlyph(glyphs, 15, 8), 0);
  assert.equal(hitTestTechTextGlyph(glyphs, 15, 35), 1);
  assert.equal(hitTestTechTextGlyph(glyphs, 15, 62), 2);
});

test('scaled viewport coordinates convert back to canvas-local coordinates', () => {
  assert.deepEqual(clientToLocalPoint(125, 100, { left: 100, top: 50, width: 50, height: 100 }, 100, 200), {
    x: 50,
    y: 100,
  });
});

test('empty paragraph space does not select the nearest letter', () => {
  const glyphs = [glyph(10, 0, 20, 17), glyph(40, 0, 50, 17)];
  assert.equal(hitTestTechTextGlyph(glyphs, 30, 8), -1);
  assert.equal(hitTestTechTextGlyph(glyphs, 15, 35), -1);
});
