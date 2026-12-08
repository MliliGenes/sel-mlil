export type TechTextRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type TechTextGlyphBounds = {
  box: { x1: number; y1: number; x2: number; y2: number };
  offset: { x: number; y: number };
};

export function clientToLocalPoint(
  clientX: number,
  clientY: number,
  rect: TechTextRect,
  localWidth: number,
  localHeight: number,
) {
  return {
    x: (clientX - rect.left) * (localWidth / Math.max(rect.width, 1)),
    y: (clientY - rect.top) * (localHeight / Math.max(rect.height, 1)),
  };
}

export function hitTestTechTextGlyph(
  glyphs: TechTextGlyphBounds[],
  x: number,
  y: number,
  tolerance = 2,
) {
  let bestIndex = -1;
  let bestDistance = Infinity;

  glyphs.forEach((glyph, index) => {
    const x1 = glyph.box.x1 + glyph.offset.x;
    const x2 = glyph.box.x2 + glyph.offset.x;
    const y1 = glyph.box.y1 + glyph.offset.y;
    const y2 = glyph.box.y2 + glyph.offset.y;
    const dx = x < x1 ? x1 - x : x > x2 ? x - x2 : 0;
    const dy = y < y1 ? y1 - y : y > y2 ? y - y2 : 0;
    const distance = Math.hypot(dx, dy);

    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  });

  return bestDistance <= tolerance ? bestIndex : -1;
}
