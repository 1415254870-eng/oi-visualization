import type { DesignGuide, Scene } from '../engine/types';
import { useTranslate } from '../i18n';
import './design.css';

export function DesignDiagram({scene,data:g}:{scene:Scene;data:DesignGuide}) {
  const t=useTranslate();
  const a=scene.nodes.map(x=>Number(x.value));
  if(g.kind==='factorial')return <div className="design-formula">{t(g.returning?'向上返回':'递归展开')}　{g.formula}</div>;
  if(g.kind==='hiring'){
    const {i,order,phase,previous,hires}=g;
    const id=(x:number)=>'#'+(order[x]+1);
    const current=hires.at(-1)??-1, comparing=phase==='compare';
    const decided=phase==='decision';
    const max=Math.max(1,...a);
    const status=(x:number)=>x===i&&comparing?'面试中':x===current?'在任':hires.includes(x)?'曾录用':
      phase==='done'||x<=i?'未录用':'待面试';
    const verdict=phase==='ready'?'按随机顺序面试':phase==='done'?'最终人选':comparing?'是否录用？':
      previous<0?'首次录用':current===i?'替换在任者':'保留原人选';
    return <div className="design-panel">
      <div className="design-head"><strong>{t('面试进度')}　{phase==='done'?a.length:i+1} / {a.length}</strong>
        <b>{t('雇佣次数')}　{hires.length}</b></div>
      <div className="design-formula">
        {i>=0?<>{id(i)} ({a[i]}) {previous<0?t('岗位空缺'):
          <>{comparing?'?':a[i]>a[previous]?'>':a[i]===a[previous]?'=':'<'} {id(previous)} ({a[previous]})</>}</>:
          current>=0?id(current)+' · '+a[current]:t('编号沿用输入顺序')}
        <strong>{t(verdict)}</strong>
      </div>
      <table className="design-row hiring-row"><tbody><tr>{a.map((v,x)=>
        <td key={x} className={x===current?'dg-best':x===i&&comparing?'dg-now':hires.includes(x)?'dg-old':''}>
          <div className="dg-plot">
            {previous>=0 && (comparing||decided) && <i style={{bottom:a[previous]/max*88}}/>}
            <div className="dg-bar" style={{height:v/max*88}}><b>{v}</b></div>
          </div>
          <b>{id(x)}</b><small>{t(status(x))}</small>
        </td>)}</tr></tbody></table>
      <div className="dg-history"><strong>{t('录用记录')}</strong>
        {hires.length===0?' — ':hires.map((x,p)=><span key={x}>{p>0?' → ':''}<b>{id(x)} · {a[x]}</b></span>)}</div>
      {phase==='done' && <div className="dg-result">
        <b>{t('本次雇佣')} {hires.length}　{t('平均雇佣次数')} ≈ {a.reduce((s,v)=>s+1/a.filter(w=>w>=v).length,0).toFixed(2)}</b>
        <div>{new Set(a).size===a.length ? t('第 i 位成为前 i 人中最优者的概率为 1/i。')+' E = '+a.map((_,x)=>x?'1/'+(x+1):'1').join(' + '):
          t('有同分时，每个人只有在能力不低于自己的人中最先出场，才会被录用。各人的录用概率相加就是期望。')}</div>
      </div>}
      <div className="sort-help">{t('柱高表示能力，虚线表示本轮比较前的最高分。只有严格超过它才换人，同分保留原人选。')}</div>
    </div>;
  }
  const shuffle=g.kind==='shuffle', {i}=g;
  const done=shuffle?g.phase==='done':g.line===3;
  const swapped=shuffle&&g.phase==='swap';
  const state=(x:number)=>{
    if(g.kind==='shuffle')return done||x>i||swapped&&(x===i||i===1)?'已固定':x===g.j&&!swapped?'抽中':x===i?'待固定':'可抽取';
    if(done&&g.sum!==g.target)return '已搜索';
    return g.taken.includes(x)?'已选择':x<i?'跳过':x>i?'待处理':g.line===2?'撤销':'考虑中';
  };
  return <div className="design-panel">
    <div className="design-head"><strong>{shuffle?t(done?'随机置换完成。':swapped?'固定位置':'随机抽取'):
      t('目标')+' = '+g.target}</strong>
      <b>{shuffle?(!done?'i = '+(i+1)+'　j = '+(g.j+1):''):
        t('当前和')+' = '+g.sum}</b></div>
    <div className="design-formula">{shuffle?(done?t('全部位置已固定'):swapped?
      (i===g.j?t('原地固定'):'A['+(i+1)+'] ↔ A['+(g.j+1)+']'):
      t('抽取范围')+' [1, '+(i+1)+']　'+t('每个位置的概率')+' 1/'+(i+1)):
      done&&g.sum!==g.target?t('不存在符合条件的子集。'):
      (g.taken.map(x=>a[x]).join(' + ')||'0')+' = '+g.sum+' '+(g.sum===g.target?'=':g.sum<g.target?'<':'>')+' '+g.target}</div>
    <table className="design-row"><tbody><tr>{a.map((v,x)=>
      <td key={x} className={['已固定','已选择'].includes(state(x))?'dg-best':x===i||shuffle&&x===g.j?'dg-now':''}>
        <small>{shuffle&&!done&&x===i&&x===g.j?'i=j':!done&&x===i?'i':shuffle&&!done&&x===g.j?'j':'['+(x+1)+']'}</small>
        <b className="dg-value">{v}</b><small>{t(state(x))}</small>
      </td>)}</tr></tbody></table>
    <div className="sort-help">{t(shuffle?'位置从 1 开始。每轮把抽中的数放到 i，右侧已固定的位置不再参加抽取。':
      '先选当前数继续搜索。走到末尾仍不满足目标，就撤销最近一次选择，改走跳过分支。')}</div>
  </div>;
}
