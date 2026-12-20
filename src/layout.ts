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
export function placeImage(existing: Position[], size: Pick<Position, 'w' | 'h'>, gap = 28): Position {
  if (!existing.length) return { x: 0, y: 0, ...size };
  const boxes = existing.map(p => ({ x: Math.min(p.x,p.x+p.w), y: Math.min(p.y,p.y+p.h), w: Math.abs(p.w), h: Math.abs(p.h) }));
  const l = Math.min(...boxes.map(p=>p.x)), t = Math.min(...boxes.map(p=>p.y));
  const r = Math.max(...boxes.map(p=>p.x+p.w)), b = Math.max(...boxes.map(p=>p.y+p.h));
  const xs = new Set([l, r+gap, l-size.w-gap, ...boxes.flatMap(p=>[p.x,p.x+p.w+gap,p.x-size.w-gap])]);
  const ys = new Set([t, b+gap, t-size.h-gap, ...boxes.flatMap(p=>[p.y,p.y+p.h+gap,p.y-size.h-gap])]);
  let best: Position = {x:r+gap,y:t,...size}, score = Infinity;
  for (const x of xs) for (const y of ys) {
    if (boxes.some(p=>x<p.x+p.w+gap && x+size.w+gap>p.x && y<p.y+p.h+gap && y+size.h+gap>p.y)) continue;
    const w=Math.max(r,x+size.w)-Math.min(l,x), h=Math.max(b,y+size.h)-Math.min(t,y);
    const cost=w*h*(1+0.35*Math.abs(Math.log(w/h/1.35))) + (Math.abs(x-l)+Math.abs(y-t))*0.01;
    if(cost<score){score=cost;best={x,y,...size};}
  }
  return best;
}
