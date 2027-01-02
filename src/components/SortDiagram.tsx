import type { Scene, SortGuide } from '../engine/types';
import { useTranslate } from '../i18n';
import './sort-guide.css';

const colors = {
  idle: ['#eff3f8','#77879a'], fixed: ['#dbf6e9','#087755'], focus: ['#e2ecff','#245ad4'],
  key: ['#fff0cb','#995309'], right: ['#f1e7ff','#7837a9'], dim: ['#f1f1f1','#939ba6'],
  hole: ['#fff5ed','#bb4613'],
};
type Tone = keyof typeof colors;
const groups: Tone[] = ['focus','key','right','fixed','hole'];

export function SortDiagram({scene, data:g}: {scene:Scene; data:SortGuide}) {
  const t = useTranslate();
  const a = scene.nodes.map(n=>Number(n.value)), n = a.length, anchor = g.anchor;
  const done = anchor === 'done';
  const labels = a.map(() => [] as string[]);
  const tone: Tone[] = a.map(()=> 'idle');
  const names = a.map(()=>t('待处理'));
  let title = '', detail = '', hole = -1;
  const mark = (x:number | undefined, name:string) => { if(x !== undefined && labels[x]) labels[x].push(name); };
  const paint = (x:number, color:Tone, name:string) => {
    if(x>=0 && x<n){ tone[x]=color; names[x]=name; }
  };
  const relation = (x:number,y:number) => x<y?' < ':x>y?' > ':' = ';
  const val = (x:number) => 'A['+x+']';
  if(g.kind==='bubble' || g.kind==='select'){
    const {i,j,min,boundary}=g, bubble=g.kind==='bubble';
    const l=bubble?0:boundary, r=bubble?boundary-1:n-1;
    title=t('未排序区')+' ['+l+', '+r+']';
    for(let x=0;x<n;x++) if(x<l||x>r) paint(x,'fixed',t('已归位'));
    if(bubble){
      if(j!==undefined){
        mark(j,'j'); mark(j+1,'j+1');
        paint(j,'focus',t('相邻比较')); paint(j+1,'focus',t('相邻比较'));
        detail=anchor==='swap' ? val(j)+' ↔ '+val(j+1)+'　'+t('较大值右移') :
          a[j]+relation(a[j],a[j+1])+a[j+1]+'　'+t(a[j]>a[j+1]?'交换':'不交换');
      } else if(boundary>0) {
        mark(r,'end'); detail=t('本趟最大值移到')+' '+val(r);
      }
    } else if(i!==undefined){
      mark(i,'i');
      if(anchor==='swap'){
        detail=min===i?t('无需交换'):val(i)+' ↔ '+val(min!);
        if(min!==i && min!==undefined)paint(min,'focus',t('刚写入'));
      }else{
        paint(i,'focus',t('待放位置'));
        if(j!==undefined){mark(j,'j');paint(j,'right',t('扫描位置'));}
        if(min!==undefined){
          mark(min,'min');paint(min,'key',t('当前最小'));
          detail='minPos = '+min+'　'+(j!==undefined && min!==j ? a[j]+relation(a[j],a[min])+a[min] : val(min)+' = '+a[min]);
        }else detail=t('从未排序区选最小值')+' → '+val(i);
      }
    }
  } else if(g.kind==='quick'){
    const {lo,hi,i,j,pivot}=g;
    title=lo<=hi?t('当前区间')+' ['+lo+', '+hi+']':t('区间为空');
    const left=anchor==='scanL'||anchor==='moveR';
    const scanning=['pivot','scanL','scanR','moveL','moveR'].includes(anchor);
    if(scanning){
      hole=left?j:i;mark(i,'i');mark(j,'j');
      detail='pivot = '+pivot+'　'+t('空位')+' '+val(hole);
      if(anchor.startsWith('move')) detail+='　'+val(hole)+' → '+val(left?i:j);
      if(anchor.startsWith('scan')) detail+='　'+(left?'i →':'← j')+'　'+a[left?i:j]+relation(a[left?i:j],Number(pivot))+pivot;
    }
    for(let x=0;x<n;x++){
      if(scene.nodes[x].state==='sorted') paint(x,'fixed',t('已归位'));
      else if(x<lo||x>hi)paint(x,'dim',t('区间外'));
      else if(scanning && x<i)paint(x,'focus','≤ '+pivot);
      else if(scanning && x>j)paint(x,'right','≥ '+pivot);
      if(scene.nodes[x].state==='compare')paint(x,'key',t('比较'));
      if(scene.nodes[x].state==='insert')paint(x,'focus',t('刚写入'));
    }
    if(anchor==='enter' && lo<hi){ mark(lo,'pivot');paint(lo,'key',t('枢轴'));detail=t('首元素作枢轴'); }
    if(anchor==='place'){mark(i,'i=j');detail='pivot = '+pivot+' → '+val(i);}
  } else if(g.kind==='rank'){
    const {l,r,k,q,scan,pivot,checked}=g;
    title=t('查找第 k 小')+'　k = '+(k+1)+'　'+t('目标下标')+' '+k;
    mark(k,'k−1');
    const placed=anchor==='line1';
    for(let x=0;x<n;x++){
      if(x<l||x>r)paint(x,'dim',t('已排除'));
      else if(anchor==='line0'||placed){
        if(x<q)paint(x,'focus','≤ '+pivot);
        else if(x<=scan||placed)paint(x,'right','> '+pivot);
      }
    }
    if(anchor==='line0'){
      mark(q,'q');mark(scan,'j');paint(r,'key',t('基准'));
      detail='pivot = '+pivot+'　'+(checked===undefined?t('分区边界')+' q = '+q:
        checked+relation(checked,pivot)+pivot+'　'+(checked<=pivot && q-1!==scan?val(scan)+' ↔ '+val(q-1):'q = '+q));
    }else if(placed){
      mark(q,'q');paint(q,'key',t('基准归位'));
      detail='q = '+q+relation(q,k)+(k+1)+' − 1　'+t(q===k?'命中':q>k?'保留左侧':'保留右侧');
    }else if(anchor==='line2') detail=t('查找区间')+' ['+l+', '+r+']';
    else{ tone.fill('dim');names.fill(t('已排除')); paint(k,'fixed',t('目标')); detail=val(k)+' = '+a[k]; }
  } else if(g.kind==='radix'){
    title=t('当前位')+' · '+t(['个位','十位','百位'][Math.max(0,g.round-1)]);
    if(g.index>=0){
      for(let x=0;x<g.index;x++)paint(x,'dim',t('已分配'));
      mark(g.index,'i');paint(g.index,'key',t('当前元素'));
      detail=a[g.index]+' → '+t('桶')+' '+g.digit;
    } else if(anchor==='collect'||anchor==='writeback'){
      const collected=anchor==='collect';
      tone.fill(collected?'dim':'focus');
      names.fill(t(collected?'已分配':'刚写入'));
      detail=t(collected?'按桶号从小到大收集':'写回主数组');
    } else detail=t('从左到右分配');
  } else if(g.kind==='insert'||g.kind==='shell'||g.kind==='binary'){
    const {i,j,gap,temp,low,high}=g;
    hole=g.hole;
    const binary=g.kind==='binary', shell=g.kind==='shell';
    const prefix=anchor==='init'?1:i+Number(anchor==='place');
    title=shell?'gap = '+gap:t('有序前缀')+' [0, '+(prefix-1)+']';
    if(hole>=0&&!shell)title=t('插入范围')+' [0, '+i+']';
    for(let x=0;x<n;x++){
      if(shell){
        paint(x,groups[x%gap],'G'+(x%gap+1));
        if(i>=0&&x%gap!==i%gap)tone[x]='dim';
      }else if(x<prefix)paint(x,'fixed',t('有序区'));
      if(binary && low!==undefined && high!==undefined && x>=low && x<=high)paint(x,'focus',t('查找区间'));
      if(scene.nodes[x].state==='insert')paint(x,'fixed',t('刚写入'));
    }
    if(i>=0 && anchor!=='init')mark(i,'i');
    if(binary && low!==undefined && high!==undefined && low>=0){
      mark(low,'L');
      if(low<=high){
        mark(high,'R');
        const mid=Math.floor((low+high)/2);
        if((anchor==='mid'||anchor==='search') && temp!==null){
          mark(mid,'mid');paint(mid,'key',t('中点'));
          detail=val(mid)+' = '+a[mid]+relation(a[mid],temp)+temp+'　'+(a[mid]>temp?'R ← '+(mid-1):'L ← '+(mid+1));
        }
      }else detail=t('插入位置')+' '+val(low);
    } else if(j>=0 && temp!==null){
      if(anchor!=='move' || !shell)mark(j,'j');
      if(anchor==='cmp'){paint(j,'key',t('比较'));detail=a[j]+relation(a[j],temp)+temp+'　'+t(a[j]>temp?'向右移动':'停止移动');}
    }
    if(shell && i>=0)title+='　G'+(i%gap+1)+'　'+a.map((_,x)=>x).filter(x=>x%gap===i%gap).map(x=>'['+x+']').join(' → ');
    if(anchor==='move')detail=val(hole)+' → '+val(hole+gap);
    if(temp!==null)detail=(binary?'x':'temp')+' = '+temp+'　'+detail;
    if(anchor==='place')detail=t('插入位置')+' '+val(scene.nodes.findIndex(v=>v.state==='insert'));
  }
  if(done){title=t('排序完成'); detail='n = '+n; tone.fill('fixed');names.fill(t('已归位'));labels.forEach(row=>row.length=0);}
  if(hole>=0)paint(hole,'hole',t('空位'));
  const width=Math.max(360,n*70+12), step=(width-12)/n;
  const spans:{start:number;end:number;name:string;color:Tone}[]=[];
  names.forEach((name,x)=>{
    const last=spans.at(-1);
    if(last && last.name===name && last.color===tone[x])last.end=x;
    else spans.push({start:x,end:x,name,color:tone[x]});
  });
  return <div className="sort-guide">
    <div className="sort-info"><strong>{title}</strong><span>{detail}</span></div>
    <svg className={n>=7?"sort-long":undefined} role="img" aria-label={title+' '+detail} viewBox={`0 0 ${width} 165`}>
      {a.map((_,x)=>{
        const cx=6+(x+.5)*step, target=g.kind==='rank' && g.k===x;
        return <g key={x}>
          <text x={cx} y="102" fontSize="13" fill="var(--muted)">[{x}]</text>
          {target && <rect x={cx-step/2+1} width={step-2} y="34" height="51" rx="9" fill="none" stroke="#e05e17" strokeWidth="3"/>}
          {labels[x].length>0 && <>
            <text x={cx} y="18" fontSize={labels[x].join(' ').length>7?11:14} fontWeight="700" fill={target?'#cb570b':'var(--accent)'}>{labels[x].join(' ')}</text>
            <path d={`M${cx} 20v10m-4-4 4 5 4-5`} fill="none" stroke="var(--accent)" strokeWidth="2"/>
          </>}
        </g>;
      })}
      {scene.nodes.map((node,x)=>{
        const [bg,ink]=colors[tone[x]], digit=g.kind==='radix'&&!done?Math.max(1,g.round):0;
        const text=node.value.padStart(digit,'0');
        return <g key={node.id} className="sort-value" style={{transform:`translate(${6+(x+.5)*step}px,60px)`}}>
          <rect x={-step/2+4} y="-21" width={step-8} height="42" rx="6" fill={bg} stroke={ink} strokeWidth="1.4" strokeDasharray={hole===x?'4 3':undefined}/>
          <text y="6" fontSize="18" fontWeight="650" fill={tone[x]==='dim'?'#767676':'#213348'}>
            {hole===x?'□':digit?[...text].map((c,k)=><tspan key={k} fill={k===text.length-digit?'#c73d0d':'#52677b'}>{c}</tspan>):text}
          </text>
        </g>;
      })}
      {spans.map(({start,end,name,color})=>{
        const left=10+start*step,right=2+(end+1)*step;
        return <g key={start}>
          <path d={`M${left} 111v6H${right}v-6`} stroke={colors[color][1]} strokeWidth="2" fill="none"/>
          <text x={(left+right)/2} y="140" className={name.length<=3||end>start?"short-label":undefined} fill="var(--text)" fontWeight="600" fontSize={Math.min(14,(right-left)/name.length)}>{name}</text>
        </g>;
      })}
    </svg>
    {g.kind==='radix' && !done && <div className="sort-buckets">{g.buckets.map((bucket,d)=>
      <div key={d} className={g.digit===d?'bucket-now':''}><b>{d}</b>{bucket.map((v,x)=><span key={x}>{v}</span>)}</div>)}</div>}
    {!done && <div className="sort-help">{t({
      bubble:'只比较相邻两格，每趟把最大值送到右端。',
      select:'i 是待放位置，j 向右扫描，min 记录当前最小值的位置。',
      insert:'先暂存待插入值，较大的数向右移，最后填入空位。',
      binary:'L、R 是查找边界，mid 是中点。L 超过 R 时插入 L。',
      shell:'同一组的下标相差 gap，只在组内做插入排序。',
      quick:'枢轴单独暂存，左右指针交替扫描，方框表示当前空位。',
      rank:'橙框是目标下标，q 是分区边界，j 是扫描位置。灰色区域不再参与查找。',
      radix:'红色数字决定桶号，同桶元素按进入顺序收集。',
    }[g.kind])}</div>}
  </div>;
}
