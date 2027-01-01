import { useId } from 'react';
import { useTranslate } from '../i18n';
import type { PlanePoint, Scene, ScenePlane } from '../engine/types';
import './GeometryPlane.css';

const W = 424, H = 256, PAD = 42;
const ink = '#33465F', blue = '#225EFC', amber = '#B65A05', green = '#13795B';
const color = { active: blue, tree: green, candidate: amber, default: ink, reject: amber, removed: ink };
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi));
const det = (a: PlanePoint, b: PlanePoint, c: PlanePoint) =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

type Box = PlanePoint & { w: number; h: number };
const overlaps = (a: Box, b: Box) =>
  2 * Math.abs(a.x - b.x) < a.w + b.w + 4 && 2 * Math.abs(a.y - b.y) < a.h + b.h + 4;

// 优先把标签放在点集外侧，密集时再寻找空位并引出细线。
function placeLabel(p: PlanePoint, w: number, occupied: Box[]): Box {
  const h = 24, sx = p.x < W / 2 ? -1 : 1, sy = p.y < H / 2 ? -1 : 1;
  const at = (x: number, y: number) => ({
    x: clamp(x, 4 + w / 2, W - 4 - w / 2), y: clamp(y, 4 + h / 2, H - 4 - h / 2), w, h,
  });
  const free = (b: Box) => !occupied.some(other => overlaps(b, other));
  const dx = sx * (w / 2 + 12), dy = sy * (h / 2 + 12);
  for (const [x, y] of [[dx, 0], [0, dy], [dx, dy], [-dx, 0], [0, -dy], [-dx, dy], [dx, -dy], [-dx, -dy]]) {
    const box = at(p.x + x, p.y + y);
    if (free(box)) return box;
  }
  let best = at(p.x, p.y), distance = Infinity;
  for (let x = w / 2; x < W; x += 8) for (let y = h / 2; y < H; y += 8) {
    const box = at(x, y), d = Math.hypot(p.x - box.x, p.y - box.y);
    if (d < distance && free(box)) { best = box; distance = d; }
  }
  return best;
}

// 用入射方向的延长线作起点，避免把凸包的转角画成三角形内角。
function turnGuide(a: PlanePoint, b: PlanePoint, c: PlanePoint, pivot: PlanePoint, marker: string, occupied: Box[]) {
  const u = { x: b.x - a.x, y: b.y - a.y }, v = { x: c.x - pivot.x, y: c.y - pivot.y };
  const len = Math.hypot(u.x, u.y), len2 = Math.hypot(v.x, v.y);
  const r = Math.min(33, len * .55, len2 * .55, pivot.y - 23);
  const cross = u.x * v.y - u.y * v.x;
  if (r < 8 || Math.abs(cross) < 1e-6) return null;
  const x = pivot.x + r * u.x / len, y = pivot.y + r * u.y / len;
  const endX = pivot.x + r * v.x / len2, endY = pivot.y + r * v.y / len2;
  const arc = `M${x},${y} A${r},${r} 0 0 ${cross > 0 ? 1 : 0} ${endX},${endY}`;
  const arrow = Math.hypot(x - endX, y - endY) > 12;
  const start = Math.atan2(u.y, u.x), sweep = Math.atan2(cross, u.x * v.x + u.y * v.y);
  for (let i = 0; i <= 12; i++) {
    const theta = start + i * sweep / 12;
    occupied.push({ x: pivot.x + r * Math.cos(theta), y: pivot.y + r * Math.sin(theta), w: 10, h: 10 });
  }
  return <g className="geometry-turn" key={arc}>
    {pivot === b && <path d={`M${b.x} ${b.y} l${(r + 3) * u.x / len} ${(r + 3) * u.y / len}`}
      stroke={blue} strokeDasharray="4 3" strokeWidth="1.6" />}
    <path d={`${arc} L${pivot.x} ${pivot.y} Z`} fill={blue} fillOpacity=".12" />
    <path d={arc} stroke={ink} strokeWidth="2" fill="none" pathLength={1}
      markerEnd={arrow ? `url(#${marker}-default)` : undefined} />
  </g>;
}

export function PlaneSvg({ scene, plane, onSeek }: { scene: Scene; plane: ScenePlane; onSeek?: (index: number) => void }) {
  const marker = useId(), t = useTranslate();
  const { coordinates: points, intersection, boxes, polar } = plane;
  const edges = scene.edges ?? [];
  const coords = Object.values(points), xs = coords.map(p => p.x), ys = coords.map(p => p.y);
  const span = Math.max(1, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const range = (values: number[]) => Math.max(...values.map(Math.abs)) <= 2 * span
    ? [Math.min(0, ...values), Math.max(0, ...values)] : [Math.min(...values), Math.max(...values)];
  const [x0, x1] = range(xs), [y0, y1] = range(ys);
  const scale = Math.min((W - 2 * PAD) / Math.max(x1 - x0, 1), (H - 2 * PAD) / Math.max(y1 - y0, 1));
  const ox = (W - (x0 + x1) * scale) / 2, oy = (H + (y0 + y1) * scale) / 2;
  const project = (p: PlanePoint) => ({ x: ox + p.x * scale, y: oy - p.y * scale });
  const at = Object.fromEntries(Object.entries(points).map(([id, p]) => [id, project(p)]));
  const unit = [.25, .5, 1, 2, 5, 10].find(step => step * scale >= 26) ?? 10;
  const grid = unit * scale;

  const base = edges.find(e => e.state === 'active'), next = edges.find(e => e.state === 'candidate');
  const vectors = !!base?.directed;
  const hull = !base || base.to === next?.from;
  const focus = new Set(scene.nodes.filter(n => n.state === 'active').map(n => n.id));
  const reference = !hull && !vectors && focus.size ? (focus.has(base.from) ? next : base) : undefined;
  const turn = base && next && (vectors || hull) ? det(points[base.from], points[base.to], points[next.to]) : 0;
  // 共线时没有唯一交点，标出两段公共的部分，包含只接触一个端点的情况。
  const overlap = !hull && !vectors && !reference && !boxes && !intersection
    ? coords.filter(p => edges.every(e => {
      const a = points[e.from], b = points[e.to];
      return !det(a, b, p) && (p.x - a.x) * (p.x - b.x) <= 0 && (p.y - a.y) * (p.y - b.y) <= 0;
    })).sort((a, b) => a.x - b.x || a.y - b.y).map(project)
    : [];
  const hit = intersection ? project(intersection) : overlap.length &&
    overlap[0].x === overlap.at(-1)!.x && overlap[0].y === overlap.at(-1)!.y ? overlap[0] : null;
  const boundary = edges.filter(e => e.state === 'tree');
  const retained = new Set(boundary.flatMap(e => [e.from, e.to]));
  const closed = boundary.length > 2 && boundary.at(-1)!.to === boundary[0].from && !base;
  const showComponents = vectors && focus.size === 3 && scene.teaching?.facts?.length === 2;
  const groups = new Map<string, Scene['nodes']>();
  for (const n of scene.nodes) {
    const p = points[n.id], key = `${p.x},${p.y}`;
    groups.set(key, [...(groups.get(key) ?? []), n]);
  }
  const occupied: Box[] = [
    ...Object.values(at).map(p => ({ ...p, w: 16, h: 16 })),
    { x: W - 10, y: oy, w: 19, h: 20 }, { x: ox, y: 10, w: 20, h: 19 },
  ];
  if (hit) occupied.push({ ...hit, w: 24, h: 24 });
  // 连线与转角同样要让出位置，尤其是凸包内部点的坐标标注。
  for (const e of edges) {
    const a = at[e.from], b = at[e.to], count = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 6);
    for (let k = 1; k < count; k++) {
      occupied.push({ x: a.x + (b.x - a.x) * k / count, y: a.y + (b.y - a.y) * k / count, w: 5, h: 5 });
    }
  }
  const guide = turn && base && next && !showComponents
    ? turnGuide(at[base.from], at[base.to], at[next.to], at[next.from], marker, occupied) : null;
  const origin = polar && at[polar.pivot];
  const target = polar?.sweep && polar.current ? at[polar.current] : undefined;
  let rays = null;
  if (polar && origin && target) {
    const {x,y} = origin;
    const r = Math.min(36, W - x - 9, Math.hypot(target.x-x, target.y-y)*.75);
    const theta = Math.atan2(y-target.y, target.x-x);
    const arc = `M${x+r} ${y} A${r} ${r} 0 0 0 ${x+r*Math.cos(theta)} ${y-r*Math.sin(theta)}`;
    const end = Math.min(W-8, x+95);
    occupied.push({x:(x+end)/2, y, w:end-x, h:10}, {x, y:y-r/2, w:2*r, h:r});
    rays = <g className="polar-sweep" key={polar.current}>
      {polar.rows.map(row => <line key={row.id} x1={x} y1={y} x2={at[row.id].x} y2={at[row.id].y}
        stroke="#99aed0" strokeWidth="1.6" strokeDasharray="4 3"/>)}
      <path d={`M${x} ${y} H${end}`} stroke={blue} strokeWidth="2" markerEnd={`url(#${marker}-active)`}/>
      {theta > 0 && <g className="geometry-turn">
        <path d={`${arc} L${x} ${y} Z`} fill={amber} opacity=".13"/>
        <path d={arc} stroke={amber} strokeWidth="2" fill="none" pathLength={1}
          markerEnd={r*theta > 14 ? `url(#${marker}-candidate)` : undefined}/>
      </g>}
      <line className="geometry-edge" pathLength="1" x1={x} y1={y} x2={target.x} y2={target.y} stroke={amber} strokeWidth="3"/>
    </g>;
  }
  const labels = [...groups.values()].map(group => {
    const id = group[0].id, p = at[id], active = group.some(n => focus.has(n.id));
    const name = group.map(n => n.value).join('/');
    let note = group[0].label ?? '', tone = retained.has(id) ? green : group[0].state === 'compare' ? amber : ink;
    if (base && [base.from, base.to].includes(id)) tone = blue;
    else if (next && [next.from, next.to].includes(id)) tone = amber;
    if (polar?.sweep && id === polar.pivot) tone = blue;
    if (polar?.sweep && id === polar.current) tone = amber;
    if (reference && active) {
      const a = points[reference.from], b = points[reference.to], side = det(a, b, points[id]);
      note = t(a.x === b.x && a.y === b.y ? '零向量' : side > 0 ? '左侧 +' : side < 0 ? '右侧 −' : '共线 0');
    } else if (hull && base?.to === id) {
      note = t(turn > 0 ? '左转·保留' : turn < 0 ? '右转·弹出' : '共线·弹出');
      tone = turn > 0 ? green : amber;
    } else if (vectors && id === base?.from && next && focus.has(next.to) && focus.size === 1) {
      note = t(group.length > 1 ? '零向量' : turn > 0 ? '左转' : turn < 0 ? '右转' : '共线');
    }
    const width = 18 + name.length * 11 + [...note].reduce((w, c) =>
      w + (/\p{Script=Han}/u.test(c) ? 15 : /[(), ·]/.test(c) ? 5 : 9), 0);
    const box = placeLabel(p, width, occupied);
    occupied.push(box);
    return { id, name, note, p, active, tone, box };
  });
  const ticks = [];
  const clear = (x: number, y: number) => x >= 12 && y >= 8 && x < W - 12 && y < H - 8
    && !occupied.some(b => overlaps(b, { x, y, w: 20, h: 14 }))
    && !(showComponents && edges.some(e => Math.abs(x - at[e.to].x) < 12
      && (y - at[e.from].y) * (y - at[e.to].y) < 0));
  for (let i = Math.min(x0, y0); i <= Math.max(x1, y1); i++) {
    if (i % unit) continue;
    const x = ox + i * scale, y = oy - i * scale;
    if (i >= x0 && i <= x1 && clear(x, oy + 15)) {
      ticks.push(<text key={`x${i}`} x={x} y={oy + 19}>{i}</text>);
    }
    if (i && i >= y0 && i <= y1 && clear(ox - 17, y)) {
      ticks.push(<text key={`y${i}`} x={ox - 17} y={y + 4}>{i}</text>);
    }
  }

  return <><svg className="teaching-plane" role="img" aria-label={t('平面坐标图')} viewBox={`0 0 ${W} ${H}`} width={W}>
    <defs>
      <pattern id={`${marker}-grid`} x={ox} y={oy} width={grid} height={grid} patternUnits="userSpaceOnUse">
        <path d={`M${grid} 0H0V${grid}`} fill="none" stroke="#DFE8F5" strokeWidth="1.5" />
      </pattern>
      {(['active', 'candidate', 'default'] as const).map(state => <marker key={state} id={`${marker}-${state}`}
        viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0 0L10 5L0 10L2 5Z" fill={color[state]} />
      </marker>)}
    </defs>
    <g className="geometry-grid" aria-hidden="true">
      <rect width={W} height={H} fill={`url(#${marker}-grid)`} />
      <path d={`M0 ${oy} H${W - 21} l-6 -4 m6 4 l-6 4 M${ox} ${H} V18 l-4 5 m4 -5 l4 5`}
        stroke="#93A8C2" strokeWidth="1.4" fill="none" />
      <text x={W - 10} y={oy + 5}>x</text><text x={ox} y={13}>y</text>
      <g className="geometry-ticks">{ticks}</g>
    </g>
    {rays}
    {closed && <polygon points={boundary.map(e => `${at[e.from].x},${at[e.from].y}`).join(' ')} fill={green} fillOpacity=".12" />}
    {boxes?.map(box => {
      const a = at[box.from], b = at[box.to];
      return <rect key={box.from} x={Math.min(a.x, b.x)} y={Math.min(a.y, b.y)}
        width={Math.max(1, Math.abs(a.x - b.x))} height={Math.max(1, Math.abs(a.y - b.y))}
        fill={color[box.state]} fillOpacity=".1" stroke={color[box.state]} strokeDasharray="4 3" />;
    })}
    {reference && <line x1={at[reference.from].x} y1={at[reference.from].y} x2={at[reference.to].x} y2={at[reference.to].y}
      stroke={color[reference.state!]} strokeWidth="13" strokeLinecap="round" opacity=".12" />}
    {showComponents && edges.map(e => <path key={e.to} d={`M${at[e.from].x} ${at[e.from].y} H${at[e.to].x} V${at[e.to].y}`}
      fill="none" stroke={color[e.state!]} strokeWidth="1.6" strokeDasharray="3 3" />)}
    {edges.map(e => {
      const a = at[e.from], b = at[e.to], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
      if (!len) return null;
      const direction = (e.directed || reference === e || (hull && (e === base || e === next))) && len > 32;
      const trim = direction ? 9 / len : 0;
      return <line key={`${e.state}-${e.from}-${e.to}`} x1={a.x} y1={a.y}
        x2={b.x - dx * trim} y2={b.y - dy * trim} stroke={color[e.state ?? 'default']} strokeWidth="3"
        className={e.state === 'tree' ? 'geometry-edge' : undefined} pathLength={e.state === 'tree' ? 1 : undefined}
        strokeDasharray={e.state === 'candidate' ? '7 4' : undefined}
        markerEnd={direction ? `url(#${marker}-${e.state})` : undefined} />;
    })}
    {guide}
    {!hit && overlap.length > 0 && <line x1={overlap[0].x} y1={overlap[0].y} x2={overlap.at(-1)!.x}
      y2={overlap.at(-1)!.y} stroke={green} strokeWidth="6" strokeLinecap="round"><title>{t('重合部分')}</title></line>}
    {labels.map(({ id, p, active, name, note, box, tone }) => {
      const x = clamp(p.x, box.x - box.w / 2, box.x + box.w / 2), y = clamp(p.y, box.y - box.h / 2, box.y + box.h / 2);
      return <g className="teaching-point" key={id} fill={tone}>
        {Math.hypot(x - p.x, y - p.y) > 19 && <line x1={x} y1={y} x2={p.x} y2={p.y} stroke={tone} strokeOpacity=".6" />}
        {active && <circle cx={p.x} cy={p.y} r="11" fill={tone} opacity=".14" />}
        <circle cx={p.x} cy={p.y} r={active ? 6 : 5} fill={active || retained.has(id) ? tone : '#FFF'} stroke={tone} strokeWidth="2.2" />
        <rect x={box.x - box.w / 2} y={box.y - box.h / 2} width={box.w} height={box.h} rx="6"
          stroke={tone} strokeOpacity={active ? .4 : .16} fill="#FFF" />
        <text x={box.x} y={box.y + 5} textAnchor="middle">{name}
          <tspan className="teaching-coordinate" dx="5">{note}</tspan>
        </text>
      </g>;
    })}
    {hit && <g className="geometry-intersection">
      <circle cx={hit.x} cy={hit.y} r="14" fill={green} opacity=".18" />
      <circle cx={hit.x} cy={hit.y} r="7"
        fill={green} stroke="white" strokeWidth="2"><title>{t('交点')}</title></circle>
    </g>}
  </svg>
  {polar && <div className="polar-order">
    <div className="polar-heading">
      <strong>{t('极角升序')} · {t('基准点')} {polar.pivot}</strong>
      {onSeek && <span>{t('点击点名回看射线')}</span>}
    </div>
    <table aria-label={t('极角排序')}>
      <tbody>
        <tr><th scope="row">{t('扫描顺序')}</th>{polar.rows.map(({id},i) =>
          <th key={id} scope="col" data-current={polar.current === id}>
            {onSeek ? <button type="button" onClick={() => onSeek(i+1)}>{id}</button> : id}
          </th>)}</tr>
        <tr><th scope="row">{t('极角')}</th>{polar.rows.map(row =>
          <td key={row.id} data-current={polar.current === row.id}>{row.degrees}°</td>)}</tr>
        <tr><th scope="row">{t('距离平方')}</th>{polar.rows.map(row =>
          <td key={row.id} data-current={polar.current === row.id}>{row.distance2}</td>)}</tr>
      </tbody>
    </table>
  </div>}
  </>;
}
