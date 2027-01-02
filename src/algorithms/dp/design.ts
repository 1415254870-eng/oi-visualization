import { gridScene, node } from '../../engine/scene';
import type { DesignGuide, TraceStep } from '../../engine/types';

function record(steps: TraceStep[], values:number[], design:DesignGuide, active:number, line:number,
  phase:string, caption:string, vars:TraceStep['vars']) {
  const scene = gridScene(values.map((v,i)=>node('v'+i,v,i===active?'active':'default')),values.length);
  scene.design=design;
  steps.push({id:steps.length,anchor:'line'+line,phase,caption,vars:{...vars,代码行:line},scene});
}

// Shuffle identities so equal scores still refer to distinct candidates.
function permute(n:number, show?:(order:number[],i:number,j:number,swapped:boolean)=>void) {
  const order=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    show?.([...order],i,j,false);
    [order[i],order[j]]=[order[j],order[i]];
    show?.([...order],i,j,true);
  }
  return order;
}

export function shuffleTrace(input:number[]) {
  const steps:TraceStep[]=[];
  const order=permute(input.length,(ids,i,j,swapped)=>{
    record(steps,ids.map(x=>input[x]),{kind:'shuffle',order:ids,i,j,phase:swapped?'swap':'draw'},
      swapped?i:j,swapped?2:1,swapped?'固定末位':'随机抽取',
      swapped ? (i===j ? '抽到当前位置，原地固定。' : `交换位置 ${i+1} 和 ${j+1}，固定第 ${i+1} 位。`) :
      `从前 ${i+1} 个位置等概率抽取，选中第 ${j+1} 位。`,{i:i+1,j:j+1});
  });
  record(steps,order.map(x=>input[x]),{kind:'shuffle',order,i:0,j:0,phase:'done'},-1,3,'完成','随机置换完成。',{});
  return steps;
}

export function hiringTrace(input:number[]) {
  const steps:TraceStep[]=[], hires:number[]=[];
  const order=permute(input.length), scores=order.map(x=>input[x]);
  type Phase=Extract<DesignGuide,{kind:'hiring'}>['phase'];
  function show(phase:Phase,i:number,previous:number,line:number,caption:string) {
    const best=hires.at(-1);
    record(steps,scores,{kind:'hiring',order,i,previous,hires:[...hires],phase},i,line,
      {ready:'随机置换',compare:'面试比较',decision:'录用决定',done:'完成'}[phase],caption,
      {已面试:i<0?(phase==='done'?scores.length:0):i+1,最优能力:best===undefined?'—':scores[best],雇佣次数:hires.length});
  }
  show('ready',-1,-1,0,'已随机排好面试顺序。编号沿用输入顺序，柱高表示能力。');
  scores.forEach((score,i)=>{
    const prev=hires.at(-1)??-1;
    const who='#'+(order[i]+1);
    show('compare',i,prev,1,prev<0?`首位候选人 ${who}，能力为 ${score}，目前岗位空缺。`:
      `面试 ${who}，将能力 ${score} 与在任者 #${order[prev]+1} 的能力 ${scores[prev]} 比较。`);
    const take=prev<0||score>scores[prev];
    if(take)hires.push(i);
    show('decision',i,prev,2,take?(prev<0?`首次雇佣 ${who}。`:`${score} > ${scores[prev]}，${who} 替换 #${order[prev]+1}。`):
      `${score} ${score===scores[prev]?'=':'<'} ${scores[prev]}，保留原人选，不雇佣 ${who}。`);
  });
  show('done',-1,-1,3,`面试结束，共雇佣 ${hires.length} 次，最终人选为 #${order[hires.at(-1)!]+1}。`);
  return steps;
}

export function subsetTrace([target,...values]:number[]) {
  const steps:TraceStep[]=[], taken:number[]=[];
  const selected=()=>taken.map(x=>values[x]).join(', ');
  function show(i:number,sum:number,line:number,caption:string){
    record(steps,values,{kind:'subset',target,taken:[...taken],i,line,sum},i,line,
      ['检查','选择','撤销','完成'][line],caption,{目标:target,当前和:sum,已选:selected()||'无'});
  }
  function dfs(i:number,sum:number):boolean {
    show(i,sum,0,i===values.length?`所有数字已处理，比较当前和 ${sum} 和目标 ${target}。`:`处理第 ${i+1} 个位置，当前和 ${sum}。`);
    if(i===values.length)return sum===target;
    taken.push(i);
    show(i,sum+values[i],1,`选择 ${values[i]}。`);
    if(dfs(i+1,sum+values[i]))return true;
    taken.pop();
    show(i,sum,2,`撤销 ${values[i]}，尝试跳过。`);
    return dfs(i+1,sum);
  }
  const found=dfs(0,0);
  show(values.length,found?target:0,3,found?`找到满足条件的子集：${selected()||'空集'}。`:'不存在符合条件的子集。');
  return steps;
}
