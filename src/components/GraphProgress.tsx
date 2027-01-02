import type { Scene } from '../engine/types';
import { useTranslate } from '../i18n';
import './graph-progress.css';

export function EdgeOrder({ scene }: { scene: Scene }) {
  const t = useTranslate();
  const edges = scene.edgeOrder ?? [];
  const prim = !!scene.primTable;
  const selected = edges.find(e => e.state === 'check');
  return <section className="graph-progress">
    <h3>{t(prim ? '本轮跨集合边' : '全部边')} <small>{t('边权升序')} ↑</small></h3>
    <ol className="rank-list">
      {edges.map(({ label, weight, state }, i) =>
        <li key={label} className={'rank-' + state}>
          <small>{i+1}</small><b>{label}</b><strong>{weight}</strong>
          <span>{state === 'tree' ? '✓' : state === 'reject' ? '×' : state === 'check' ? '◀' : ''}</span>
        </li>)}
    </ol>
    <div className="rank-note">{!edges.length ? t('无候选边') : prim
      ? (selected ? t('最小候选') + ' ' + selected.label : '✓ ' + edges[0].label + ' ' + t('已选入'))
      : t('◀ 考察　✓ 选入　× 成环')}</div>
  </section>;
}

export function DistanceQueue({ data }: { data: NonNullable<Scene['shortestPath']> }) {
  const t = useTranslate();
  return <section className="graph-progress">
    <h3>{t('小根堆')} <small>dist ↑</small></h3>
    <ol className="rank-list distances">
      {data.queue.map(({vertex, distance, changed}, i) =>
        <li key={vertex} className={i === 0 ? 'rank-check' : changed ? 'rank-tree' : ''}>
          <small>{i+1}</small><b>{vertex}</b><strong>{distance}</strong>
          <span>{i === 0 ? t('堆顶') : changed ? '↓' : ''}</span>
        </li>)}
    </ol>
    <div className="rank-note">{data.popped && <b>{t('刚出堆')} {data.popped}　</b>}
      {data.queue.length ? t('同距按顶点编号排序') : t('堆为空')}</div>
  </section>;
}

export function BellmanPanel({ data }: { data: NonNullable<Scene['bellman']> }) {
  const t = useTranslate();
  const { source, rows, minimum, history, negative } = data;
  return <section className="graph-details time-panel bellman-panel">
    <h3>{t('距离升序')} <small>{t('源点')} {source}</small></h3>
    <div className="time-formula">{negative ? t('存在可达负权环，仅显示估计值') :
      <>{t('最小距离（不含源点）')}　{minimum.length ? minimum.join('、') + ' = ' + history.at(-1)?.distance : '—'}</>}</div>
    <table><thead><tr><th>{t('顶点')}</th><th>dist ↑</th><th>{t('前驱')}</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.vertex} className={minimum.includes(row.vertex) ? 'time-now' : ''}>
        <th>{row.vertex}</th><td>{row.distance ?? '∞'}{row.changed && <b style={{color:'var(--ok)'}}> ↓</b>}</td>
        <td>{row.predecessor ?? '—'}</td>
      </tr>)}</tbody>
    </table>
    <p className="graph-detail-note">{t('黄圈标出最小点，↓ 表示本步更新。仍按原顺序松弛每条边。')}</p>
    <h3>{t('最小点变化记录')}</h3>
    <table><thead><tr><th>{t('轮次')}</th><th>{t('松弛边')}</th><th>{t('最小点')}</th><th>dist</th></tr></thead>
      <tbody>{history.map((entry, i) => <tr key={i}>
        <td>{entry.round}</td><td>{entry.edge}</td><td>{entry.vertices.join('、')}</td><td>{entry.distance}</td>
      </tr>)}</tbody>
    </table>
  </section>;
}

export function Timing({ data, activity = false }: { data: NonNullable<Scene['timing']>; activity?: boolean }) {
  const t = useTranslate();
  const { current, events, phase, activities, candidates } = data;
  const earlyPass = phase === 've';
  const event = events[current];
  return <section className="graph-details time-panel">
    {!activity && <><h3>{t('事件发生时间')}</h3>
    <table><thead><tr><th>{t('事件')}</th><th>{t('最早')} ve</th><th>{t('最迟')} vl</th><th>vl − ve</th></tr></thead>
      <tbody>{events.map(({name,early,late},i) =>
        <tr key={name} className={current === i ? 'time-now' : early !== null && early === late ? 'time-zero' : ''}>
          <th>{name}</th><td>{early ?? '—'}</td><td>{late ?? '—'}</td>
          <td>{early !== null && late !== null ? late-early : '—'}</td>
        </tr>)}</tbody>
    </table>
    <div className="time-formula">{event
      ? <>{earlyPass ? 've' : 'vl'}[{event.name}] = {candidates.length > 0 && (earlyPass ? 'max' : 'min') + '(' + candidates.join(', ') + ') = '}{earlyPass ? event.early : event.late}</>
      : t('正推取最大值，逆推取最小值')}</div></>}
    {activity && <>
      <h3>{t('活动开始时间')} <small>{t('零余量为关键活动')}</small></h3>
      <table><thead><tr><th>{t('活动')}</th><th>{t('最早')} e</th><th>{t('最迟')} l</th><th>{t('余量')}</th></tr></thead>
        <tbody>{activities.map(({name,early,late},i) =>
          <tr key={name} className={early===late?'time-zero':''}>
            <th>{phase==='act' && i===activities.length-1 && '▸'}{name}</th>
            <td>{early}</td><td>{late}</td><td>{late-early}</td>
          </tr>)}</tbody>
      </table>
    </>}
  </section>;
}
