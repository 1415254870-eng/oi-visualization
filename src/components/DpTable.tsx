import { DPDiagram } from './DPDiagram';
import { useLayoutEffect, useRef } from 'react';
import type { Scene } from '../engine/types';
import { useTranslate } from '../i18n';
import './DpTable.css';

export function DpTable({ table, nodes }: { table: NonNullable<Scene['dpTable']>; nodes: Scene['nodes'] }) {
  const t = useTranslate();
  const { rows, columns, corner, sources } = table;
  const width = columns.length;
  const current = nodes.findIndex(n => n.state === 'active');
  const viewport = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const cell = el.querySelector<HTMLElement>('[data-state="result"]');
    el.scrollLeft = cell ? Math.max(0, cell.offsetLeft + cell.offsetWidth - el.clientWidth + 4) : 0;
  }, [table]);
  return <div className="dp-pair"><div className="dp-sheet">
    <div ref={viewport} className="dp-scroll">
      <table aria-label={t('动态规划表')}>
        <thead><tr><th>{t(corner)}</th>{columns.map((col, j) =>
          <th key={j} scope="col" className={current % width === j ? 'axis' : ''}>{t(col)}</th>)}</tr></thead>
        <tbody>{rows.map((row, i) => <tr key={i}>
          <th scope="row" className={Math.floor(current / width) === i ? 'axis' : ''}>{t(row)}</th>
          {columns.map((_, j) => {
            const index = i*width+j, value = nodes[index].value;
            const state = current === index && value !== '·' ? 'result' : sources.includes(index) ? 'source' : undefined;
            return <td key={j} data-length={value.length} data-state={state}>{value}</td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>
    <div className="dp-key"><span data-state="source">{t('读取')}</span>
      <span data-state="result">{t('当前结果')}</span><span>· {t('待计算')}</span></div>
  </div>
    {table.guide && <DPDiagram g={table.guide} current={current} values={nodes.map(n=>Number(n.value))}/>}
  </div>;
}
