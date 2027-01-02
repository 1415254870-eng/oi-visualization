import { useLayoutEffect, useRef } from 'react';
import type { Scene } from '../engine/types';
import { useTranslate } from '../i18n';
import './greedy.css';

export function ActivityDiagram({data,onSeek,speed=1,stepIndex}:{speed?:number;stepIndex?:number;data:NonNullable<Scene['activity']>;onSeek?:(step:number)=>void}) {
  const t=useTranslate();
  const {jobs,index,chosen,end,phase}=data;
  const chart=useRef<SVGSVGElement>(null);
  const previous=useRef<{step:number;ids:number[]}|null>(null);
  useLayoutEffect(()=>{
    if(stepIndex===undefined||!chart.current)return;
    const before=previous.current;
    const ids=jobs.map(v=>v.id);
    previous.current={step:stepIndex,ids};
    if(!before||Math.abs(before.step-stepIndex)!==1||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const animations:Animation[]=[];
    const duration=670/speed;
    const ease='cubic-bezier(.42,0,.58,1)';
    // Each sorted run keeps its internal order. Opposite runs use separate lanes.
    chart.current.querySelectorAll<SVGGElement>('.activity-track').forEach((row,p)=>{
      const old=before.ids.indexOf(ids[p]);
      if(old<0||old===p)return;
      const dy=(old-p)*45;
      const lane=dy>0?218:0;
      function move(selector:string,x:number,scale:number){
        const target=row.querySelector(selector)!;
        const transform=(y:number,split:boolean)=>
          `translate(${split?x:0}px,${y}px) scaleX(${split?scale:1})`;
        animations.push(target.animate([
          {transform:transform(dy,false),offset:0,easing:ease},
          {transform:transform(dy,true),offset:.24,easing:ease},
          {transform:transform(0,true),offset:.76,easing:ease},
          {transform:transform(0,false),offset:1},
        ],{duration}));
      }
      move('.activity-name',lane,1);
      move('.activity-bar',lane+48,.38);
    });
    return ()=>animations.forEach(animation=>animation.cancel());
  },[jobs,stepIndex]);
  const job=jobs[index], done=phase==='done';
  const limit=Math.max(1,...jobs.map(v=>v.t));
  const {sort,selectedAt}=data;
  const sorting=!!sort||phase==='input'||phase==='sorted';
  const a=sort&&jobs[sort.left], b=sort&&jobs[sort.right];
  const x=(v:number)=>100+v*300/limit;
  const h=jobs.length*45+52;
  const ticks=Array.from({length:limit+1},(_,v)=>v).filter(v=>limit<=10||v%2===0||v===limit);
  const last=jobs.find(v=>v.id===chosen.at(-1));
  const boundary=last?.t??-1;
  const result={input:'输入顺序',compare:'比较结束时间',merge:'合并写回',sorted:'按结束时间升序',check:'能否衔接？',accept:'选入',skip:'冲突，跳过',done:'最优安排'}[phase];
  return <div className="activity-panel">
    <div className="activity-heading">
      <strong>{job?'A'+job.id+'　':''}{t(result)}</strong>
      <span>{a&&b?`A${a.id} (${a.t}) ${a.t===b.t?'=':a.t<b.t?'<':'>'} A${b.id} (${b.t})`:
          sorting&&phase!=='sorted'?jobs.map(v=>v.t).join(' · '):job&&end<0?t('首个活动'):job?job.s+(phase==='check'?' ? ':job.s>=end?' ≥ ':' < ')+end:
        done?t('活动数量')+' '+chosen.length:jobs.map(v=>v.t).join(' ≤ ')}</span>
    </div>
    <div className="activity-body">
      <svg ref={chart} viewBox={`0 0 430 ${h}`} role="img" aria-label={t('活动时间轴')}>
        <text x="6" y="22">{t('活动')}</text>
        {ticks.map(v=><g key={v}>
          <text y="22" x={x(v)} textAnchor="middle">{v}</text>
          <line x1={x(v)} x2={x(v)} y1="30" y2={h-10} stroke="#dce3ee"/>
        </g>)}
        {jobs.map(({id,s,t:finish},p)=>{
          const current=p===index||p===sort?.left||p===sort?.right, accepted=chosen.includes(id);
          const rejected=!accepted&&(p<index||done||current&&phase==='skip');
          const y=0;
          const ink=sort&&p>=sort.lo&&p<sort.hi?(phase==='merge'||p<sort.mid?'#2255d4':'#7635b0'):accepted?'#08765b':rejected?'#b74c21':current?'#2255d4':'#617995';
          return <g key={id} className="activity-track" style={{transform:`translateY(${53+45*p}px)`}}>
            {current&&<rect y={y-21} width="429" height="42" fill={ink} opacity=".08" rx="7"/>}
            <g className="activity-name">
            <text x="5" y={y+5} fontWeight="700" fill={ink}>A{id}</text>
            <text x="34" y={y+5} fontSize="13">{s}–{finish}</text>
            <text x="80" y={y+5} fontWeight="700" fill={ink}>{accepted?'✓':rejected?'×':current?(sorting?'↓':'?'):''}</text>
            </g>
            <g className="activity-bar">
            {s===finish?<circle cx={x(s)} cy={y} r="6" fill={ink}/>:
              <rect x={x(s)} y={y-9} width={x(finish)-x(s)} height="18" rx="5" fill={ink} opacity={rejected && !current ? 0.4 : 1}/>}
            {sorting&&<circle cx={x(finish)} cy={y} r="5" stroke="white" strokeWidth="1.5" fill={ink}/>}
            {current&&phase==='skip'&&<line x1={x(s)} x2={x(Math.min(end,finish))} y1={y} y2={y} stroke="white" strokeDasharray="3 4" strokeWidth="3"/>}
            </g>
          </g>;
        })}
        {boundary>=0&&<line x1={x(boundary)} x2={x(boundary)} y1="28" y2={h-9} stroke="#9a5802" strokeWidth="2.3" strokeDasharray="5 3"/>}
      </svg>
      {sorting?<aside className="activity-order">
        <strong>{t(sort?'合并序列':'结束时间')}</strong>
        {(sort?sort.output:jobs.map(v=>v.id)).map(id=>{
          const v=jobs.find(j=>j.id===id)!;
          return <div key={id} className={id===sort?.output.at(-1)&&a?'picked':''}>A{id}　<b>{v.t}</b></div>;
        })}
        {a&&b&&<small>{t('本次写入')} A{sort?.output.at(-1)}</small>}
      </aside>:<aside>
        <strong>{t('最早可用时间')}　{last?.t??'—'}</strong>
        <div>{t('已选活动')} · {chosen.length}</div>
        {chosen.map((id,p)=>{const v=jobs.find(j=>j.id===id)!;return <button type="button" key={v.id} onClick={()=>onSeek?.(selectedAt[p])}>
          <b>A{v.id}</b>　{v.s} → {v.t}</button>})}
        {chosen.length>0&&<small>{t('点击活动回看选入时刻')}</small>}
      </aside>}
    </div>
    <div className="sort-help">{t(sorting?(phase==='compare'?'蓝、紫表示左右两段。比较两端指针的结束时间，同分先看开始时间，再看原编号。':'圆点标出结束时间。先按结束时间排序，再依次选择能衔接的活动。'):'竖虚线是下一次可开始的时间。开始时间等于它也能选入。绿色表示已选，橙色表示冲突。')}</div>
  </div>;
}

export function HuffmanMerge({data,position}:{data:NonNullable<Scene['huffmanMerge']>;position:number}) {
  const t=useTranslate();
  const {round,left,right,parent,a,b,sums}=data;
  return <div className="hf-merge">
    <strong>#{round}　{t(parent?'合并后重新入队':'取出队首两棵树')}</strong>
    <svg viewBox="0 0 240 104" role="img" aria-label={left+' + '+right+' = '+(a+b)}>
      <path d="M53 72 L120 24 L187 72" fill="none" stroke="#647893" strokeWidth="2" strokeDasharray={parent?undefined:'5 4'}/>
      <text x="66" y="49">0</text><text x="174" y="49">1</text>
      {[[left,a,53,82],[right,b,187,82],[parent??'?',a+b,120,21]].map(([label,value,x,y],p)=>
        <g key={p} transform={`translate(${x},${y})`}>
          <rect x="-48" y="-17" width="96" height="34" rx="9" fill={p===2?'#dcf4e9':'#eeedfe'}/>
          <text y="5" fontWeight="700" fill={p===2?'#09664d':'#423796'}>{label} · {value}</text>
        </g>)}
    </svg>
    {parent&&<div>{parent} → {t('队列位置')} {position}</div>}
    <div>{t('累计合并代价')}　<b>{sums.length>1?sums.join(' + ')+' = '+sums.reduce((a,b)=>a+b,0):sums[0]??0}</b></div>
  </div>;
}
