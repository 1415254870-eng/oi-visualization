import type { DPGuide } from '../engine/types';
import { useTranslate } from '../i18n';

const blue='#2255d4', green='#08795b', orange='#b8610c', grey='#91a4bf';

export function DPDiagram({g,current,values:d}:{g:DPGuide;current:number;values:number[]}) {
  const t=useTranslate();
  if(g.kind==='lcs'){
    const {a,b,i,j,done}=g, w=b.length+1;
    const equal=a[i-1]===b[j-1];
    const pairs:number[][]=[];
    let r=i,c=j;
    while(r&&c){
      if(a[r-1]===b[c-1]){pairs.unshift([r,c]);r--;c--;}
      else if(d[(r-1)*w+c]>=d[r*w+c-1])r--;
      else c--;
    }
    const x=(p:number)=>34+(p-.5)*260/b.length;
    const links=done?pairs:i?[[i,j]]:[];
    return <section className="dp-picture">
      <strong>{done?t('一组最长公共子序列'):i?`A[${i}] (${a[i-1]})　${equal?'=':'≠'}　B[${j}] (${b[j-1]})`:t('从两个空前缀开始')}</strong>
      <svg viewBox="0 0 300 146" role="img" aria-label={t('序列对照')}>
        {links.map(([p,q])=><line key={p} x1={x(p)} x2={x(q)} y1="57" y2="89" stroke={done||equal?green:orange} strokeWidth="2.5" strokeDasharray={done||equal?undefined:'5 4'}/>)}
        {[a,b].map((row,h)=><g key={h} transform={`translate(0,${h?106:40})`}>
          <text x="15" y="5" fontWeight="700">{h?'B':'A'}</text>
          {row.map((v,k)=>{
            const hit=links.some(p=>p[h]===k+1);
            return <g key={k} transform={`translate(${x(k+1)},0)`}>
              <text y={h?34:-25} fontSize="12" fill="#60718c">{k+1}</text>
              <rect x="-19" y="-17" width="38" height="34" rx="6" fill={hit?done||equal?green:orange:'#edf2fa'}/>
              <text y="6" fontSize="17" fontWeight="700" fill={hit?'white':'#1d3654'}>{v}</text>
            </g>;
          })}
        </g>)}
      </svg>
      <b>{done?(pairs.map(([p])=>a[p-1]).join(' → ')||'∅'):!i?'dp[0][0] = 0':equal?
        '↖ '+d[current-w-1]+' + 1 = '+d[current]:'max(↑ '+d[current-w]+', ← '+d[current-1]+') = '+d[current]}</b>
      <small>{t(done?'按原顺序连接选中的元素。':!i?'下标从 1 开始，空前缀的长度为 0。':equal?'相等，接在左上角的公共子序列之后。':'不同，保留上方或左方较长的结果。')}</small>
    </section>;
  }
  if(g.kind==='lines'){
    const n=g.times.length/2, path=new Set<number>();
    for(let x=current;x>=0;x=g.prev[x])path.add(x);
    const x=(id:number)=>n===1?160:56+Math.floor(id/2)*218/(n-1);
    const y=(id:number)=>id%2?130:47;
    const stay=current-2,change=current%2===0?stay+1:stay-1, cost=(id:number)=>g.times[id%2*n+Math.floor(id/2)];
    return <section className="dp-picture">
      <strong>{t(g.done?'最短路径':current<0?'两条流水线':'比较直行与换线')}</strong>
      <svg viewBox="0 0 308 165" role="img" aria-label={t('两条流水线')}>
        {[0,1].map(h=><text key={h} x="15" y={y(h)+5}>L{h+1}</text>)}
        {Array.from({length:n},(_,p)=><text key={p} x={x(p*2)} y="16" fontSize="12">S{p+1}</text>)}
        {d.flatMap((_,id)=>id<2?[]:[id-2,(id-2)^1].map(from=>{
          const chosen=path.has(id)&&g.prev[id]===from;
          return {from,id,chosen};
        })).sort((a,b)=>Number(a.chosen)-Number(b.chosen)).map(({id,from,chosen})=>
          <line key={id+'-'+from} x1={x(from)} y1={y(from)} x2={x(id)} y2={y(id)}
            strokeWidth={chosen?4:id===current&&!g.done?2.5:1.3} stroke={chosen?green:id===current&&!g.done?orange:'#cdd7e5'}
            strokeDasharray={from!==id-2?'5 3':undefined}/>)}
        {d.map((_,id)=><g key={id}>
          <circle cx={x(id)} cy={y(id)} r="16" fill={id===current?blue:path.has(id)?green:'#edf2fa'} stroke={path.has(id)?'none':grey}/>
          <text x={x(id)} y={y(id)+5} fill={path.has(id)?'white':'#203957'} fontWeight="700">{cost(id)}</text>
        </g>)}
      </svg>
      <b>{g.done?Array.from(path).reverse().map(id=>'L'+(id%2+1)).join(' → ')+'　= '+d[current]:
        current<0?'L1 = '+d[0]+'　L2 = '+d[1]:`min(${d[stay]}, ${d[change]} + 1) + ${cost(current)} = ${d[current]}`}</b>
      <small>{t('圆内是本站用时，虚线换线加 1。绿色路径通向当前最优结果。')}</small>
    </section>;
  }
  const {data,i,j,k,choices,done}=g, matrix=g.kind==='chain', n=choices.length;
  const root=k??choices[i][j], ready=root<0;
  const best=d[i*n+j];
  const leftEnd=matrix?root:root-1;
  const left=leftEnd<i?0:d[i*n+leftEnd],right=ready||root===j?0:d[(root+1)*n+j];
  const extra=ready?0:matrix?data[i]*data[root+1]*data[j+1]:data.slice(i,j+1).reduce((a,b)=>a+b,0);
  const total=left+right+extra;
  const heading=ready?t(matrix?'矩阵与维度':'键与访问权重'):done?t(matrix?'最优括号化':'最优搜索树'):
    t(matrix?'尝试分割':'尝试根')+'　'+(matrix?'A':'K')+(root+1)+'　['+(i+1)+', '+(j+1)+']';
  function expression(l:number,r:number):string{
    if(l===r)return 'A'+(l+1);
    const p=l===i&&r===j?root:choices[l][r];
    return '('+expression(l,p)+' × '+expression(p+1,r)+')';
  }
  const tree:{key:number;parent:number;depth:number}[]=[];
  function visit(l:number,r:number,parent=-1,depth=0){
    if(l>r)return;
    const key=parent<0?root:choices[l][r];
    tree.push({key,parent,depth});
    visit(l,key-1,key,depth+1);
    visit(key+1,r,key,depth+1);
  }
  if(!matrix&&!ready)visit(i,j);
  const tx=(p:number)=>150+(p-(i+j)/2)*Math.min(72,244/Math.max(1,j-i));
  const ty=(level:number)=>24+level*53;
  return <section className="dp-picture">
    <strong>{heading}</strong>
    {matrix?<><div className="dp-matrices">{choices.map((_,p)=>{
      const color=ready?blue:p<i||p>j?grey:p<=root?blue:orange;
      const size=(v:number)=>13+Math.sqrt(v/Math.max(...data))*23;
      return <div key={p} style={{color,opacity:!ready && (p<i||p>j) ? 0.55 : 1}}>
        <b>A{p+1}</b><div><i style={{width:size(data[p+1]),height:size(data[p])}}/></div>
        <span>{data[p]}×{data[p+1]}</span>
      </div>;
    })}</div>
      {!ready&&<><b className="dp-expr">{expression(i,j)}</b>
        <div><span style={{color:blue}}>{data[i]}×{data[root+1]}</span> · <span style={{color:orange}}>{data[root+1]}×{data[j+1]}</span> → {data[i]}×{data[j+1]}</div></>}
    </>:ready?<div>{data.map((v,x)=>'K'+(x+1)+' ('+v+')').join('　')}</div>:
      <svg viewBox={`0 0 300 ${ty(Math.max(...tree.map(v=>v.depth)))+39}`} role="img" aria-label={heading}>
        {tree.map(({key,parent,depth})=>parent<0?null:<line key={key} x1={tx(parent)} y1={ty(depth-1)} x2={tx(key)} y2={ty(depth)} stroke={grey} strokeWidth="2"/>)}
        {tree.map(({key,depth})=><g key={key} transform={`translate(${tx(key)},${ty(depth)})`}>
          <circle r="19" fill={key===root?blue:'#ecf2ff'} stroke={blue}/>
          <text y="-1" fontSize="13" fill={key===root?'white':blue} fontWeight="700">K{key+1}</text>
          <text y="11" fill={key===root?'white':blue} fontSize="10">w={data[key]}</text>
        </g>)}
      </svg>}
    {!ready&&<><b>{left} + {right} + {matrix?data[i]+'×'+data[root+1]+'×'+data[j+1]:extra} = {total}</b>
      <div style={{color:total===best?green:orange}}>{t(done?'区间最优':'目前最优')} {best}　{t(matrix?'分割点':'根')} {(matrix?'A':'K')+(choices[i][j]+1)}</div></>}
    <small>{t(matrix?ready?'矩阵下方标出行数和列数。':'蓝色与橙色是左右两段，括号表示先乘的部分。':'w 表示访问权重，代价等于左右子树代价加区间总权重。')}</small>
  </section>;
}
