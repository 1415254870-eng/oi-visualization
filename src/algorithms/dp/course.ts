import type { AlgorithmMeta, TraceStep } from '../../engine/types';
import { gridScene, node, nodeAt, edge, graphScene } from '../../engine/scene';

type Emit = (values: (string | number)[], cols: number, active: number, caption: string, vars?: Record<string, string | number>) => void;
type Spec = { slug: string; title: string; summary: string; hint: string; input: number[]; min: number; max: number; minLen: number; maxLen: number; complexity: string; code: string[]; run: (a: number[], emit: Emit) => void };
function create(s: Spec): AlgorithmMeta {
  return {
    slug: s.slug, title: s.title, chapter: '课程算法', category: 'oi', summary: s.summary,
    complexity: { time: s.complexity, space: '依具体演示而定' }, difficulty: '进阶', inputHint: s.hint,
    defaultInput: s.input, input: { min: s.min, max: s.max, minLen: s.minLen, maxLen: s.maxLen },
    codeLabel: '伪代码', code: { cpp: s.code.map((text, i) => ({ text, anchor: `line${i}` })) },
    doc: [{ heading: '演示说明', body: s.summary }],
    quiz: [],
    generate: (input) => {
      const steps: TraceStep[] = [];
      const emit: Emit = (values, cols, active, caption, vars = {}) => {
        const nodes = values.map((value, i) => node(`v${i}`, value, i === active ? 'active' : 'default'));
        let scene = gridScene(nodes, cols);
        if (s.slug === 'geometry/cross' || s.slug === 'geometry/intersection' || s.slug === 'geometry/hull') {
          const count = s.slug === 'geometry/cross' ? 3 : s.slug === 'geometry/intersection' ? 4 : Math.floor(input.length / 2);
          const points = Array.from({ length: count }, (_, i) => ({ x: input[2*i], y: input[2*i+1] }));
          const xs = points.map(p => p.x), ys = points.map(p => p.y);
          const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
          const graphNodes = points.map((p, i) => nodeAt(`p${i}`, String.fromCharCode(65+i), (p.x-minX)/(maxX-minX||1)*0.8+0.1, 0.9-(p.y-minY)/(maxY-minY||1)*0.8, 'default', `(${p.x},${p.y})`));
          const edges = s.slug === 'geometry/cross' ? [edge('p0','p1'), edge('p0','p2')] : s.slug === 'geometry/intersection' ? [edge('p0','p1'), edge('p2','p3')] : [];
          if (s.slug === 'geometry/hull') for (const label of ['下边界','上边界']) {
            const chain = [...String(vars[label] ?? '').matchAll(/\((-?\d+),(-?\d+)\)/g)].map(m=>points.findIndex(p=>p.x===Number(m[1])&&p.y===Number(m[2])));
            for(let i=1;i<chain.length;i++) if(chain[i-1]>=0 && chain[i]>=0) edges.push(edge(`p${chain[i-1]}`,`p${chain[i]}`,'','active'));
          }
          scene = graphScene(graphNodes, edges, '坐标示意');
        } else if (s.slug === 'fft/fft') {
          const n = values.length, len = Number(vars['长度'] ?? 0);
          const butterflyNodes = Array.from({length:n*2},(_,i) => {
            const k=i%n, selected=k===Number(vars['上端'] ?? -1)||k===Number(vars['下端'] ?? -1);
            return nodeAt(`b${i}`, String(k), i<n ? 0.1 : 0.9, n===1 ? 0.5 : 0.05+0.9*k/(n-1), selected ? 'active' : 'default');
          });
          const links = [];
          if (len) for (let b=0;b<n;b+=len) for(let j=0;j<len/2;j++) {
            const u=b+j,v=u+len/2;
            links.push(edge(`b${u}`,`b${n+u}`),edge(`b${v}`,`b${n+u}`),edge(`b${u}`,`b${n+v}`),edge(`b${v}`,`b${n+v}`));
          }
          scene = { ...graphScene(butterflyNodes,links,'当前层蝶形连接；蓝色节点为当前合并位置'), aux: { label:'当前各位置的复数值', nodes: values.map((v,i)=>node(`f${i}`,String(v),'default',String(i))) } };
        } else if (s.slug === 'graph/max-flow' && values.length === 16) {
          const positions = [[0.08,0.5],[0.4,0.15],[0.4,0.85],[0.92,0.5]];
          const graphNodes = positions.map(([x,y],i)=>nodeAt(`p${i}`,['s','a','b','t'][i],x,y));
          const edges = [];
          for (let i=0;i<4;i++) for (let j=0;j<4;j++) if (Number(values[i*4+j]) > 0) edges.push(edge(`p${i}`,`p${j}`,String(values[i*4+j]),'default',true));
          scene = graphScene(graphNodes, edges, '残留网络：边上的数字是残量');
        }
        steps.push({ id: steps.length, anchor: `line${Math.min(Number(vars['代码行'] ?? 0), s.code.length - 1)}`, phase: '演示', caption, scene, vars });
      };
      s.run(input, emit);
      return steps;
    },
  };
}
const specs: Spec[] = [
  { slug:'dp/lcs-numbers', title:'最长公共子序列 LCS', summary:'把输入等分为两个序列，逐格计算最长公共子序列长度。', hint:'输入 2–10 个整数，前半为序列 A，后半为序列 B。', input:[1,2,3,2,1,3], min:0,max:9,minLen:2,maxLen:10,complexity:'O(mn)',
    code:['初始化 dp 为 0','依次遍历序列 A 和 B','若元素相等：dp[i][j] = dp[i-1][j-1] + 1','否则取上方和左方的较大值','返回 dp[m][n]'],
    run:(a,e)=>{const m=Math.floor(a.length/2), x=a.slice(0,m),y=a.slice(m),n=y.length,dp=Array.from({length:m+1},()=>Array(n+1).fill(0)); const show=(i:number,j:number,msg:string,line:number)=>e(dp.flat(),n+1,i*(n+1)+j,msg,{'行':i,'列':j,'代码行':line}); show(0,0,`A = ${x.join(',')}；B = ${y.join(',')}。边界均为 0。`,0); for(let i=1;i<=m;i++)for(let j=1;j<=n;j++){dp[i][j]=x[i-1]===y[j-1]?dp[i-1][j-1]+1:Math.max(dp[i-1][j],dp[i][j-1]);show(i,j,`比较 ${x[i-1]} 与 ${y[j-1]}，dp[${i}][${j}] = ${dp[i][j]}。`,x[i-1]===y[j-1]?2:3)}show(m,n,`最长公共子序列长度为 ${dp[m][n]}。`,4)} },
  { slug:'dp/matrix-chain',title:'矩阵链乘法 MCM', summary:'枚举区间及分割位置，求最少标量乘法次数。',hint:'输入 3–7 个正整数作为矩阵维度，例如 10,30,5,60。',input:[10,30,5,60],min:1,max:99,minLen:3,maxLen:7,complexity:'O(n³)',
    code:['单个矩阵代价为 0','按区间长度递增','枚举分割点 k','dp[i][j] = min(dp[i][k] + dp[k+1][j] + p[i]p[k+1]p[j+1])','返回 dp[0][n-1]'],
    run:(p,e)=>{const n=p.length-1,d=Array.from({length:n},()=>Array(n).fill(0));const show=(i:number,j:number,msg:string,line:number)=>e(d.flat(),n,i*n+j,msg,{'行':i+1,'列':j+1,'代码行':line});show(0,0,`维度序列：${p.join(' × ')}。`,0);for(let len=2;len<=n;len++)for(let i=0;i+len<=n;i++){let j=i+len-1,best=Infinity;for(let k=i;k<j;k++){let v=d[i][k]+d[k+1][j]+p[i]*p[k+1]*p[j+1];best=Math.min(best,v);d[i][j]=best;show(i,j,`分割于矩阵 ${k+1} 后：候选 ${v}，当前最小值 ${best}。`,3)}}show(0,n-1,`最少需要 ${d[0][n-1]} 次标量乘法。`,4)} },
  {slug:'greedy/activity',title:'活动安排',summary:'按结束时间排序，依次选择与已选活动兼容的活动。',hint:'输入偶数个整数，每两个表示一个活动的开始与结束时间；末尾多余数字忽略。',input:[1,4,3,5,0,6,5,7,8,9],min:0,max:20,minLen:2,maxLen:12,complexity:'O(n log n)',
   code:['按结束时间递增排序','依次检查每个活动','若开始时间不早于上个活动的结束时间，则选择','输出已选择的活动'],
   run:(a,e)=>{let jobs=[] as {s:number;t:number;id:number}[];for(let i=0;i+1<a.length;i+=2)jobs.push({s:Math.min(a[i],a[i+1]),t:Math.max(a[i],a[i+1]),id:i/2+1});jobs.sort((a,b)=>a.t-b.t||a.s-b.s||a.id-b.id);let end=-1, chosen:number[]=[];e(jobs.map(x=>`${x.s}-${x.t}`),jobs.length,-1,'已按结束时间排序。',{'代码行':0});jobs.forEach((v,i)=>{let ok=v.s>=end;if(ok){end=v.t;chosen.push(v.id)}e(jobs.map(x=>`${x.s}-${x.t}`),jobs.length,i,`活动 ${v.id}（${v.s}–${v.t}）${ok?'可以选择':'与已选活动冲突'}。`,{'已选':chosen.join(',')||'无','代码行':ok?2:1})});e(jobs.map(x=>`${x.s}-${x.t}`),jobs.length,-1,`共选择 ${chosen.length} 个活动。`,{'已选':chosen.join(','),'代码行':3})} },
  {slug:'geometry/cross',title:'叉积与方向判断',summary:'用向量叉积判断三个点的转向。',hint:'输入六个整数：Ax, Ay, Bx, By, Cx, Cy。',input:[0,0,3,1,2,4],min:-20,max:20,minLen:6,maxLen:6,complexity:'O(1)',
    code:['构造向量 AB 和 AC','计算叉积 AB.x * AC.y - AB.y * AC.x','正数左转，负数右转，零表示共线'],
    run:(a,e)=>{const [ax,ay,bx,by,cx,cy]=a,x=bx-ax,y=by-ay,u=cx-ax,v=cy-ay,c=x*v-y*u;e(a,2,0,`A(${ax},${ay})，B(${bx},${by})，C(${cx},${cy})。`,{'代码行':0});e([x,y,u,v],2,0,`AB = (${x},${y})，AC = (${u},${v})。`,{'代码行':0});e([x*v,y*u,c],3,2,`叉积 = ${x}×${v} − ${y}×${u} = ${c}。`,{'代码行':1});e([c],1,0,c>0?'从 AB 转向 AC 为左转。':c<0?'从 AB 转向 AC 为右转。':'三个点共线。',{'代码行':2})} },
  {slug:'oi/selection-statistic',title:'顺序统计量',summary:'使用分区过程寻找第 k 小的数。',hint:'第一个整数是 k，后面是数据；k 会限制在 1 到数据个数之间。',input:[3,7,2,9,1,4,6],min:1,max:99,minLen:2,maxLen:10,complexity:'平均 O(n)，最坏 O(n²)',
   code:['取一个基准并分区','确定基准的最终位置','目标在左侧或右侧时继续分区','返回第 k 小的值'],
   run:(inp,e)=>{const a=inp.slice(1),k=Math.max(1,Math.min(inp[0],a.length))-1;let l=0,r=a.length-1;const show=(i:number,msg:string,line:number)=>e(a,a.length,i,msg,{'目标序号':k+1,'代码行':line});while(l<r){const pivot=a[r];let q=l;show(r,`选择 ${pivot} 为基准。`,0);for(let j=l;j<r;j++){if(a[j]<=pivot){[a[q],a[j]]=[a[j],a[q]];q++}show(j,`检查 ${a[j]}，小于等于基准的部分长度为 ${q-l}。`,0)}[a[q],a[r]]=[a[r],a[q]];show(q,`基准最终位于第 ${q+1} 位。`,1);if(q===k)break;if(k<q)r=q-1;else l=q+1}show(k,`第 ${k+1} 小的数为 ${a[k]}。`,3)} },
  {slug:'oi/automaton',title:'有限自动机字符串匹配',summary:'构造状态转移表，再按输入字符推进匹配状态。',hint:'输入 4–12 个数字；前两个是模式，其余是主串，数字表示字符。',input:[1,2,1,2,1,1,2],min:0,max:3,minLen:4,maxLen:12,complexity:'O(m²|Σ| + n)',
   code:['构造模式前缀对应的状态','计算每个状态遇到字符后的转移','逐字符更新状态','状态等于模式长度时匹配成功'],
   run:(a,e)=>{const pat=a.slice(0,2),text=a.slice(2),m=pat.length,alphabet=[0,1,2,3];const trans=Array.from({length:m+1},()=>Array(4).fill(0));for(let q=0;q<=m;q++)for(const c of alphabet){const seq=[...pat.slice(0,q),c];let k=Math.min(m,seq.length);while(k>0&&!pat.slice(0,k).every((v,i)=>v===seq[seq.length-k+i]))k--;trans[q][c]=k;e(trans.flat(),4,q*4+c,`状态 ${q} 遇到 ${c}，转移到 ${k}。`,{'状态':q,'字符':c,'代码行':1})}let q=0;for(let i=0;i<text.length;i++){q=trans[q][text[i]];e(text,text.length,i,`读入 ${text[i]}，状态变为 ${q}${q===m?'，找到一次匹配':''}。`,{'状态':q,'位置':i,'代码行':q===m?3:2})}} },
  {slug:'fft/dft',title:'离散傅里叶变换 DFT',summary:'逐个计算离散频率上的复数和。',hint:'输入 2–8 个整数作为实数序列。',input:[1,2,3,4],min:-9,max:9,minLen:2,maxLen:8,complexity:'O(n²)',
   code:['对每个频率 k 初始化 X[k]','依次累加 x[j] exp(-2πijk/n)','输出所有频率'],
   run:(a,e)=>{let n=a.length,re=Array(n).fill(0),im=Array(n).fill(0);for(let k=0;k<n;k++)for(let j=0;j<n;j++){let t=-2*Math.PI*j*k/n;re[k]+=a[j]*Math.cos(t);im[k]+=a[j]*Math.sin(t);e(re.map((v,i)=>`${v.toFixed(2)} ${im[i]>=-0.005?'+':'−'} ${Math.abs(im[i]).toFixed(2)}i`),n,k,`频率 ${k} 累加样本 ${j}，当前 X[${k}] = ${re[k].toFixed(2)} + (${im[k].toFixed(2)})i。`,{'频率':k,'样本':j,'代码行':1})}e(re.map((v,i)=>`${v.toFixed(2)} ${im[i]>=-0.005?'+':'−'} ${Math.abs(im[i]).toFixed(2)}i`),n,-1,'DFT 计算完成。',{'代码行':2})} },
  {slug:'fft/fft',title:'快速傅里叶变换 FFT',summary:'位逆序后逐层执行基 2 蝶形运算，展示复数结果。',hint:'输入 2、4 或 8 个整数；其他长度会补零至下一个 2 的幂。',input:[1,2,3,4],min:-9,max:9,minLen:2,maxLen:8,complexity:'O(n log n)',
   code:['补零并按位逆序排列','长度从 2 开始倍增','计算旋转因子并执行蝶形合并','输出频域结果'],
   run:(a,e)=>{let n=1;while(n<a.length)n*=2;let bits=Math.log2(n),re=Array(n).fill(0),im=Array(n).fill(0);for(let i=0;i<n;i++){let rev=0;for(let b=0;b<bits;b++)rev=(rev<<1)|((i>>b)&1);re[rev]=a[i]??0}const values=()=>re.map((v,i)=>`${v.toFixed(2)} ${im[i]>=-0.005?'+':'−'} ${Math.abs(im[i]).toFixed(2)}i`);e(values(),n,-1,'输入已补零并按位逆序排列。',{'代码行':0});for(let len=2;len<=n;len*=2)for(let base=0;base<n;base+=len)for(let j=0;j<len/2;j++){let t=-2*Math.PI*j/len,wr=Math.cos(t),wi=Math.sin(t),u=base+j,v=u+len/2,vr=re[v]*wr-im[v]*wi,vi=re[v]*wi+im[v]*wr,ur=re[u],ui=im[u];re[u]=ur+vr;im[u]=ui+vi;re[v]=ur-vr;im[v]=ui-vi;e(values(),n,u,`长度 ${len} 的蝶形：合并位置 ${u} 和 ${v}。`,{'长度':len,'上端':u,'下端':v,'代码行':2})}e(values(),n,-1,'FFT 计算完成。',{'代码行':3})} },
  {slug:'graph/max-flow',title:'最大流与残留网络',summary:'使用广度优先搜索寻找增广路径，更新正向与反向残量。',hint:'输入 4 个 0–20 整数，依次为 s→a、s→b、a→t、b→t 的容量；a→b 容量为 1。',input:[4,3,2,5],min:0,max:20,minLen:4,maxLen:4,complexity:'O(VE²)',
   code:['初始化残量网络','用 BFS 查找增广路径','沿路径更新正反向残量','重复直到不存在增广路径'],
   run:(a,e)=>{let c=Array.from({length:4},()=>Array(4).fill(0));c[0][1]=a[0];c[0][2]=a[1];c[1][3]=a[2];c[2][3]=a[3];c[1][2]=1;let flow=0;const show=(msg:string,line:number)=>e(c.flat(),4,-1,msg,{'总流量':flow,'代码行':line});show('行和列分别表示 s、a、b、t；表中为当前残量。',0);while(true){let prev=Array(4).fill(-1),q=[0];prev[0]=0;for(let h=0;h<q.length&&prev[3]<0;h++)for(let v=0;v<4;v++)if(prev[v]<0&&c[q[h]][v]>0){prev[v]=q[h];q.push(v)}if(prev[3]<0)break;let d=Infinity,path=[3];for(let v=3;v!==0;v=prev[v]){d=Math.min(d,c[prev[v]][v]);path.push(prev[v])}show(`找到增广路径 ${path.reverse().map(v=>['s','a','b','t'][v]).join(' → ')}，瓶颈为 ${d}。`,1);for(let v=3;v!==0;v=prev[v]){c[prev[v]][v]-=d;c[v][prev[v]]+=d}flow+=d;show(`增广 ${d}，更新正向和反向残量。`,2)}show(`不存在增广路径，最大流为 ${flow}。`,3)} },
  {slug:'graph/bipartite',title:'最大二分匹配',summary:'通过增广路径逐个尝试为左侧顶点匹配右侧顶点。',hint:'输入 4 个 0 或 1，表示 2×2 邻接矩阵。',input:[1,1,1,0],min:0,max:1,minLen:4,maxLen:4,complexity:'O(VE)',
   code:['逐一尝试匹配左侧顶点','遍历相邻右侧顶点','若已匹配则递归寻找替代','更新匹配并输出结果'],
   run:(a,e)=>{let match=[-1,-1],seen=[false,false];const show=(msg:string,line:number)=>e(a.map((v,i)=>`${v}${match[i%2]===Math.floor(i/2)?' ✓':''}`),2,-1,msg,{'右侧匹配':match.map(x=>x<0?'空':`L${x+1}`).join(', '),'代码行':line});const dfs=(u:number):boolean=>{for(let v=0;v<2;v++)if(a[u*2+v]&&!seen[v]){seen[v]=true;show(`L${u+1} 尝试 R${v+1}。`,1);if(match[v]<0||dfs(match[v])){match[v]=u;show(`R${v+1} 匹配 L${u+1}。`,3);return true}}return false};for(let u=0;u<2;u++){seen=[false,false];dfs(u)}show(`最大匹配数为 ${match.filter(x=>x>=0).length}。`,3)} }
,
 {slug:'geometry/intersection',title:'线段相交判定',summary:'使用叉积方向和包围盒判断两线段是否相交，包含端点与共线情形。',hint:'输入八个整数，依次为线段两个端点的横纵坐标。',input:[0,0,4,4,0,4,4,0],min:-20,max:20,minLen:8,maxLen:8,complexity:'O(1)',code:['计算四个方向叉积','判断包围盒相交','方向跨立且包围盒相交则相交'],run:(a,e)=>{let [ax,ay,bx,by,cx,cy,dx,dy]=a;const cross=(x:number,y:number,u:number,v:number,p:number,q:number)=>(u-x)*(q-y)-(v-y)*(p-x);let c1=cross(ax,ay,bx,by,cx,cy),c2=cross(ax,ay,bx,by,dx,dy),c3=cross(cx,cy,dx,dy,ax,ay),c4=cross(cx,cy,dx,dy,bx,by),box=Math.max(Math.min(ax,bx),Math.min(cx,dx))<=Math.min(Math.max(ax,bx),Math.max(cx,dx))&&Math.max(Math.min(ay,by),Math.min(cy,dy))<=Math.min(Math.max(ay,by),Math.max(cy,dy));e([c1,c2,c3,c4],4,0,`四个方向叉积依次为 ${c1}, ${c2}, ${c3}, ${c4}。`,{'代码行':0});e([c1,c2,c3,c4],4,-1,`包围盒${box?'相交':'不相交'}。`,{'代码行':1});let ok=box&&c1*c2<=0&&c3*c4<=0;e([c1,c2,c3,c4],4,-1,ok?'两条线段相交。':'两条线段不相交。',{'代码行':2})}},
 {slug:'dp/assembly-line',title:'流水线调度 ALS',summary:'逐站比较留在线路和切换线路的代价，计算最短时间。',hint:'输入偶数个数字：前半是第一条线各站时间，后半是第二条线；换线时间固定为 1，入口出口为 0。',input:[4,5,3,2,6,3],min:0,max:30,minLen:2,maxLen:10,complexity:'O(n)',code:['初始化两条线第一站的用时','每一站比较留在线路或换线','输出两条线最后一站的较小值'],run:(a,e)=>{let n=Math.floor(a.length/2),x=a.slice(0,n),y=a.slice(n,n*2),d=[x[0],y[0]],table=[...d];e(table,2,0,`第一站用时分别为 ${d.join('、')}。`,{'代码行':0});for(let i=1;i<n;i++){let next=[Math.min(d[0],d[1]+1)+x[i],Math.min(d[1],d[0]+1)+y[i]];d=next;table.push(...d);e(table,2,2*i,`第 ${i+1} 站：两条线路最短用时分别为 ${d.join('、')}。`,{'站':i+1,'代码行':1})}e(table,2,-1,`最短用时为 ${Math.min(...d)}。`,{'代码行':2})}},
 {slug:'dp/optimal-bst',title:'最优二叉搜索树 OBST',summary:'枚举根节点，以区间动态规划计算最小加权查找代价。',hint:'输入 1–6 个非负整数，代表各键的访问权重；本例不包含查找失败权重。',input:[3,1,4,2],min:0,max:20,minLen:1,maxLen:6,complexity:'O(n³)',code:['空区间代价为 0','按区间长度递增','枚举根并加上区间权重总和','返回全区间最优代价'],run:(a,e)=>{let n=a.length,d=Array.from({length:n},()=>Array(n).fill(0));for(let len=1;len<=n;len++)for(let i=0;i+len<=n;i++){let j=i+len-1,sum=a.slice(i,j+1).reduce((x,y)=>x+y,0),best=Infinity;for(let k=i;k<=j;k++){let v=sum+(k>i?d[i][k-1]:0)+(k<j?d[k+1][j]:0);best=Math.min(best,v);d[i][j]=best;e(d.flat(),n,i*n+j,`区间 ${i+1}–${j+1} 以第 ${k+1} 个键为根，代价 ${v}，当前最小 ${best}。`,{'根':k+1,'代码行':2})}}e(d.flat(),n,n-1,`最小加权代价为 ${d[0][n-1]}。`,{'代码行':3})}}
,
 {slug:'geometry/hull',title:'凸包',summary:'使用单调链按坐标排序并用叉积维护凸包上下边界。',hint:'输入 6–12 个整数，每两个整数表示一个点；末尾多余整数忽略。',input:[0,0,2,0,2,2,0,2,1,1],min:-9,max:9,minLen:6,maxLen:12,complexity:'O(n log n)',code:['去重并按坐标排序','依次加入点，弹出非左转的点','反向构造另一条边界','拼接上下边界'],run:(a,e)=>{let p:{x:number;y:number}[]=[];for(let i=0;i+1<a.length;i+=2)if(!p.some(v=>v.x===a[i]&&v.y===a[i+1]))p.push({x:a[i],y:a[i+1]});p.sort((u,v)=>u.x-v.x||u.y-v.y);const cross=(u:typeof p[number],v:typeof p[number],w:typeof p[number])=>(v.x-u.x)*(w.y-u.y)-(v.y-u.y)*(w.x-u.x);let low:typeof p=[],up:typeof p=[];const show=(msg:string,line:number)=>e(p.map(v=>`(${v.x},${v.y})`),Math.max(p.length,1),-1,msg,{'下边界':low.map(v=>`(${v.x},${v.y})`).join(' '),'上边界':up.map(v=>`(${v.x},${v.y})`).join(' '),'代码行':line});show('已按坐标排序并去除重复点。',0);if(p.length<=1){show('凸包仅包含这些点。',3);return}for(const v of p){while(low.length>=2&&cross(low[low.length-2],low[low.length-1],v)<=0){low.pop();show('下边界出现非左转，弹出末尾点。',1)}low.push(v);show(`加入点 (${v.x},${v.y})。`,1)}for(const v of [...p].reverse()){while(up.length>=2&&cross(up[up.length-2],up[up.length-1],v)<=0){up.pop();show('上边界出现非左转，弹出末尾点。',2)}up.push(v);show(`加入点 (${v.x},${v.y})。`,2)}show(`凸包顶点：${[...low.slice(0,-1),...up.slice(0,-1)].map(v=>`(${v.x},${v.y})`).join(' → ')}。`,3)}},
 {slug:'fft/polynomial',title:'多项式计算',summary:'使用霍纳法则从高次到低次计算多项式。',hint:'第一个数为 x，后续依次是常数项到高次项系数。',input:[2,1,2,3],min:-9,max:9,minLen:2,maxLen:8,complexity:'O(n)',code:['初始化结果为 0','从高次到低次枚举系数','结果乘 x 后加上当前系数','输出结果'],run:(a,e)=>{let x=a[0],coeff=a.slice(1),v=0;for(let i=coeff.length-1;i>=0;i--){let old=v;v=v*x+coeff[i];e(coeff,coeff.length,i,`(${old}) × ${x} + ${coeff[i]} = ${v}。`,{'结果':v,'次数':i,'代码行':2})}e(coeff,coeff.length,-1,`多项式的值为 ${v}。`,{'结果':v,'代码行':3})}}
,
 {slug:'oi/priority-queue',title:'优先队列与堆',summary:'依次将数据插入最大堆，然后反复取出最大元素。',hint:'输入 1–10 个整数，依次插入最大优先队列。',input:[4,1,7,3,8,2],min:-9,max:99,minLen:1,maxLen:10,complexity:'每次操作 O(log n)',code:['将元素插入堆尾并向上调整','取出堆顶并把堆尾移到堆顶','向下调整以维护最大堆','重复直到堆为空'],run:(a,e)=>{let h:number[]=[],out:number[]=[];const show=(msg:string,line:number,i=-1)=>e(h.length?h:['空'],Math.max(h.length,1),i,msg,{'已取出':out.join(', ')||'无','代码行':line});for(const v of a){h.push(v);let i=h.length-1;show(`插入 ${v} 到堆尾。`,0,i);while(i>0){let p=Math.floor((i-1)/2);if(h[p]>=h[i])break;[h[p],h[i]]=[h[i],h[p]];i=p;show('与父节点交换，继续向上调整。',0,i)}}while(h.length){let v=h[0],tail=h.pop()!;out.push(v);if(h.length)h[0]=tail;show(`取出最大值 ${v}。`,1,0);let i=0;while(2*i+1<h.length){let j=2*i+1;if(j+1<h.length&&h[j+1]>h[j])j++;if(h[i]>=h[j])break;[h[i],h[j]]=[h[j],h[i]];i=j;show('与较大的孩子交换，继续向下调整。',2,i)}}show('队列已空。',3)}},
 {slug:'oi/multiway-merge',title:'多路归并',summary:'将输入分为三段，分别排序后逐次选择各段首部的最小值。',hint:'输入 3–12 个整数，按输入顺序分为三组。',input:[7,1,5,4,2,8,6,3,9],min:-9,max:99,minLen:3,maxLen:12,complexity:'本演示 O(n log n)',code:['将三组分别排序','比较各组当前首元素','取出最小值并移动对应指针','直到所有组为空'],run:(a,e)=>{let groups=[[] as number[],[] as number[],[] as number[]];a.forEach((v,i)=>groups[Math.min(2,Math.floor(i*3/a.length))].push(v));groups.forEach(g=>g.sort((x,y)=>x-y));let pos=[0,0,0],out:number[]=[];const show=(msg:string,line:number)=>e(groups.flatMap((g,i)=>[...g.slice(pos[i]).map(String),'|']),a.length+3,-1,msg,{'输出':out.join(', ')||'空','代码行':line});show('三组分别排序完成，竖线分隔各组。',0);while(out.length<a.length){let k=-1;for(let i=0;i<3;i++)if(pos[i]<groups[i].length&&(k<0||groups[i][pos[i]]<groups[k][pos[k]]))k=i;let v=groups[k][pos[k]++];out.push(v);show(`取第 ${k+1} 组的首元素 ${v}。`,2)}show('归并完成。',3)}},
 {slug:'oi/shuffle',title:'随机置换',summary:'Fisher–Yates 洗牌：每一轮等概率选择一个尚未确定的位置。',hint:'输入 2–10 个整数；每次应用输入重新生成随机步骤，回放期间随机选择保持不变。',input:[1,2,3,4,5],min:-9,max:99,minLen:2,maxLen:10,complexity:'O(n)',code:['从末尾开始向前遍历','从尚未确定的位置中等概率选择 j','交换当前位置和 j','输出随机排列'],run:(a,e)=>{let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];e([...b],b.length,i,`随机选择位置 ${j+1}，与位置 ${i+1} 交换。`,{'i':i+1,'j':j+1,'代码行':2})}e([...b],b.length,-1,'随机置换完成。',{'代码行':3})}}
,
 {slug:'oi/backtracking',title:'回溯 · 子集和',summary:'递归尝试选择或跳过每个数字，找到一个和为目标的子集。',hint:'第一个数为目标，后面的数为候选数字（最多 7 个）。',input:[7,2,3,4,5],min:0,max:20,minLen:2,maxLen:8,complexity:'O(2ⁿ)',code:['若所有数字已处理，判断和是否等于目标','选择当前数字并递归','撤销选择，尝试跳过','返回搜索结果'],run:(a,e)=>{let target=a[0],b=a.slice(1),chosen:number[]=[],found:number[]|null=null;const show=(i:number,sum:number,msg:string,line:number)=>e(b,b.length,i<b.length?i:-1,msg,{'目标':target,'当前和':sum,'已选':chosen.join(', ')||'无','代码行':line});const dfs=(i:number,sum:number):boolean=>{show(i,sum,`处理第 ${i+1} 个位置，当前和 ${sum}。`,0);if(i===b.length){if(sum===target){found=[...chosen];return true}return false}chosen.push(b[i]);show(i,sum+b[i],`选择 ${b[i]}。`,1);if(dfs(i+1,sum+b[i]))return true;chosen.pop();show(i,sum,`撤销 ${b[i]}，尝试跳过。`,2);return dfs(i+1,sum)};dfs(0,0);show(b.length,found?target:0,found?`找到满足条件的子集：${(found as number[]).join(', ')||'空集'}。`:'不存在符合条件的子集。',3)}}
,
 {slug:'oi/hiring',title:'随机化雇佣问题',summary:'随机排列候选人并依次面试，遇到更优秀者就更新最优人选。',hint:'输入 2–10 个整数表示候选人的能力值；数值越大越优秀。',input:[4,7,2,9,5],min:0,max:99,minLen:2,maxLen:10,complexity:'O(n)',code:['随机置换候选人','逐个面试','若当前人选优于已见最优者则雇佣','输出雇佣次数'],run:(a,e)=>{let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}e(b,b.length,-1,'已随机确定面试顺序。',{'代码行':0});let best=-Infinity,count=0;for(let i=0;i<b.length;i++){let take=b[i]>best;if(take){best=b[i];count++}e(b,b.length,i,`面试能力值 ${b[i]}：${take?'优于已见所有人，雇佣':'不优于当前最优，不雇佣'}。`,{'最优能力':best,'雇佣次数':count,'代码行':take?2:1})}e(b,b.length,-1,`面试结束，共雇佣 ${count} 次。`,{'最优能力':best,'雇佣次数':count,'代码行':3})}}

];
export const courseAlgorithms = specs.map(create);
