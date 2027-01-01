import type { Scene, SceneNode } from '../engine/types';
import { useTranslate } from '../i18n';
import './heap.css';

function position(i: number) {
  const level = Math.floor(Math.log2(i + 1));
  const count = 2 ** level;
  return { x: (i + 1.5 - count) * 560 / count, y: 32 + level * 78 };
}

export function HeapDiagram({ nodes, heap, capacity }: {
  nodes: SceneNode[]; heap: NonNullable<Scene['heap']>; capacity: number;
}) {
  const t = useTranslate();
  const { size, queue } = heap;
  const tree = nodes.slice(0, size);
  const adjusting = tree.some((n, i) => i > 0 && Number(n.value) > Number(tree[(i - 1) >> 1].value));
  const height = position(capacity - 1).y + 45;
  const legend = [['active', '当前结点'], ['compare', '正在比较'], ['insert', '交换 / 补位'], ['sorted', queue ? '已出队' : '已归位']];
  return <div className="heap-view">
    <div className="heap-heading"><strong>{t(adjusting ? '大根堆 · 调整中' : '大根堆')}</strong>
      <span>{t('堆长度')} {size} / {capacity}</span>
      <span>{t('堆顶')} {tree[0]?.value ?? '—'}</span>
    </div>
    <svg viewBox={`0 0 560 ${height}`} className="heap-tree" role="img" aria-label={t('大根堆')}>
      {tree.map((n, i) => {
        if (!i) return null;
        const p = (i - 1) >> 1;
        const a = position(p), b = position(i);
        const hot = n.state !== 'default' && tree[p].state !== 'default';
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
          stroke={hot ? n.state === 'insert' ? 'var(--accent)' : '#d98715' : 'var(--faint)'} strokeWidth={hot ? 4 : 1.7}/>;
      })}
      {tree.map((n, i) => {
        const { x, y } = position(i);
        return <g key={n.id} className={'heap-node ' + n.state} style={{ transform: `translate(${x}px,${y}px)` }}>
          <circle r="24"/>
          <text y="5" fontSize={n.value.length > 3 ? 15 : 18}>{n.value}</text>
          <text className="heap-index" y="39">[{i}]</text>
        </g>;
      })}
      {!size && <text x="280" y={height / 2} fill="var(--ok)">{t(queue ? '队列已空' : '排序完成')}</text>}
    </svg>
    <div className="heap-heading"><strong>{t('堆数组')}</strong>
      {!queue && <span>{t('已归位')} {nodes.length - size}</span>}
    </div>
    <div className="heap-array">
      {Array.from({ length: capacity }, (_, i) => <div key={i} className={nodes[i]?.state ?? 'vacant'}>
        {nodes[i]?.value}<small>{i}</small>
      </div>)}
    </div>
    {queue && <div className="heap-sequence">
      <strong>{t(queue.pending.length ? '待入队' : '出队顺序')}</strong>
      {(queue.pending.length ? queue.pending : queue.output).map((v, i) =>
        <b key={i} className={queue.pending.length ? 'default' : 'sorted'}>{v}</b>)}
      {!queue.pending.length && !queue.output.length && '—'}
    </div>}
    <div className="heap-key">{legend.map(([state, label]) =>
      <span key={state}><i className={state}/>{t(label)}</span>)}</div>
  </div>;
}
