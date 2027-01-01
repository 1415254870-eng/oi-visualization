import { useLayoutEffect, useRef } from 'react';
import type { Scene, SceneNode } from '../engine/types';
import { useTranslate } from '../i18n';
import './heap.css';

function position(i: number) {
  const level = Math.floor(Math.log2(i + 1));
  const count = 2 ** level;
  return { x: (i + 1.5 - count) * 560 / count, y: 32 + level * 78 };
}

export function HeapDiagram({ nodes, heap, capacity, speed = 1, stepIndex }: {
  speed?: number; stepIndex?: number;
  nodes: SceneNode[]; heap: NonNullable<Scene['heap']>; capacity: number;
}) {
  const t = useTranslate();
  const { size, queue } = heap;
  const tree = nodes.slice(0, size);
  const adjusting = tree.some((n, i) => i > 0 && Number(n.value) > Number(tree[(i - 1) >> 1].value));
  const height = position(capacity - 1).y + 45;
  const view = useRef<HTMLDivElement>(null);
  const previous = useRef<{ nodes: SceneNode[]; size: number; step: number } | null>(null);
  useLayoutEffect(() => {
    const root = view.current;
    if (!root || stepIndex === undefined) return;
    const before = previous.current;
    previous.current = { nodes, size, step: stepIndex };
    if (!before || before.step + 1 !== stepIndex || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const duration = 680 / speed;
    const animations: Animation[] = [];
    function play(el: Element, frames: Keyframe[]) {
      animations.push(el.animate(frames, { duration, easing: 'ease-in-out' }));
    }
    const groups = root.querySelectorAll<SVGGElement>('.heap-node');
    const cells = root.querySelectorAll<HTMLElement>('.heap-array > div');
    const swapping = tree.filter(n => n.state === 'insert').length === 2;
    const leaving = before.size === size + 1 && (queue || size > 0);
    const translate = (x: number, y: number) => `translate(${x}px,${y}px)`;
    const arrive = [{ opacity: 0 }, { opacity: 0, offset: .78 }, { opacity: 1 }];
    if (leaving) {
      const dest = queue ? root.querySelector('.heap-sequence b:last-child') : cells[size];
      const svg = root.querySelector('svg')!;
      const matrix = svg.getScreenCTM();
      if (dest && matrix) {
        const box = dest.getBoundingClientRect();
        const end = new DOMPoint(box.x + box.width / 2, box.y + box.height / 2).matrixTransform(matrix.inverse());
        const ghost = root.querySelector<SVGGElement>('.heap-exit')!;
        const tail = position(size);
        play(ghost, [
          { transform: translate(tail.x, tail.y), opacity: 1 },
          { transform: translate(tail.x, height - 6), opacity: 1, offset: .28 },
          { transform: translate(end.x, end.y) + ' scale(.65)', opacity: 1, offset: .82 },
          { transform: translate(end.x, end.y) + ' scale(.65)', opacity: 0 },
        ]);
        if (queue) play(dest, arrive);
      }
    }
    groups.forEach(el => {
      const i = Number(el.dataset.index);
      const j = before.nodes.findIndex(n => n.id === nodes[i].id);
      if (j === i) {
        if (swapping) play(el, [{ opacity: 1 }, { opacity: .18, offset: .18 }, { opacity: .18, offset: .82 }, { opacity: 1 }]);
        return;
      }
      if (j < 0) {
        play(el, [{ transform: 'translateY(-22px) scale(.55)', opacity: 0 }, { transform: 'none', opacity: 1 }]);
        return;
      }
      const a = position(j), b = position(i);
      const dx = a.x - b.x, dy = a.y - b.y;
      const length = Math.hypot(dx, dy);
      const bend = Math.min(55, length * .42) / length;
      // 两个结点沿同一椭圆的相对两侧转半圈，任意时刻都关于中点对称。
      const frames = Array.from({ length: 33 }, (_, k) => {
        const theta = Math.PI * k / 32;
        const along = (1 + Math.cos(theta)) / 2;
        const across = bend * Math.sin(theta);
        return { transform: translate(dx * along - dy * across, dy * along + dx * across) };
      });
      play(el, frames);
      const color = before.nodes[j].state === 'active' ? '#6444c1' : '#bc6000';
      play(el.querySelector('circle')!, [{ fill: color }, { fill: color, offset: .85 }, { fill: '#225efc' }]);
      const number = cells[i].querySelector('span')!;
      const shift = cells[j].offsetLeft - cells[i].offsetLeft;
      const lane = Math.sign(shift) * 17;
      play(number, [
        { transform: translate(shift, 0) },
        { transform: translate(shift * .9, lane), offset: .2 },
        { transform: translate(shift * .1, lane), offset: .8 },
        { transform: translate(0, 0) },
      ]);
    });
    return () => { animations.forEach(a => a.cancel()); };
  }, [nodes, size, speed, stepIndex, queue, height]);
  const legend = [['active', '当前结点'], ['compare', '正在比较'], ['insert', '交换 / 补位'], ['sorted', queue ? '已出队' : '已归位']];
  return <div className="heap-view" ref={view}>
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
      {tree.map((_, i) => {
        const { x, y } = position(i);
        return <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="23" fill="var(--code-bg)" stroke="var(--faint)" strokeDasharray="4 4"/>
          <text className="heap-index" y="39">[{i}]</text>
        </g>;
      })}
      {tree.map((n, i) => ({ n, i }))
        .sort((a, b) => Number(a.n.state === 'insert') - Number(b.n.state === 'insert'))
        .map(({ n, i }) => {
        const { x, y } = position(i);
        return <g key={n.id} transform={`translate(${x} ${y})`}>
          <g data-index={i} className={'heap-node ' + n.state}>
            <circle r="24"/>
            <text y="5" fontSize={n.value.length > 3 ? 15 : 18}>{n.value}</text>
          </g>
        </g>;
      })}
      {!size && <text x="280" y={height / 2} fill="var(--ok)">{t(queue ? '队列已空' : '排序完成')}</text>}
      <g className="heap-exit" opacity="0" aria-hidden="true"><circle r="23" fill="var(--ok)"/>
        <text y="5" fontSize="15" fill="white">{queue ? queue.output.at(-1) : nodes[size]?.value}</text>
      </g>
    </svg>
    <div className="heap-heading"><strong>{t('堆数组')}</strong>
      {!queue && <span>{t('已归位')} {nodes.length - size}</span>}
    </div>
    <div className="heap-array">
      {Array.from({ length: capacity }, (_, i) => <div key={i} className={nodes[i]?.state ?? 'vacant'}>
        <span>{nodes[i]?.value}</span><small>{i}</small>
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
