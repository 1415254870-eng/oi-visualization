import { useId } from 'react';
import { useTranslate } from '../i18n';
import type { EdgeState, Scene, ScenePlane } from '../engine/types';

const lessonColors: Record<EdgeState, string> = {
  active: '#225EFC', candidate: '#B35D08', tree: '#18734F',
  default: '#74839A', reject: '#A94548', removed: '#8A96A8',
};

export function TeachingLegend({ items }: { items: NonNullable<NonNullable<Scene['teaching']>['legend']> }) {
  const t = useTranslate();
  return <>{items.map(({ state, label }) => <span key={label} className="legend-item">
    <i className={`teaching-swatch ${state}`} style={{ color: lessonColors[state] }} />{t(label)}
  </span>)}</>;
}

export function TeachingStep({ teaching }: { teaching: NonNullable<Scene['teaching']> }) {
  const t = useTranslate();
  return <div className="teaching-step" aria-label={t('本步说明')}>
    <p className="teaching-title">{t(teaching.title)}</p>
    <p>{t(teaching.detail)}</p>
    {!!teaching.facts?.length && <dl className="teaching-facts">
      {teaching.facts.map(({ label, value }) => <div key={label}><dt>{t(label)}</dt><dd>{t(value)}</dd></div>)}
    </dl>}
  </div>;
}

const WIDTH = 480, HEIGHT = 286, PAD = 48;

export function PlaneSvg({ scene, plane }: { scene: Scene; plane: ScenePlane }) {
  const t = useTranslate();
  const marker = useId();
  const coord = Object.values(plane.coordinates);
  const xs = coord.map(p => p.x), ys = coord.map(p => p.y);
  const x0 = Math.min(0, ...xs), y0 = Math.min(0, ...ys);
  const x1 = Math.max(0, ...xs), y1 = Math.max(0, ...ys);
  const scale = Math.min((WIDTH - 2 * PAD) / Math.max(x1 - x0, 1), (HEIGHT - 2 * PAD) / Math.max(y1 - y0, 1));
  const x = (v: number) => WIDTH / 2 + (v - (x0 + x1) / 2) * scale;
  const y = (v: number) => HEIGHT / 2 - (v - (y0 + y1) / 2) * scale;
  const groups = new Map<string, Scene['nodes']>();
  for (const node of scene.nodes) {
    const p = plane.coordinates[node.id], key = `${p.x},${p.y}`;
    const group = groups.get(key) ?? [];
    group.push(node);
    groups.set(key, group);
  }
  return <svg className="teaching-plane" role="img" aria-label={t('平面坐标图')} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={WIDTH}>
    <defs>
      {(['active', 'candidate'] as const).map(state => <marker key={state} id={`${marker}-${state}`}
        viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M1 1L9 5L1 9" fill="none" stroke={lessonColors[state]} strokeWidth="1.5" />
      </marker>)}
    </defs>
    <g className="teaching-axes" aria-hidden="true">
      <path d={`M20 ${y(0)}H${WIDTH - 20} M${x(0)} ${HEIGHT - 18}V18`} />
      <text x={WIDTH - 17} y={y(0) + 4}>x</text>
      <text x={x(0) + 6} y={17}>y</text>
      <text x={x(0) - 12} y={y(0) + 14}>0</text>
    </g>
    {plane.boxes?.map(box => {
      const a = plane.coordinates[box.from], b = plane.coordinates[box.to];
      const color = lessonColors[box.state];
      return <rect key={box.from} x={Math.min(x(a.x), x(b.x))} y={Math.min(y(a.y), y(b.y))}
        width={Math.max(1, Math.abs(a.x - b.x) * scale)} height={Math.max(1, Math.abs(a.y - b.y) * scale)}
        fill={color} fillOpacity={0.09} stroke={color} strokeDasharray="4 3" />;
    })}
    {scene.edges?.map((e, i) => {
      const a = plane.coordinates[e.from], b = plane.coordinates[e.to];
      const state = e.state ?? 'default', color = lessonColors[state];
      const dx = x(b.x) - x(a.x), dy = y(b.y) - y(a.y), length = Math.hypot(dx, dy);
      if (length === 0) return null;
      const trim = e.directed ? Math.min(9, length / 3) / length : 0;
      return <line key={`${e.from}-${e.to}-${i}`} x1={x(a.x)} y1={y(a.y)}
        x2={x(b.x) - dx * trim} y2={y(b.y) - dy * trim} stroke={color} strokeWidth={3}
        strokeDasharray={state === 'candidate' ? '6 4' : undefined}
        markerEnd={e.directed ? `url(#${marker}-${state})` : undefined} />;
    })}
    {plane.intersection && <circle cx={x(plane.intersection.x)} cy={y(plane.intersection.y)} r={7}
      fill={lessonColors.tree} stroke="white" strokeWidth={2}><title>{t('交点')}</title></circle>}
    {[...groups.values()].map(group => {
      const p = plane.coordinates[group[0].id], active = group.some(n => n.state === 'active');
      const name = group.map(n => n.value).join('/');
      const tx = x(p.x), ty = y(p.y);
      return <g key={group[0].id} className="teaching-point">
        <circle cx={tx} cy={ty} r={active ? 7 : 5}
          fill={active ? lessonColors.active : 'white'} stroke={active ? lessonColors.active : lessonColors.default} strokeWidth={2} />
        <text x={tx + 10} y={ty - 11}>{name}<tspan dx={4} className="teaching-coordinate">{group[0].label}</tspan></text>
      </g>;
    })}
  </svg>;
}
