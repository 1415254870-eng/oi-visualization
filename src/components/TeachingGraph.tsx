import { useId } from 'react';
import { useTranslate } from '../i18n';
import type { EdgeState, Scene, SceneTeaching } from '../engine/types';
import { GraphDetails } from './GraphDetails';
import './TeachingGraph.css';

export { PlaneSvg } from './GeometryPlane';

const ink = {
  active: '#225EFC', candidate: '#B65A05', tree: '#13795B',
  default: '#8595AE', reject: '#A14D19', removed: '#98A6BA',
};
const wash = {
  active: '#EAF1FF', candidate: '#FFF2DC', tree: '#E0F6ED',
  default: '#FFFFFF', reject: '#FFF2DC', removed: '#F2F5F9',
};

export function TeachingLegend({ items }: { items: NonNullable<SceneTeaching['legend']> }) {
  const t = useTranslate();
  return <>{items.map(({ state, label }) => <span key={label} className="legend-item">
    <i className={`teaching-swatch ${state}`} style={{ color: ink[state] }} />{t(label)}
  </span>)}</>;
}

function directions(text: string) {
  const [forward, reverse] = text.split(' / ');
  return <><span className="flow-forward">{forward}</span> / <span className="flow-reverse">{reverse}</span></>;
}

export function TeachingStep({ teaching, splitDirections }: { teaching: SceneTeaching; splitDirections?: boolean }) {
  const t = useTranslate();
  return <div className="teaching-step" aria-label={t('本步说明')}>
    <p className="teaching-title">{t(teaching.title)}</p>
    <p>{t(teaching.detail)}</p>
    {!!teaching.facts?.length && <dl className={splitDirections ? "teaching-facts flow-changes" : "teaching-facts"}>
      {teaching.facts.map(({ label, value }) => <div key={label}><dt>{splitDirections ? directions(label) : t(label)}</dt><dd>{splitDirections ? directions(value) : t(value)}</dd></div>)}
    </dl>}
  </div>;
}

function VisitOrder({ scene }: { scene: Scene }) {
  const t = useTranslate();
  const search = scene.flow?.search;
  const queue = search ? search.mode === 'BFS' : scene.aux?.layout === 'queue';
  const route = search?.seen ?? scene.traversal!.order;
  const label = search ? (queue ? 'BFS 队列' : 'DFS 调用栈') : scene.aux!.label;
  const slots = search ? search.pending.map(id => ({id, state: id === search.current ? 'active'
    : id === search.probe?.[1] ? 'insert' : 'default'})) : scene.aux!.nodes;
  return <div className="visit-order">
    <div aria-label={t(label)}>
      <span className="visit-label">{t(label)}</span>
      <span className="visit-direction">{t(queue ? '队头' : '栈底')}</span>
      <div className="visit-slots">
        {slots.map(n => <b key={n.id} data-state={n.state}>{scene.nodes.find(v => v.id === n.id)?.value}</b>)}
        {!slots.length && <span>{t(queue ? '空队列' : '调用栈为空')}</span>}
      </div>
      <span className="visit-direction">{t(queue ? '队尾' : '栈顶')}</span>
    </div>
    <div>
      <span className="visit-label">{t(search ? '发现顺序' : '访问顺序')}</span>
      <div className="visit-sequence">{route.length ? route.map((v, i) =>
        <span key={v}>{i > 0 && <i>→</i>}<b>{v}</b></span>) : t('尚未访问')}</div>
    </div>
  </div>;
}

type Point = { x: number; y: number };
const W = 420, H = 240;
function positions(nodes: Scene['nodes']) {
  const points: Record<string, Point> = {};
  nodes.forEach((node, i) => {
    const angle = 2 * Math.PI * i / nodes.length;
    const p = node.at ?? (nodes.length === 1 ? { x: .5, y: .5 }
      : { x: .5 + .45 * Math.sin(angle), y: .5 - .46 * Math.cos(angle) });
    points[node.id] = { x: 31 + (W - 62) * p.x, y: 31 + (H - 62) * p.y };
  });
  return points;
}

// 反向边出现前就留出弯道，余量变化时原来的数字不会跳到另一侧。
function lane(a: Point, b: Point, bend: number, directed: boolean) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const cx = mx - bend * dy / length, cy = my + bend * dx / length;
  const trim = (p: Point, r: number) => {
    const k = r / (Math.hypot(cx - p.x, cy - p.y) || 1);
    return `${p.x + (cx - p.x) * k} ${p.y + (cy - p.y) * k}`;
  };
  return { d: `M${trim(a, 21)} Q${cx} ${cy} ${trim(b, directed ? 24 : 21)}`,
    x: mx + (cx - mx) * .62, y: my + (cy - my) * .62 };
}

function NetworkSvg({ scene, actual }: { scene: Scene; actual: boolean }) {
  const t = useTranslate();
  const id = useId();
  const { nodes, edges = [], distanceMatrix: matrix, flow, matching, traversal } = scene;
  const points = positions(nodes);
  const focus = traversal?.focus;
  const segments = edges.flatMap(e => {
    const cap = flow?.channels.find(c => c.from === e.from && c.to === e.to);
    if (actual && !cap) return [];
    const from = points[e.from], to = points[e.to];
    const cut = !!cap && flow?.reachable?.includes(e.from) && !flow.reachable.includes(e.to);
    const reverse = flow && !cap;
    const probing = focus && [e.from,e.to].includes(focus.from) && [e.from,e.to].includes(focus.to);
    const changed = cap && cap.used > 0;
    const attempt = matching?.route.findIndex((v, i, path) => v === e.from && path[i + 1] === e.to);
    const reroute = matching?.route.findIndex((v, i, path) => v === e.to && path[i + 1] === e.from);
    const back = reroute !== undefined && reroute >= 0;
    const pathIndex = back ? reroute : attempt;
    const trying = pathIndex !== undefined && pathIndex >= 0;
    const probe = flow?.search?.probe;
    const state: EdgeState = cut || (probe && probe[0] === e.from && probe[1] === e.to) ? 'candidate' : actual ? changed ? 'tree' : 'default'
      : reverse ? flow?.search ? 'default' : 'tree' : probing ? focus.action === 'skip' ? 'candidate' : 'active'
      : e.state === 'reject' ? 'default' : e.state ?? 'default';
    const directed = !!e.directed || trying || !!probing;
    const swap = back || (probing && focus.from === e.to);
    const curve = lane(swap ? to : from, swap ? from : to, flow && !actual ? 28 : 0, directed);
    const part = flow?.route.indexOf(e.from) ?? -1;
    const occurrences = matrix?.legs?.map(path => path.findIndex((v, i) => v === e.from && path[i + 1] === e.to));
    const shared = occurrences?.every(i => i >= 0);
    const position = occurrences && matrix?.legs ? occurrences[0] >= 0 ? occurrences[0]
      : occurrences[1] + matrix.legs[0].length - 1 : 0;
    const running = probing || trying || state === 'active' || (state === 'candidate' && !cut)
      || (flow?.sent && !actual && part >= 0 && flow.route[part + 1] === e.to);
    const dashed = (matching && state === 'candidate') || state === 'removed' || reverse ||
      (probing && (focus.action === 'skip' || focus.action === 'return'));
    const label = actual && cap ? `${cap.used}/${cap.capacity}` : e.label;
    return [{ ...curve, from: e.from, to: e.to, state, label, directed, running, dashed, shared,
      emphasis: !['default', 'removed'].includes(state),
      delay: trying ? pathIndex * 240 : part > 0 ? part * 165 : position * 165 }];
  }).sort((a, b) => Number(a.emphasis) - Number(b.emphasis));

  return <svg className="lesson-network" role="img" aria-label={t(scene.teaching!.title)} viewBox={`0 0 ${W} ${H}`} width={W}>
    <defs>
      {Object.entries(ink).map(([name, color]) => <marker key={name} id={id + name} viewBox="0 0 10 10" refX="9" refY="5"
        markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto">
        <path d="M0 0L10 5L0 10L2 5Z" fill={color}/>
      </marker>)}
    </defs>
    {segments.map(s => <g key={s.from + '>' + s.to} data-edge={s.from + '>' + s.to} data-state={s.state}>
      {s.emphasis && <path d={s.d} fill="none" stroke="#fbfdff" strokeWidth="8"/>}
      <path d={s.d} fill="none" stroke={ink[s.state]} strokeWidth={s.emphasis ? 3.5 : 1.8}
        strokeDasharray={s.dashed ? '6 5' : undefined} markerEnd={s.directed ? `url(#${id + s.state})` : undefined}/>
      {s.shared && <path className="shared-segment" d={s.d} fill="none" stroke={ink.candidate} strokeWidth={3.5} strokeDasharray="6 5"/>}
      {s.running && <path key={s.d + s.state + scene.teaching!.title} className="network-motion" d={s.d} pathLength={1} fill="none"
        stroke={ink[s.state]} strokeLinecap="round" strokeWidth="7" style={{ animationDelay: s.delay + 'ms' }}/>}
    </g>)}
    {segments.map(s => {
      if (!s.label) return null;
      const width = Math.max(24, 10 * s.label.length + 9);
      return <g key={s.from + '>' + s.to} transform={`translate(${s.x} ${s.y})`} className="edge-value">
        <rect x={-width/2} y="-12" width={width} height="24" rx="7"
          stroke={s.emphasis ? ink[s.state] : '#C9D3E3'} fill={wash[s.state]}/>
        <text fill={s.emphasis ? ink[s.state] : '#43546F'}>{s.label}</text>
      </g>;
    })}
    {nodes.map((n, i) => {
      const p = points[n.id];
      const hot = n.id === traversal?.current || n.id === flow?.search?.current || i === matrix?.k || flow?.reachable?.includes(n.id);
      const paired = matching && edges.some(e => e.state === 'tree' && (e.from === n.id || e.to === n.id));
      const inspect = focus && n.id === (focus.action === 'return' ? focus.from : focus.to);
      const state: EdgeState = hot ? 'active' : inspect ? 'candidate' : paired || flow?.search?.seen.includes(n.id) || (traversal && n.state === 'visited') ? 'tree'
        : n.state === 'active' || i === matrix?.i ? 'active' : i === matrix?.j ? 'candidate' : 'default';
      return <g key={n.id} className="network-node" data-node={n.value} data-state={state} transform={`translate(${p.x} ${p.y})`}>
        {(hot || inspect) && <circle r="26" fill={ink[state]} opacity=".13"/>}
        <circle r="20" fill={hot ? ink.active : wash[state]} stroke={ink[state]} strokeWidth={hot || inspect ? 2.8 : 2}/>
        <text fill={hot ? 'white' : state === 'default' ? '#34465F' : ink[state]}>{n.value}</text>
        {flow && n.label && <text className="vertex-label" y="38">{t(n.label)}</text>}
        {matching && <text className="vertex-label" x={i < 2 ? -50 : 50} fill={paired ? ink.tree : '#607289'}>
          {t(paired ? '已配' : '空闲')}</text>}
      </g>;
    })}
  </svg>;
}

export function TeachingNetwork({ scene, actual }: { scene: Scene; actual: boolean }) {
  return <div className={'network-board' + (scene.distanceMatrix ? ' with-matrix' : '')}>
    <NetworkSvg scene={scene} actual={actual} />
    {(scene.traversal || scene.flow?.search) && <VisitOrder scene={scene} />}
    {scene.distanceMatrix && <GraphDetails scene={scene}/>}
  </div>;
}
