import { layout, placeImage } from './layout';
type Item = {
  id: number;
  kind: 'image' | 'arrow' | 'text' | 'rect' | 'ellipse' | 'pen' | 'pixelate';
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  scale?: number;
  annotationReference?: number;
  image?: ImageBitmap;
  text?: string;
  points?: { x: number; y: number }[];
};
const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('canvas'),
  ctx = canvas.getContext('2d')!;
let items: Item[] = [],
  selected = -1,
  serial = 0,
  tool = 'select',
  zoom = 1,
  ox = 40,
  oy = 40,
  space = false;
let multi = new Set<number>(),
  guides: { axis: 'x' | 'y'; value: number }[] = [];
type GapGuide = { axis: 'x' | 'y'; start: number; end: number; cross: number };
let gaps: GapGuide[] = [];
function spacingSnap(
  o: Item,
  axis: 'x' | 'y',
  delta: number,
  otherDelta: number,
) {
  const cross = axis === 'x' ? 'y' : 'x',
    size = axis === 'x' ? 'w' : 'h',
    cs = axis === 'x' ? 'h' : 'w';
  const start = o[axis] + delta,
    end = start + o[size],
    lo = o[cross] + otherDelta,
    hi = lo + o[cs];
  const neighbors = items
    .filter(
      (j) =>
        j.kind === 'image' &&
        !multi.has(j.id) &&
        j.id !== o.id &&
        j[cross] < hi &&
        j[cross] + j[cs] > lo,
    )
    .sort((a, b) => a[axis] - b[axis]);
  let best = 7 / zoom,
    adjust = 0,
    result: GapGuide[] = [];
  const offer = (a: number, segments: GapGuide[]) => {
    if (Math.abs(a) < best) {
      best = Math.abs(a);
      adjust = a;
      result = segments;
    }
  };
  const line = (a: number, b: number, c: number): GapGuide => ({
    axis,
    start: a,
    end: b,
    cross: c,
  });
  const left = neighbors
    .filter((j) => j[axis] + j[size] <= start + 7 / zoom)
    .sort((a, b) => b[axis] + b[size] - a[axis] - a[size])[0];
  const right = neighbors.find((j) => j[axis] >= end - 7 / zoom);
  const mid = (j: Item) =>
    (Math.max(lo, j[cross]) + Math.min(hi, j[cross] + j[cs])) / 2;
  if (left && right && left !== right) {
    const l = left[axis] + left[size],
      r = right[axis],
      g = (r - l - o[size]) / 2;
    if (g >= 0) {
      const target = l + g;
      offer(target - start, [
        line(l, target, mid(left)),
        line(target + o[size], r, mid(right)),
      ]);
    }
  }
  for (let n = 0; n < neighbors.length - 1; n++) {
    const a = neighbors[n],
      b = neighbors[n + 1],
      ae = a[axis] + a[size],
      g = b[axis] - ae;
    if (g < 0) continue;
    const c =
      (Math.max(a[cross], b[cross]) +
        Math.min(a[cross] + a[cs], b[cross] + b[cs])) /
      2;
    if (
      Math.min(a[cross] + a[cs], b[cross] + b[cs]) <=
      Math.max(a[cross], b[cross])
    )
      continue;
    if (left === b) {
      const edge = b[axis] + b[size],
        target = edge + g;
      offer(target - start, [line(ae, b[axis], c), line(edge, target, mid(b))]);
    }
    if (right === a) {
      const target = a[axis] - g - o[size];
      offer(target - start, [
        line(ae, b[axis], c),
        line(target + o[size], a[axis], mid(a)),
      ]);
    }
  }
  return { adjust, guides: result };
}
function paintGaps() {
  ctx.save();
  ctx.strokeStyle = '#e99bbf';
  ctx.fillStyle = '#e99bbf';
  ctx.lineWidth = 1 / zoom;
  ctx.font = 11 / zoom + 'px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const g of gaps) {
    const t = 4 / zoom,
      m = (g.start + g.end) / 2;
    ctx.beginPath();
    if (g.axis === 'x') {
      ctx.moveTo(g.start, g.cross - t);
      ctx.lineTo(g.start, g.cross + t);
      ctx.moveTo(g.start, g.cross);
      ctx.lineTo(g.end, g.cross);
      ctx.moveTo(g.end, g.cross - t);
      ctx.lineTo(g.end, g.cross + t);
    } else {
      ctx.moveTo(g.cross - t, g.start);
      ctx.lineTo(g.cross + t, g.start);
      ctx.moveTo(g.cross, g.start);
      ctx.lineTo(g.cross, g.end);
      ctx.moveTo(g.cross - t, g.end);
      ctx.lineTo(g.cross + t, g.end);
    }
    ctx.stroke();
    const label = String(Math.round(g.end - g.start)),
      w = ctx.measureText(label).width + 8 / zoom,
      x = g.axis === 'x' ? m : g.cross + 16 / zoom,
      y = g.axis === 'x' ? g.cross - 12 / zoom : m;
    ctx.fillStyle = '#242424';
    ctx.fillRect(x - w / 2, y - 8 / zoom, w, 16 / zoom);
    ctx.fillStyle = '#e99bbf';
    ctx.fillText(label, x, y);
  }
  ctx.restore();
}
let past: Item[][] = [],
  future: Item[][] = [];
const snapshot = () => items.map((i) => ({ ...i, points: i.points?.map(p => ({ ...p })) }));
function save() {
  past.push(snapshot());
  if (past.length > 60) past.shift();
  future = [];
}
function undo() {
  if (past.length) {
    future.push(snapshot());
    items = past.pop()!;
    selected = -1;
    multi.clear();
    fit();
  }
}
function redo() {
  if (future.length) {
    past.push(snapshot());
    items = future.pop()!;
    selected = -1;
    multi.clear();
    fit();
  }
}
function bounds(source = items) {
  return source.reduce(
    (b, i) => ({
      x: Math.min(b.x, i.x, i.x + i.w),
      y: Math.min(b.y, i.y, i.y + i.h),
      r: Math.max(b.r, i.x, i.x + i.w),
      b: Math.max(b.b, i.y, i.y + i.h),
    }),
    { x: Infinity, y: Infinity, r: -Infinity, b: -Infinity },
  );
}
function compositionScale(source: Item[]) {
  const images = source.filter(i => i.kind === 'image');
  if (!images.length) return 1;
  const b = bounds(images);
  return Math.max(0.35, Math.max(b.r-b.x,b.b-b.y)/1600);
}
function syncAnnotations(source: Item[]) {
  const reference = compositionScale(source);
  for (const i of source) {
    if (i.kind === 'image') continue;
    i.scale = (i.scale ?? 1) * (reference / (i.annotationReference ?? 1));
    i.annotationReference = reference;
    if (i.kind === 'text') {
      ctx.save();
      ctx.font = 28 * i.scale + 'px system-ui';
      i.w = Math.max(1, ctx.measureText(i.text || '').width);
      i.h = 36 * i.scale;
      ctx.restore();
    }
  }
}
function paint(c: CanvasRenderingContext2D, i: Item, labels: boolean, reference = 1) {
  c.save();
  c.strokeStyle = i.color;
  c.fillStyle = i.color;
  c.lineWidth = 5 * (i.scale ?? 1);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (i.kind === 'image') {
    c.drawImage(i.image!, i.x, i.y, i.w, i.h);
    if (labels) {
      c.font = 16 * reference + 'px system-ui';
      c.fillStyle = '#999';
      c.fillText(String(i.id).padStart(2, '0'), i.x, i.y - 7 * reference);
    }
  } else if (i.kind === 'pixelate') {
    const x = Math.min(i.x, i.x + i.w),
      y = Math.min(i.y, i.y + i.h),
      w = Math.abs(i.w),
      h = Math.abs(i.h);
    if (w > 0 && h > 0) {
      const t = c.getTransform(),
        p = t.transformPoint({ x, y }),
        q = t.transformPoint({ x: x + w, y: y + h });
      const sx = Math.max(0, Math.floor(p.x)),
        sy = Math.max(0, Math.floor(p.y)),
        ex = Math.min(c.canvas.width, Math.ceil(q.x)),
        ey = Math.min(c.canvas.height, Math.ceil(q.y));
      if (ex > sx && ey > sy) {
        const small = document.createElement('canvas');
        small.width = Math.max(1, Math.ceil((ex - sx) / Math.max(1, 16 * (i.scale ?? 1) * t.a)));
        small.height = Math.max(
          1,
          Math.ceil((ey - sy) / Math.max(1, 16 * (i.scale ?? 1) * t.d)),
        );
        small
          .getContext('2d')!
          .drawImage(
            c.canvas,
            sx,
            sy,
            ex - sx,
            ey - sy,
            0,
            0,
            small.width,
            small.height,
          );
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.imageSmoothingEnabled = false;
        c.drawImage(small, sx, sy, ex - sx, ey - sy);
      }
    }
  } else if (i.kind === 'rect') {
    c.strokeRect(i.x, i.y, i.w, i.h);
  } else if (i.kind === 'ellipse') {
    c.beginPath();
    c.ellipse(
      i.x + i.w / 2,
      i.y + i.h / 2,
      Math.abs(i.w / 2),
      Math.abs(i.h / 2),
      0,
      0,
      Math.PI * 2,
    );
    c.stroke();
  } else if (i.kind === 'pen') {
    c.beginPath();
    for (const [n, p] of (i.points || []).entries()) {
      if (n) c.lineTo(i.x + p.x, i.y + p.y);
      else c.moveTo(i.x + p.x, i.y + p.y);
    }
    c.stroke();
  } else if (i.kind === 'text') {
    c.font = 28 * (i.scale ?? 1) + 'px system-ui';
    c.fillText(i.text || '', i.x, i.y + 28 * (i.scale ?? 1));
  } else {
    const a = Math.atan2(i.h, i.w),
      x = i.x + i.w,
      y = i.y + i.h;
    c.beginPath();
    c.moveTo(i.x, i.y);
    c.lineTo(x, y);
    c.lineTo(
      x - Math.min(20 * (i.scale ?? 1), Math.hypot(i.w, i.h) * 0.45) * Math.cos(a - 0.5),
      y - Math.min(20 * (i.scale ?? 1), Math.hypot(i.w, i.h) * 0.45) * Math.sin(a - 0.5),
    );
    c.moveTo(x, y);
    c.lineTo(
      x - Math.min(20 * (i.scale ?? 1), Math.hypot(i.w, i.h) * 0.45) * Math.cos(a + 0.5),
      y - Math.min(20 * (i.scale ?? 1), Math.hypot(i.w, i.h) * 0.45) * Math.sin(a + 0.5),
    );
    c.stroke();
  }
  c.restore();
}
function draw() {
  syncAnnotations(items);
  const d = devicePixelRatio,
    r = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, r.width * d);
  canvas.height = Math.max(1, r.height * d);
  ctx.setTransform(d * zoom, 0, 0, d * zoom, d * ox, d * oy);
  const backgroundItems = items.filter(
    (i) => !(drag?.mode === 'create' && i.id === drag.id),
  );
  if (backgroundItems.length) {
    const b = bounds(backgroundItems);
    ctx.fillStyle = '#242424';
    ctx.fillRect(b.x - 24, b.y - 24, b.r - b.x + 48, b.b - b.y + 48);
    ctx.strokeStyle = '#363636';
    ctx.lineWidth = 1 / zoom;
    ctx.strokeRect(b.x - 24, b.y - 24, b.r - b.x + 48, b.b - b.y + 48);
  }
  const reference = compositionScale(items);
  for (const i of items) paint(ctx, i, true, reference);
  for (const i of items.filter(
    (i) => drag?.mode !== 'create' && (i.id === selected || multi.has(i.id)),
  )) {
    ctx.strokeStyle = '#91b6ff';
    ctx.lineWidth = 1 / zoom;
    if (i.kind !== 'arrow') ctx.strokeRect(i.x, i.y, i.w, i.h);
    if (i.id === selected && multi.size <= 1) {
      for (const h of handles(i)) {
        const s = 8 / zoom;
        ctx.fillStyle = '#f4f7ff';
        ctx.fillRect(h.x - s / 2, h.y - s / 2, s, s);
        ctx.strokeRect(h.x - s / 2, h.y - s / 2, s, s);
      }
    }
  }
  const group = groupBox();
  if (group && drag?.mode !== 'create') {
    ctx.strokeStyle = '#91b6ff';
    ctx.lineWidth = 1 / zoom;
    ctx.strokeRect(group.x, group.y, group.w, group.h);
    for (const h of handles(group)) {
      const s = 8 / zoom;
      ctx.fillStyle = '#f4f7ff';
      ctx.fillRect(h.x - s / 2, h.y - s / 2, s, s);
      ctx.strokeRect(h.x - s / 2, h.y - s / 2, s, s);
    }
  }
  ctx.strokeStyle = '#91b6ff';
  ctx.lineWidth = 1 / zoom;
  for (const g of guides) {
    ctx.beginPath();
    if (g.axis === 'x') {
      ctx.moveTo(g.value, -oy / zoom);
      ctx.lineTo(g.value, (canvas.clientHeight - oy) / zoom);
    } else {
      ctx.moveTo(-ox / zoom, g.value);
      ctx.lineTo((canvas.clientWidth - ox) / zoom, g.value);
    }
    ctx.stroke();
  }
  paintGaps();
  if (marquee) {
    ctx.save();
    ctx.fillStyle = '#91b6ff22';
    ctx.strokeStyle = '#91b6ff';
    ctx.lineWidth = 1 / zoom;
    ctx.fillRect(marquee.x, marquee.y, marquee.w, marquee.h);
    ctx.strokeRect(marquee.x, marquee.y, marquee.w, marquee.h);
    ctx.restore();
  }
  $('empty').hidden = items.length > 0;
  for (const [id, disabled] of [
    ['undo', !past.length],
    ['redo', !future.length],
    ['remove', selected < 0],
    ['copy', !items.length],
    ['download', !items.length],
    ['arrange', !items.some((i) => i.kind === 'image')],
  ] as const) {
    $<HTMLButtonElement>(id).disabled = disabled;
  }
  $('status').textContent =
    items.filter((i) => i.kind === 'image').length +
    ' images · ' +
    Math.round(zoom * 100) +
    '%';
  schedulePersist();
}
function fit() {
  if (!items.length) {
    zoom = 1;
    ox = 40;
    oy = 40;
    draw();
    return;
  }
  const b = bounds();
  zoom = Math.min(
    1,
    Math.max(
      0.02,
      Math.min(
        (canvas.clientWidth - 70) / Math.max(1, b.r - b.x),
        (canvas.clientHeight - 70) / Math.max(1, b.b - b.y),
      ),
    ),
  );
  ox = (canvas.clientWidth - (b.r - b.x) * zoom) / 2 - b.x * zoom;
  oy = (canvas.clientHeight - (b.b - b.y) * zoom) / 2 - b.y * zoom;
  draw();
}
function arrange() {
  const imgs = items.filter((i) => i.kind === 'image');
  if (!imgs.length) return;
  const positions = layout(imgs);
  const old = imgs.map((i) => ({ x: i.x, y: i.y, w: i.w, h: i.h }));
  const annotations = items
    .filter((i) => i.kind !== 'image')
    .map((i) => ({
      i,
      index: old.findIndex(
        (p) => i.x >= p.x && i.x <= p.x + p.w && i.y >= p.y && i.y <= p.y + p.h,
      ),
    }));
  imgs.forEach((i, n) => {
    i.x = positions[n].x;
    i.y = positions[n].y;
  });
  for (const { i, index } of annotations) {
    if (index >= 0) {
      i.x += imgs[index].x - old[index].x;
      i.y += imgs[index].y - old[index].y;
    }
  }
  fit();
}
let importQueue = Promise.resolve();
function enqueue(files: File[]) {
  importQueue = importQueue
    .then(() => add(files))
    .catch(() => {
      $('status').textContent = 'Image import failed';
    });
}
async function add(files: File[]) {
  const decoded: ImageBitmap[] = [];
  for (const f of files) {
    try {
      decoded.push(await createImageBitmap(f));
    } catch {}
  }
  if (!decoded.length) {
    document.getElementById('status')!.textContent = 'Image could not be decoded';
    return;
  }
  save();
  for (const image of decoded) {
    const position = placeImage(items, { w: image.width, h: image.height });
    items.push({ id: ++serial, kind: 'image', image, ...position, color: '#fff' });
  }
  fit();
}
function setTool(t: string) {
  tool = t;
  canvas.dataset.tool = t;
  canvas.style.cursor = '';
  document
    .querySelectorAll<HTMLButtonElement>('button[data-tool]')
    .forEach((b) => {
      const active = b.dataset.tool === t;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
}
document
  .querySelectorAll<HTMLButtonElement>('button[data-tool]')
  .forEach((b) => (b.onclick = () => setTool(b.dataset.tool!)));
document.addEventListener('paste', (e) => {
  const data = e.clipboardData;
  const files = Array.from(data?.files || []).filter((f) =>
    f.type.startsWith('image/'),
  );
  if (!files.length) {
    for (const item of Array.from(data?.items || [])) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
  }
  if (files.length) {
    e.preventDefault();
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused.matches('input,textarea')) focused.blur();
    enqueue(files);
  }
}, true);
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => {
  e.preventDefault();
  enqueue(
    Array.from(e.dataTransfer?.files || []).filter((f) =>
      f.type.startsWith('image/'),
    ),
  );
});
$('add').onclick = () => $<HTMLInputElement>('files').click();
$<HTMLInputElement>('files').onchange = (e) => {
  const el = e.target as HTMLInputElement;
  enqueue(Array.from(el.files || []));
  el.value = '';
};
const color = $<HTMLInputElement>('color'),
  hex = $<HTMLInputElement>('hex');
color.oninput = () => (hex.value = color.value);
hex.onchange = () => {
  if (/^#[0-9a-f]{6}$/i.test(hex.value)) color.value = hex.value;
  else hex.value = color.value;
};
type Point = { x: number; y: number };
function handles(i: Item) {
  return (
    i.kind === 'arrow'
      ? [
          [0, 0],
          [1, 1],
        ]
      : [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]
  ).map(([u, v]) => ({ u, v, x: i.x + i.w * u, y: i.y + i.h * v }));
}
function groupBox(
  source = items.filter((i) => multi.has(i.id)),
): Item | undefined {
  if (source.length < 2) return;
  const b = bounds(source);
  return {
    id: -1,
    kind: 'rect',
    x: b.x,
    y: b.y,
    w: b.r - b.x,
    h: b.b - b.y,
    color: '#91b6ff',
  };
}
function handleAt(p: Point) {
  const i = groupBox() ?? items.find((i) => i.id === selected);
  return i
    ? handles(i).find((h) => Math.hypot(p.x - h.x, p.y - h.y) < 10 / zoom)
    : undefined;
}
function hitTest(i: Item, p: Point) {
  const t = Math.max(7 / zoom, i.kind === 'image' ? 0 : 2.5 * (i.scale ?? 1));
  if (i.kind === 'arrow') {
    const d = i.w * i.w + i.h * i.h,
      k = d
        ? Math.max(0, Math.min(1, ((p.x - i.x) * i.w + (p.y - i.y) * i.h) / d))
        : 0;
    return Math.hypot(p.x - i.x - k * i.w, p.y - i.y - k * i.h) < t;
  }
  return (
    p.x >= Math.min(i.x, i.x + i.w) - t &&
    p.x <= Math.max(i.x, i.x + i.w) + t &&
    p.y >= Math.min(i.y, i.y + i.h) - t &&
    p.y <= Math.max(i.y, i.y + i.h) + t
  );
}
let marquee: {
  x: number;
  y: number;
  w: number;
  h: number;
  base: Set<number>;
} | null = null;
let drag: {
  mode: string;
  id: number;
  x: number;
  y: number;
  original?: Item;
  originals?: Item[];
  handle?: { u: number; v: number };
  ox: number;
  oy: number;
} | null = null;
function point(e: PointerEvent | WheelEvent) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left - ox) / zoom,
    y: (e.clientY - r.top - oy) / zoom,
  };
}
function editText(p: Point, existing?: Item) {
  const prior = document.querySelector<HTMLInputElement>('.inline-text');
  if (prior) prior.blur();
  selected = -1;
  multi.clear();
  draw();
  const reference = compositionScale(items);
  const textScale = existing?.scale ?? reference;
  const input = document.createElement('input');
  input.type = 'text';
  input.value = existing?.text || '';
  input.placeholder = 'Type annotation';
  input.className = 'inline-text';
  input.style.left = p.x * zoom + ox + 'px';
  input.style.top = p.y * zoom + oy + 'px';
  input.style.fontSize =
    Math.max(12, 28 * textScale * zoom) + 'px';
  input.style.color = existing?.color || color.value;
  $('stage').append(input);
  let canceled = false;
  input.onpointerdown = (e) => e.stopPropagation();
  input.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      canceled = true;
      input.blur();
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      input.blur();
    }
  };
  input.onblur = () => {
    const t = input.value.trim();
    if (t && !canceled && t !== existing?.text) {
      save();
      ctx.font = 28 * textScale + 'px system-ui';
      if (existing) {
        existing.text = t;
        existing.w = ctx.measureText(t).width;
        selected = existing.id;
        multi = new Set([existing.id]);
      } else {
        items.push({
          id: ++serial,
          kind: 'text',
          x: p.x,
          y: p.y,
          w: ctx.measureText(t).width,
          h: 36 * textScale,
          scale: textScale,
          annotationReference: reference,
          color: color.value,
          text: t,
        });
        selected = serial;
        multi = new Set([serial]);
      }
    }
    if (existing && !multi.size) {
      selected = existing.id;
      multi = new Set([existing.id]);
    }
    input.remove();
    draw();
  };
  requestAnimationFrame(() => {
    if (input.isConnected) {
      input.focus({ preventScroll: true });
      input.select();
    }
  });
}
canvas.ondblclick = (e) => {
  const p = point(e as PointerEvent),
    i = [...items].reverse().find((i) => i.kind === 'text' && hitTest(i, p));
  if (i) editText(i, i);
};
canvas.onpointerdown = (e) => {
  if (e.button !== 0 && e.button !== 1) return;
  const p = point(e);
  if (tool === 'text' && !space && e.button === 0) {
    e.preventDefault();
    editText(p);
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  if (space || e.button === 1) {
    drag = { mode: 'pan', id: -1, x: e.clientX, y: e.clientY, ox, oy };
    canvas.style.cursor = 'grabbing';
    return;
  }
  if (
    tool === 'arrow' ||
    tool === 'rect' ||
    tool === 'ellipse' ||
    tool === 'pen' ||
    tool === 'pixelate'
  ) {
    save();
    const i: Item = {
      id: ++serial,
      kind: tool,
      x: p.x,
      y: p.y,
      w: 0,
      h: 0,
      color: color.value,
      scale: compositionScale(items),
      annotationReference: compositionScale(items),
      points: tool === 'pen' ? [{ x: 0, y: 0 }] : undefined,
    };
    items.push(i);
    selected = i.id;
    multi = new Set([i.id]);
    drag = { mode: 'create', id: i.id, x: p.x, y: p.y, ox, oy };
    return;
  }
  const h = handleAt(p),
    group = groupBox(),
    direct = [...items].reverse().find((i) => hitTest(i, p)),
    hit = h
      ? items.find((i) => i.id === selected)
      : (direct ??
        (!e.shiftKey && group && hitTest(group, p)
          ? items.find((i) => i.id === selected)
          : undefined));
  if (!hit) {
    const base = e.shiftKey ? new Set(multi) : new Set<number>();
    multi = new Set(base);
    selected = -1;
    marquee = { x: p.x, y: p.y, w: 0, h: 0, base };
    drag = { mode: 'marquee', id: -1, x: p.x, y: p.y, ox, oy };
    draw();
    return;
  }
  if (e.shiftKey && !h) {
    if (multi.has(hit.id)) {
      multi.delete(hit.id);
      selected = [...multi].at(-1) ?? -1;
      draw();
      return;
    }
    multi.add(hit.id);
  } else if (!multi.has(hit.id)) multi = new Set([hit.id]);
  selected = hit.id;
  save();
  drag = {
    mode: h ? (group ? 'group-resize' : 'resize') : 'move',
    id: hit.id,
    x: p.x,
    y: p.y,
    original: { ...hit },
    originals: items.filter((i) => multi.has(i.id)).map((i) => ({ ...i })),
    handle: h,
    ox,
    oy,
  };
  draw();
};
canvas.onpointermove = (e) => {
  const p = point(e);
  if (!drag) {
    const h = handleAt(p);
    canvas.style.cursor = space
      ? 'grab'
      : tool === 'text'
        ? 'text'
        : tool !== 'select'
          ? 'crosshair'
          : h
            ? h.u === h.v
              ? 'nwse-resize'
              : 'nesw-resize'
            : items.some((i) => hitTest(i, p)) ||
                !!(groupBox() && hitTest(groupBox()!, p))
              ? 'move'
              : 'default';
    return;
  }
  if (drag.mode === 'marquee' && marquee) {
    marquee.w = p.x - marquee.x;
    marquee.h = p.y - marquee.y;
    const l = Math.min(marquee.x, p.x),
      r = Math.max(marquee.x, p.x),
      t = Math.min(marquee.y, p.y),
      b = Math.max(marquee.y, p.y);
    multi = new Set(marquee.base);
    if (r - l > 2 / zoom || b - t > 2 / zoom)
      for (const i of items) {
        if (
          Math.max(i.x, i.x + i.w) >= l &&
          Math.min(i.x, i.x + i.w) <= r &&
          Math.max(i.y, i.y + i.h) >= t &&
          Math.min(i.y, i.y + i.h) <= b
        )
          multi.add(i.id);
      }
    selected = [...multi].at(-1) ?? -1;
    draw();
    return;
  }
  if (drag.mode === 'pan') {
    ox = drag.ox + e.clientX - drag.x;
    oy = drag.oy + e.clientY - drag.y;
    draw();
    return;
  }
  const i = items.find((i) => i.id === drag!.id);
  if (!i) return;
  let dx = p.x - drag.x,
    dy = p.y - drag.y;
  const o = drag.original;
  guides = [];
  gaps = [];
  if (drag.mode === 'create') {
    i.w = dx;
    i.h =
      e.shiftKey && i.kind === 'ellipse'
        ? Math.sign(dy || 1) * Math.abs(dx)
        : dy;
    if (i.kind === 'pen') i.points!.push({ x: dx, y: dy });
  } else if (o && drag.mode === 'move') {
    if (!e.altKey) {
      for (const axis of ['x', 'y'] as const) {
        const size = axis === 'x' ? 'w' : 'h',
          delta = axis === 'x' ? dx : dy;
        let best = 7 / zoom,
          adjust = 0,
          target = 0;
        for (const other of items.filter((j) => !multi.has(j.id))) {
          for (const a of [0, 0.5, 1])
            for (const b of [0, 0.5, 1]) {
              const v = other[axis] + other[size] * b,
                err = v - (o[axis] + o[size] * a + delta);
              if (Math.abs(err) < best) {
                best = Math.abs(err);
                adjust = err;
                target = v;
              }
            }
        }
        if (best < 7 / zoom) {
          if (axis === 'x') dx += adjust;
          else dy += adjust;
          guides.push({ axis, value: target });
        }
      }
      if (o.kind === 'image' && multi.size <= 1) {
        for (const axis of ['x', 'y'] as const) {
          const snap = spacingSnap(
            o,
            axis,
            axis === 'x' ? dx : dy,
            axis === 'x' ? dy : dx,
          );
          if (snap.guides.length) {
            if (axis === 'x') dx += snap.adjust;
            else dy += snap.adjust;
            guides = guides.filter((g) => g.axis !== axis);
            gaps.push(...snap.guides);
          }
        }
      }
    }
    for (const orig of drag.originals || []) {
      const j = items.find((j) => j.id === orig.id)!;
      j.x = orig.x + dx;
      j.y = orig.y + dy;
    }
  } else if (drag.mode === 'group-resize' && drag.handle && drag.originals) {
    const g = groupBox(drag.originals)!;
    const { u, v } = drag.handle,
      ax = g.x + g.w * (1 - u),
      ay = g.y + g.h * (1 - v),
      vx = g.w * (u ? 1 : -1),
      vy = g.h * (v ? 1 : -1),
      k = Math.max(
        0.01,
        1 + (dx * vx + dy * vy) / Math.max(1, vx * vx + vy * vy),
      );
    for (const orig of drag.originals) {
      const j = items.find((j) => j.id === orig.id)!;
      j.x = ax + (orig.x - ax) * k;
      j.y = ay + (orig.y - ay) * k;
      j.w = orig.w * k;
      j.h = orig.h * k;
      j.scale = (orig.scale ?? 1) * k;
      if (orig.points)
        j.points = orig.points.map((p) => ({ x: p.x * k, y: p.y * k }));
    }
  } else if (o && drag.handle) {
    const { u, v } = drag.handle,
      ax = o.x + o.w * (1 - u),
      ay = o.y + o.h * (1 - v);
    let x = o.x + o.w * u + dx,
      y = o.y + o.h * v + dy;
    if (o.kind === 'text') {
      const vx = o.w * (u ? 1 : -1), vy = o.h * (v ? 1 : -1);
      const k = Math.max(0.05, 1 + (dx * vx + dy * vy) / Math.max(1, vx * vx + vy * vy));
      x = ax + vx * k;
      y = ay + vy * k;
      i.scale = (o.scale ?? 1) * k;
    } else if (o.kind === 'image') {
      const w = Math.max(10, Math.abs(x - ax));
      x = ax + (u ? 1 : -1) * w;
      y = ay + ((v ? 1 : -1) * w * o.h) / o.w;
    }
    i.x = u ? ax : x;
    i.y = v ? ay : y;
    i.w = u ? x - ax : ax - x;
    i.h = v ? y - ay : ay - y;
    if (o.kind !== 'image' && o.kind !== 'text') {
      const k = Math.max(0.05, Math.hypot(i.w, i.h) / Math.max(1, Math.hypot(o.w, o.h)));
      i.scale = (o.scale ?? 1) * k;
      if (o.points) i.points = o.points.map(p => ({
        x: o.w ? p.x * i.w / o.w : p.x,
        y: o.h ? p.y * i.h / o.h : p.y,
      }));
    }
  }
  if (drag.mode === 'group-resize' && drag.originals) {
    const reference = compositionScale(items);
    for (const orig of drag.originals) {
      const j = items.find(j => j.id === orig.id)!;
      if (j.kind !== 'image') j.annotationReference = reference;
    }
  }
  draw();
};
canvas.onpointerup = canvas.onpointercancel = () => {
  if (!drag) return;
  if (drag?.mode === 'create') {
    const i = items.find((i) => i.id === drag!.id);
    if (i && Math.hypot(i.w, i.h) < 2 / zoom && i.kind !== 'pen') {
      items = items.filter((j) => j.id !== i.id);
      selected = -1;
      multi.clear();
    } else if (i && i.kind === 'pen' && i.points) {
      const x = Math.min(...i.points.map((p) => p.x)),
        y = Math.min(...i.points.map((p) => p.y));
      i.w = Math.max(...i.points.map((p) => p.x)) - x;
      i.h = Math.max(...i.points.map((p) => p.y)) - y;
      i.x += x;
      i.y += y;
      i.points = i.points.map((p) => ({ x: p.x - x, y: p.y - y }));
    }
    selected = -1;
    multi.clear();
  }
  drag = null;
  marquee = null;
  guides = [];
  gaps = [];
  canvas.style.cursor = space ? 'grab' : '';
  draw();
};
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const p = point(e),
      r = canvas.getBoundingClientRect();
    zoom = Math.max(0.02, Math.min(8, zoom * Math.exp(-e.deltaY * 0.001)));
    ox = e.clientX - r.left - p.x * zoom;
    oy = e.clientY - r.top - p.y * zoom;
    draw();
  },
  { passive: false },
);
function remove() {
  if (selected < 0) return;
  save();
  items = items.filter((i) => i.id !== selected && !multi.has(i.id));
  selected = -1;
  multi.clear();
  draw();
}
$('remove').onclick = remove;
$('undo').onclick = undo;
$('redo').onclick = redo;
$('fit').onclick = fit;
$('arrange').onclick = () => {
  save();
  arrange();
};
$('labels').onchange = saveExportPreferences;
document.addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement)?.matches('input,textarea')) return;
  if (e.code === 'Space') {
    space = true;
    canvas.style.cursor = 'grab';
    e.preventDefault();
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
    e.preventDefault();
    setTool('select');
    multi = new Set(items.map((i) => i.id));
    selected = items.at(-1)?.id ?? -1;
    draw();
  } else if (e.key === 'Escape') {
    selected = -1;
    multi.clear();
    draw();
  } else if (e.ctrlKey && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    e.shiftKey ? redo() : undo();
  } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'c') {
    e.preventDefault();
    void copy();
  } else if (!e.ctrlKey && !e.metaKey) {
    if (e.key === 'Delete') remove();
    if (e.key.toLowerCase() === 'f') fit();
    const t: Record<string, string> = {
      v: 'select',
      a: 'arrow',
      t: 'text',
      r: 'rect',
      o: 'ellipse',
      p: 'pen',
      b: 'pixelate',
    };
    if (t[e.key.toLowerCase()]) setTool(t[e.key.toLowerCase()]);
  }
});
document.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    space = false;
    canvas.style.cursor = '';
  }
});
window.addEventListener('blur', () => {
  space = false;
  canvas.style.cursor = '';
});
function exportPNG(): Promise<Blob> {
  if (!items.length) return Promise.reject(Error('No content'));
  const b = bounds(),
    head = 40,
    w = Math.max(360, b.r - b.x + 48),
    h = b.b - b.y + 48 + head,
    s = Math.min(
      Math.max(
        2,
        ...items
          .filter((i) => i.kind === 'image')
          .map((i) => i.image!.width / Math.max(1, i.w)),
      ),
      16384 / w,
      16384 / h,
      Math.sqrt(64000000 / (w * h)),
    );
  const out = document.createElement('canvas');
  out.width = Math.ceil(w * s);
  out.height = Math.ceil(h * s);
  const c = out.getContext('2d')!;
  c.scale(s, s);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.fillStyle = '#242424';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ddd';
  c.font = '14px system-ui';
  if ($<HTMLInputElement>('identify').checked)
    c.fillText(
      'SCREENSHOT COMPOSITE · ' +
        items.filter((i) => i.kind === 'image').length +
        ' IMAGES',
      24,
      25,
    );
  {
    c.textAlign = 'right';
    c.fillText('clip.vrsm.cc', w - 24, 25);
    c.textAlign = 'left';
  }
  c.translate(24 - b.x, 24 + head - b.y);
  items.forEach((i) => paint(c, i, $<HTMLInputElement>('labels').checked, compositionScale(items)));
  return new Promise((resolve, reject) =>
    out.toBlob(
      (b) => (b ? resolve(b) : reject(Error('PNG encoding failed'))),
      'image/png',
    ),
  );
}
let copyFeedbackTimer: ReturnType<typeof setTimeout> | undefined,
  copyPending = false;
async function copy() {
  if (copyPending) return;
  copyPending = true;
  clearTimeout(copyFeedbackTimer);
  const b = $('copy'),
    label = b.querySelector('span')!,
    svg = b.querySelector('svg')!,
    original = svg.dataset.original || (svg.dataset.original = svg.innerHTML);
  const feedback = (message: string, icon: string) => {
    label.textContent = message;
    svg.innerHTML = icon;
    b.setAttribute('aria-label', message);
    b.title = message;
  };
  feedback('Copy image', original);
  try {
    await navigator.clipboard.write([
      new ClipboardItem({ 'image/png': exportPNG() }),
    ]);
    feedback('Copied', '<path d="m5 12 4 4L19 6"/>');
    $('status').textContent = 'Copied PNG to clipboard';
  } catch (e) {
    feedback('Copy failed', '<path d="m6 6 12 12M18 6 6 18"/>');
    $('status').textContent = 'Copy failed: ' + String(e);
  } finally {
    copyPending = false;
    copyFeedbackTimer = setTimeout(
      () => feedback('Copy image', original),
      1600,
    );
  }
}
$('copy').onclick = () => void copy();
$('download').onclick = async () => {
  try {
    const url = URL.createObjectURL(await exportPNG());
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vrsm-clip.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (e) {
    $('status').textContent = String(e);
  }
};

type StoredItem = Omit<Item, 'image'> & { image?: Blob };
type Workspace = {
  id: string;
  updated: number;
  items: StoredItem[];
  serial: number;
  zoom: number;
  ox: number;
  oy: number;
  labels: boolean;
  identify: boolean;
  thumb?: Blob;
};
let workspaceFingerprint = '',
  workspaceId: string = crypto.randomUUID(),
  restoring = true,
  persistTimer: ReturnType<typeof setTimeout> | undefined,
  dbPromise: Promise<IDBDatabase> | undefined,
  writeQueue = Promise.resolve();
const bitmapBlobs = new WeakMap<ImageBitmap, Blob>();
function database() {
  return (dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('clip-workspaces', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('state');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}
async function loadRecords(): Promise<{
  active: string;
  records: Workspace[];
}> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const req = db.transaction('state').objectStore('state').get('workspaces');
    req.onsuccess = () => resolve(req.result || { active: '', records: [] });
    req.onerror = () => reject(req.error);
  });
}
async function putRecords(value: { active: string; records: Workspace[] }) {
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('state', 'readwrite');
    tx.objectStore('state').put(value, 'workspaces');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
async function bitmapBlob(image: ImageBitmap) {
  const cached = bitmapBlobs.get(image);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = image.width;
  c.height = image.height;
  c.getContext('2d')!.drawImage(image, 0, 0);
  const blob = await new Promise<Blob>((resolve, reject) =>
    c.toBlob(
      (b) => (b ? resolve(b) : reject(Error('Image storage failed'))),
      'image/png',
    ),
  );
  bitmapBlobs.set(image, blob);
  return blob;
}
function fingerprint() {
  return JSON.stringify(
    items.map(({ image, ...i }) => ({
      ...i,
      bitmap: image ? bitmapIdentity(image) : null,
    })),
  );
}
const bitmapIds = new WeakMap<ImageBitmap, number>();
let bitmapSerial = 0;
function bitmapIdentity(b: ImageBitmap) {
  let id = bitmapIds.get(b);
  if (id === undefined) {
    id = ++bitmapSerial;
    bitmapIds.set(b, id);
  }
  return id;
}
function persist() {
  if (restoring) return Promise.resolve();
  clearTimeout(persistTimer);
  const state = {
      id: workspaceId,
      updated: Date.now(),
      serial,
      zoom,
      ox,
      oy,
      labels: $<HTMLInputElement>('labels').checked,
      identify: $<HTMLInputElement>('identify').checked,
    },
    copy = snapshot(),
    key = fingerprint(),
    changed = key !== workspaceFingerprint;
  workspaceFingerprint = key;
  writeQueue = writeQueue
    .catch(() => {})
    .then(async () => {
      const old = await loadRecords();
      const records = old.records.slice(),
        index = records.findIndex((r) => r.id === state.id);
      if (copy.length) {
        const stored = await Promise.all(
          copy.map(async (i) => ({
            ...i,
            image: i.image ? await bitmapBlob(i.image) : undefined,
          })),
        );
        const record = {
          ...state,
          updated:
            changed || index < 0 ? state.updated : records[index].updated,
          items: stored,
        };
        if (index >= 0 && !changed) records[index] = record;
        else {
          if (index >= 0) records.splice(index, 1);
          records.unshift(record);
        }
      } else if (index >= 0) {
        records.splice(index, 1);
      }
      await putRecords({ active: state.id, records: records.slice(0, 5) });
    })
    .catch(() => {
      $('status').textContent = 'Local workspace could not be saved';
    });
  return writeQueue;
}
function schedulePersist() {
  if (restoring || drag) return;
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => void persist(), 250);
}
async function openRecord(r: Workspace) {
  restoring = true;
  try {
    const decoded = await Promise.all(
      r.items.map(async (i) => {
        const image = i.image ? await createImageBitmap(i.image) : undefined;
        if (image && i.image) bitmapBlobs.set(image, i.image);
        return { ...i, image };
      }),
    );
    items = decoded;
    workspaceFingerprint = fingerprint();
    workspaceId = r.id;
    serial = r.serial;
    zoom = r.zoom;
    ox = r.ox;
    oy = r.oy;
    selected = -1;
    multi.clear();
    past = [];
    future = [];
    draw();
  } finally {
    restoring = false;
  }
}
async function restoreWorkspace() {
  try {
    const data = await loadRecords();
    const r = data.records.find((r) => r.id === data.active);
    if (r) await openRecord(r);
  } catch {
    $('status').textContent = 'Local history unavailable';
  } finally {
    restoring = false;
  }
}
async function newWorkspace() {
  await persist();
  items = [];
  workspaceFingerprint = fingerprint();
  workspaceId = crypto.randomUUID();
  serial = 0;
  selected = -1;
  multi.clear();
  past = [];
  future = [];
  fit();
  await persist();
  await showHistory();
}
let historyUrls: string[] = [];
async function workspaceThumbnail(r: Workspace) {
  const decoded: Item[] = [];
  try {
    for (const i of r.items)
      decoded.push({
        ...i,
        image: i.image ? await createImageBitmap(i.image) : undefined,
      });
    syncAnnotations(decoded);
    const b = bounds(decoded),
      w = Math.max(1, b.r - b.x + 48),
      h = Math.max(1, b.b - b.y + 48),
      s = Math.min(360 / w, 300 / h, 1);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * s));
    c.height = Math.max(1, Math.ceil(h * s));
    const g = c.getContext('2d')!;
    g.fillStyle = '#242424';
    g.fillRect(0, 0, c.width, c.height);
    g.scale(s, s);
    g.translate(24 - b.x, 24 - b.y);
    for (const i of decoded) paint(g, i, false, compositionScale(decoded));
    return c;
  } finally {
    for (const i of decoded) i.image?.close();
  }
}
let historyRender = 0;
async function showHistory() {
  const revision = ++historyRender;
  const panel = $('workspace-history');
  if (panel.hidden) return;
  await writeQueue;
  const data = await loadRecords();
  const list = $('history-list');
  historyUrls.forEach(URL.revokeObjectURL);
  historyUrls = [];
  const fragment = document.createDocumentFragment();
  await Promise.all(
    data.records.map(async (r) => {
      const b = document.createElement('button');
      b.className = 'workspace-card' + (r.id === workspaceId ? ' current' : '');
      const preview = document.createElement('div');
      preview.className = 'workspace-preview';
      const thumbnail = workspaceThumbnail(r)
        .then((c) => {
          c.setAttribute('aria-label', 'Workspace composition preview');
          preview.replaceChildren(c);
        })
        .catch(() => {
          preview.textContent = 'Preview unavailable';
        });
      const label = document.createElement('span');
      label.textContent =
        r.items.filter((i) => i.kind === 'image').length +
        ' images' +
        (r.id === workspaceId ? ' · Current' : '');
      const date = document.createElement('small');
      date.textContent = new Date(r.updated).toLocaleString();
      b.append(preview, label, date);
      b.onclick = async () => {
        await persist();
        await openRecord(r);
        await persist();
        await showHistory();
      };
      fragment.append(b);
      await thumbnail;
    }),
  );
  if (revision !== historyRender || panel.hidden) return;
  if (!data.records.length) fragment.append('No saved workspaces yet.');
  list.replaceChildren(fragment);
}
$('new').onclick = () => void newWorkspace();
$('history-toggle').onclick = () => {
  const panel = $('workspace-history');
  panel.hidden = !panel.hidden;
  $('history-toggle').setAttribute('aria-expanded', String(!panel.hidden));
  if (!panel.hidden)
    void persist()
      .then(() => showHistory())
      .catch(() => {
        $('history-list').textContent = 'History unavailable';
      });
};
$('history-close').onclick = () => $('history-toggle').click();
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key.toLowerCase() === 'n') {
    e.preventDefault();
    void newWorkspace();
  }
});
$('identify').onchange = saveExportPreferences;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') void persist();
});

function saveExportPreferences() {
  try {
    localStorage.setItem(
      'clip-export-options',
      JSON.stringify({
        labels: $<HTMLInputElement>('labels').checked,
        identify: $<HTMLInputElement>('identify').checked,
      }),
    );
  } catch {}
  schedulePersist();
}
try {
  const prefs = JSON.parse(
    localStorage.getItem('clip-export-options') || 'null',
  );
  if (prefs) {
    $<HTMLInputElement>('labels').checked = prefs.labels !== false;
    $<HTMLInputElement>('identify').checked = prefs.identify !== false;
  }
} catch {}
function toggleExportPanel(open: boolean) {
  $('export-panel').hidden = !open;
  $('export-settings').setAttribute('aria-expanded', String(open));
}
$('export-settings').onclick = () =>
  toggleExportPanel($('export-panel').hidden);
document.addEventListener('pointerdown', (e) => {
  if (!(e.target as Element).closest('.export-options'))
    toggleExportPanel(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('export-panel').hidden) {
    toggleExportPanel(false);
    $('export-settings').focus();
  }
});
new ResizeObserver(draw).observe(canvas);
setTool('select');
draw();
void restoreWorkspace().finally(() =>
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const startup = document.getElementById('startup');
      startup?.classList.add('ready');
      startup?.setAttribute('aria-hidden', 'true');
    }),
  ),
);
