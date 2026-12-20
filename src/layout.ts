type Position = { x: number; y: number; w: number; h: number };

export function layout(
  imgs: Pick<Position, 'w' | 'h'>[],
  gap = 28,
): Position[] {
  if (!imgs.length) return [];
  const area = imgs.reduce((s, i) => s + i.w * i.h, 0);

  let best: { score: number; positions: Position[] } | undefined;
  const evaluate = (positions: Position[]) => {
    const w = Math.max(...positions.map((p) => p.x + p.w)),
      h = Math.max(...positions.map((p) => p.y + p.h));
    const ratio = w / h;
    const score =
      (w * h) / area +
      0.65 * Math.abs(Math.log(ratio / 1.35)) +
      0.8 * Math.max(0, Math.abs(Math.log(ratio)) - Math.log(2));
    if (!best || score < best.score) best = { score, positions };
  };
  for (const transpose of [false, true]) {
    const dims = imgs.map((i) => ({
      w: transpose ? i.h : i.w,
      h: transpose ? i.w : i.h,
    }));
    for (const factor of [0.65, 0.8, 1, 1.2, 1.45, 1.7, 2, 2.4]) {
      const limit = Math.max(...dims.map((i) => i.w), Math.sqrt(area) * factor);
      const placed: Position[] = [];
      for (const d of dims) {
        const xs = [0, ...placed.map((p) => p.x + p.w + gap)],
          ys = [0, ...placed.map((p) => p.y + p.h + gap)];
        let choice: Position | undefined,
          cost = Infinity;
        for (const x of xs) {
          if (x + d.w > limit + 0.001) continue;
          for (const y of ys) {
            if (
              placed.some(
                (p) =>
                  x < p.x + p.w + gap &&
                  x + d.w + gap > p.x &&
                  y < p.y + p.h + gap &&
                  y + d.h + gap > p.y,
              )
            )
              continue;
            const h = Math.max(y + d.h, ...placed.map((p) => p.y + p.h)),
              w = Math.max(x + d.w, ...placed.map((p) => p.x + p.w));
            const score = h * limit + w * 0.05 + y * 0.01 + x * 0.001;
            if (score < cost) {
              cost = score;
              choice = { x, y, ...d };
            }
          }
        }
        placed.push(
          choice || {
            x: 0,
            y: Math.max(0, ...placed.map((p) => p.y + p.h + gap)),
            ...d,
          },
        );
      }
      evaluate(
        placed.map((p) => (transpose ? { x: p.y, y: p.x, w: p.h, h: p.w } : p)),
      );
    }
  }
  return best!.positions;
}
