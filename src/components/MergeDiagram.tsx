import { useId } from 'react';
import type { Scene } from '../engine/types';
import { useTranslate } from '../i18n';
import './merge.css';

export function MergeDiagram({ scene, data }: { scene: Scene; data: NonNullable<Scene['merge']> }) {
  const t = useTranslate();
  const marker = useId();
  const { start, end, ends, heads, target, from, copy } = data;
  const main = data.original ?? scene.nodes.map(node => node.value);
  const slots = Array.from({ length: end - start + 1 }, (_, i) => i + start);
  const names = ['i', 'j', 'k'];
  const group = (x: number) => ends.findIndex(last => x <= last);
  const xPos = (x: number) => (x - start + 0.5) * 100 / slots.length + '%';
  const dest = copy ?? target;
  const src = copy ?? from;
  const filled = slots.filter(x => scene.aux?.nodes[x].value !== '').length;
  const tone = (x: number) => ends.length > 1 ? ' run-' + group(x) : '';
  return <div className="merge-view">
    <div className="merge-label"><strong>{t(data.original ? '原数组' : '主数组 A')}</strong>
      <span>{copy === undefined ? `n = ${main.length}` : `B[${copy}] → A[${copy}] = ${main[copy]}`}</span>
    </div>
    <div className="merge-row">
      {main.map((v, x) => <div key={x} className={'merge-cell' +
        (x < start || x > end ? ' outside' : copy !== undefined && x <= copy ? (x === copy ? ' written current' : ' written') : tone(x))}>
        {v}<small>{x}</small>
      </div>)}
    </div>
    <div className="merge-label">
      <strong>{t('当前区间 A')} [{start}, {end}]</strong>
      <span>{heads?.map((h, p) => <b className={'run-' + p} key={p}>{names[p]} {h > ends[p] ? t('已取完') : '= ' + h}</b>)}</span>
    </div>
    <div className="merge-track" style={{ maxWidth: slots.length * 62 }}>
      <div className="merge-row">
        {slots.map(x => {
          const p = group(x), head = heads?.[p];
          return <div key={x} className={'merge-cell' + tone(x) + (x === head ? ' head' : '') +
            (head !== undefined && x < head ? ' faded' : '') + (x === src ? ' selected' : '')}>
            <em>{x === head ? names[p] + ' ↓' : x}</em>{scene.nodes[x].value}
          </div>;
        })}
      </div>
      <div className="merge-gap">
        {src !== undefined && dest !== undefined &&
          <svg key={src + '-' + dest + '-' + copy} width="100%" height="44" aria-hidden="true">
            <defs><marker id={marker} orient="auto" markerWidth="5" markerHeight="5" refX="4" refY="2.5">
              <path d="M0 0L5 2.5L0 5Z" fill="currentColor"/>
            </marker></defs>
            <line x1={xPos(src)} y1={copy === undefined ? 4 : 40} x2={xPos(dest)} y2={copy === undefined ? 40 : 4}
              stroke="currentColor" strokeWidth="2" markerEnd={`url(#${marker})`} pathLength="1"/>
          </svg>}
      </div>
      <div className="merge-row">
        {slots.map(x => <div key={x} className={'merge-cell buffer' + (scene.aux?.nodes[x].value ? ' filled' : '') +
          (dest === x ? ' selected' : '')}>{scene.aux?.nodes[x].value}
          <small>{target === x ? '↑ t' : x}</small>
        </div>)}
      </div>
    </div>
    <div className="merge-label"><strong>{t('辅助数组 B')} · {filled}/{slots.length}</strong>
      <span>{copy !== undefined ? `B[${copy}] → A[${copy}]` : from !== undefined ? `A[${from}] = ${scene.nodes[from].value} → B[${target}]` :
        target !== undefined && target <= end ? `t = ${target}` : ''}</span>
    </div>
  </div>;
}
