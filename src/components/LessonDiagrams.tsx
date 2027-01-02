import { useId } from 'react';
import type { Scene } from '../engine/types';
import { useTranslate } from '../i18n';
import './lesson-diagrams.css';

type Data<K extends keyof Scene> = { data: NonNullable<Scene[K]> };

export function VectorRows({ scene, data }: Data<'vector'> & { scene: Scene }) {
  const t = useTranslate();
  const { pairs, index, current, reverse, appended } = data;
  const name = (i: number) => scene.nodes[i].value;
  const next = pairs[index]?.[reverse ? 0 : 1];
  return <div className="lesson-diagram vectors">
    <div className="edge-list">{pairs.map(([a,b], k) =>
      <span key={k} className={k === index ? 'focus' : k < index ? 'ok' : ''}>{name(a)}–{name(b)}</span>)}</div>
    <code>{current < 0 ? 'vector<vector<int>> g(' + scene.nodes.length + ');'
      : `g[${current}].push_back(${next});` + (appended ? ' ✓' : '')}</code>
    {scene.adjacency?.map((row, i) => <div key={i} className={'vector-line' + (row.active ? ' active-row' : '')}>
      <strong>{name(i)} · g[{i}]</strong>
      {row.neighbors.map((id, k) => <b key={id} className={row.inserted === id ? 'ok pop' : ''}>
        {name(Number(id.slice(1)))}<small>[{k}]</small>
      </b>)}
      {row.active && !appended ? <b className="pending">{name(next)}</b> : !row.neighbors.length && '∅'}
      <small>size = {row.neighbors.length}</small>
    </div>)}
    <small>{t('按读边顺序尾插')} · A = 0, B = 1, …</small>
  </div>;
}

export function RodDiagram({ data, nodes }: Data<'rod'> & { nodes: Scene['nodes'] }) {
  const t = useTranslate();
  const { price, i, j, first, cuts, anchor } = data;
  const n = price.length, tracing = cuts.length > 0;
  const length = tracing || !i ? n : i;
  const parts = tracing ? cuts : j ? [j] : [];
  const rest = length - parts.reduce((a,b) => a+b, 0);
  const dp = (x: number) => Number(nodes[x].value);
  const complete = (x: number) => x === 0 || first[x] > 0;
  const trials = Array.from({length: tracing ? n : j}, (_, k) => k + 1);
  const labels = [t('长度'), 'price', 'dp', 'first'];
  return <div className="lesson-diagram rod-view">
    <header><strong>{t(tracing ? '还原切法' : '钢管切割')} · {length}</strong>
      <span>{tracing ? parts.join(' + ') + (rest ? ' + ?' : '') : j ? 'j = ' + j + ' · i − j = ' + rest : 'n = ' + n}</span>
    </header>
    <div className="rod-pipe" style={{width: length / n * 100 + '%'}}>
      {parts.map((v,k) => <b key={k} style={{flex:v}} className={'piece piece-' + k % 2}>{v}</b>)}
      {rest > 0 && <b className="piece rest" style={{flex:rest}}>{rest}</b>}
    </div>
    <div className="rod-ruler">{Array.from({length:n+1},(_,x)=><span key={x}>{x}</span>)}</div>
    <div className="lesson-math">{tracing ? parts.map(v=>price[v-1]).join(' + ') + (rest ? ' + dp[' + rest + ']' : '') + ' = ' + dp(n)
      : j ? `price[${j}] + dp[${rest}] = ${price[j-1]} + ${dp(rest)} = ${price[j-1]+dp(rest)}`
      : i ? `dp[${i}] = max(price[j] + dp[${i} − j])` : 'dp[0] = 0'}</div>
    <table><tbody>{labels.map((label,r)=><tr key={r}><th>{label}</th>
      {nodes.map((_,x)=><td key={x} className={r === 2 && x === i ? 'focus' :
        r === 1 && j === x && j ? 'price' : r === 2 && j && x === i-j ? 'ok' :
        r === 3 && x === i && first[x] ? 'price' : ''}>
        {r === 0 ? x : r === 1 ? price[x-1] ?? '—' : r === 2 ? complete(x) ? dp(x) : '·' : first[x] || '·'}
      </td>)}</tr>)}</tbody></table>
    <header><strong>{t('首段试切收益')} · i = {tracing ? n : i}</strong>
      <span>{t('当前最优')} {dp(tracing ? n : i)}</span></header>
    <div className="rod-trials">{trials.map(k=>{
      const x = tracing ? n : i, v = price[k-1] + dp(x-k);
      return <div key={k} className={first[x]===k ? 'ok' : !tracing && k===j && anchor==='try' ? 'price' : ''}>
        <small>j={k}</small><b>{v}</b>{first[x]===k && '✓'}</div>;
    })}</div>
  </div>;
}

export function StringDiagram({ data, scene, onSeek }: Data<'strings'> & { scene: Scene; onSeek?: (index: number) => void }) {
  const t = useTranslate();
  const { main, pattern, i, j, offset, anchor, oldJ, count } = data;
  const build = count === undefined, kmp = !!scene.aux;
  const done = ['fail','found','kmpDone'].includes(anchor);
  const hit = anchor === 'found' || anchor === 'kmpFound' || (anchor === 'kmpDone' && !!scene.output?.values.length);
  const cmp = ['cmp','kmpCmp','nextCmp'].includes(anchor) && j >= 0;
  const same = main[i] === pattern[j];
  const matched = hit ? pattern.length : done ? 0 : Math.max(0,j);
  const cols = main.length + pattern.length;
  const top = build ? 'T' : 'S', bottom = build ? 'T′' : 'T';
  const fallback = oldJ !== undefined;
  const starts = scene.output?.values ?? [];
  const result = anchor === 'kmpDone' ? (starts.length ? t('完整匹配') + ' × ' + starts.length : t('匹配失败')) :
    anchor === 'found' ? t('匹配起点') + ' = ' + offset : hit ? t('匹配成功') : anchor === 'fail' ? t('匹配失败') :
    fallback ? kmp ? `i = ${i} · j ← next[${oldJ}] = ${j} · → ${oldJ-j}` :
      `i: ${i-1+oldJ} → ${i} · j: ${oldJ} → 0 · → 1` :
    cmp ? `${top}[${i}] = ${main[i]} ${same ? '=' : '≠'} ${pattern[j]} = ${bottom}[${j}]` :
    anchor === 'initNext' ? 'next[0] = −1' : j < 0 ? 'j = −1  →  i + 1, j = 0' : build ? `next[${i}] = ${j}` : `i = ${i} · j = ${j}`;
  const lookup = oldJ ?? (build ? i : j);
  const row = (text: string[], lower: boolean) => <div className="string-line">
    <strong>{lower ? bottom : top}</strong>
    <div className="string-track" style={{transform: lower ? 'translateX(' + offset*100/cols + '%)' : undefined}}>
      {text.map((c,x)=>{
        const p = lower ? x : x - offset;
        const head = !done && !hit && (lower ? x === j : x === i);
        const start = !lower && scene.output?.values.includes(String(x));
        return <b key={x} data-match-start={start || undefined} style={{width: 100/cols+'%'}} className={head ? cmp && !same ? 'miss' : 'focus' :
          p >= 0 && p < matched ? 'ok' : start ? 'price' : ''}>
          <small>{x}</small>{c}{head && <em>{lower ? '↑ j' : 'i ↓'}</em>}
        </b>;
      })}
    </div>
  </div>;
  return <div className="lesson-diagram string-view">
    <header><strong>{build ? t('求 next') : kmp ? 'KMP' : 'BF'}</strong>
      <span>{t('对齐位置')} {offset}　{build ? t('公共前后缀长度') + ' ' + matched : t('比较次数') + ' ' + count}</span></header>
    {kmp && !build && <div className="kmp-record output-sequence">
      <strong>{t('完整匹配')} × {starts.length}</strong>
      <span>{t('起点')}</span>
      {starts.length ? starts.map((value, index) => {
        const step = data.hitSteps?.[index];
        const range = `S[${value}…${Number(value) + pattern.length - 1}]`;
        return <button key={value} className="aux-cell" disabled={!onSeek || step === undefined}
          title={range} aria-label={t('回看匹配') + ' ' + range} aria-current={hit && offset===Number(value) ? 'step' : undefined}
          onClick={() => { if (step !== undefined) onSeek?.(step); }}>{value}</button>;
      }) : '—'}
      {!!starts.length && onSeek && <small>{t('点击起点回看')}</small>}
    </div>}
    <div className="string-board">
      {row(main,false)}
      <div className="string-bridge">{cmp && <b className={same ? 'equal' : 'unequal'} style={{left:(i+.5)*100/cols+'%'}}>{same?'=':'≠'}</b>}</div>
      {row(pattern,true)}
    </div>
    <div className={'lesson-math ' + (cmp && !same ? 'miss' : hit ? 'ok' : '')}>{result}</div>
    {scene.aux && <table><tbody>
      <tr><th>k</th>{scene.aux.nodes.map((v,x)=><td key={v.id}>{x}</td>)}</tr>
      <tr><th>next[k]</th>{scene.aux.nodes.map((v,x)=><td key={v.id} className={!done && x===lookup ? 'focus' : ''}>{v.value}</td>)}</tr>
    </tbody></table>}
    <div className="lesson-key"><span className="ok">{t(build?'公共前后缀':'已匹配字符')}</span><span className="focus">{t('正在比较')}</span><span className="miss">{t('失配')}</span></div>
  </div>;
}

export function MachineDiagram({data}: Data<'machine'>) {
  const t = useTranslate(), id = useId();
  const { pattern, text, from, to, c, pos, table, hits } = data;
  const states = [0,1,2], x = (s:number) => 70 + 166*s;
  const seq = pos < 0 ? [...pattern.slice(0,from),c] : text.slice(0,pos+1);
  const mid = (x(from)+x(to))/2, loop = from===to;
  const dir = Math.sign(to-from);
  const path = loop ? `M${mid-20} 67 c-55 -70 95 -70 40 0` :
    `M${x(from)+dir*21} ${88-dir*19} Q${mid} ${88-dir*90} ${x(to)-dir*22} ${88-dir*20}`;
  return <div className="lesson-diagram machine-view">
    <header><strong>{t('模式串')} T = {pattern.join('')}</strong><span>δ(q{from}, {c}) = q{to}</span></header>
    <div className="machine-text"><strong>S</strong>{text.map((v,k)=><b key={k} className={k===pos?'focus':k<=pos && k>pos-to?'ok':''}>{v}<small>{k}</small></b>)}</div>
    <svg viewBox="0 0 472 173" role="img" aria-label={t('状态转移')}>
      <defs><marker id={id} refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L6 3L0 6Z" fill="var(--accent)"/></marker></defs>
      <path d={path} stroke="var(--accent)" strokeWidth="2.5" markerEnd={'url(#'+id+')'} fill="none"/>
      {states.map(q=><g key={q} transform={`translate(${x(q)} 88)`}>
        <circle r="27" fill={q===to?'var(--accent)':q===from?'var(--ok-soft)':'var(--bg)'} stroke={q===from?'var(--ok)':'var(--accent)'} strokeWidth="2"/>
        {q===2 && <circle r="22" stroke={q===to?'white':'var(--accent)'} fill="none"/>}
        <text y="5" textAnchor="middle" fill={q===to?'white':'var(--text)'}>q{q}</text>
        <text y="48" textAnchor="middle" fontSize="14" fill="var(--muted)">{pattern.slice(0,q).join('')||'ε'}</text>
      </g>)}
      <text x={mid} y={loop?17:from<to?27:161} fontWeight="700" textAnchor="middle" fill="var(--accent)">{loop?c:from<to?c+' →':'← '+c}</text>
    </svg>
    <div className="lesson-math">{seq.slice(0,seq.length-to).join('')}<b className="ok">{seq.slice(seq.length-to).join('')||'ε'}</b>　→　q{to}</div>
    <table><tbody><tr><th>δ</th>{[0,1,2,3].map(v=><th key={v} className={c===v?'price':''}>{v}</th>)}</tr>
      {table.map((line,q)=><tr key={q}><th className={q===from?'price':''}>q{q}</th>
        {line.map((v,k)=><td key={k} className={q===from&&k===c?'focus':''}>{v===null?'·':'q'+v}</td>)}</tr>)}</tbody></table>
    <header><strong>{t('匹配起点')}</strong><span>[{hits.join(', ')}]</span></header>
  </div>;
}
