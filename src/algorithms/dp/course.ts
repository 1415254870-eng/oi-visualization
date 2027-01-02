import { hiringTrace, shuffleTrace, subsetTrace } from './design';
import { automatonTrace } from './automaton';
import { priorityTrace } from './priority-queue';
import { multiwayTrace } from './multiway';
import type { AlgorithmMeta, TraceStep, InputSpec, Scene } from '../../engine/types';
import { gridScene, node } from '../../engine/scene';
import { crossTrace, intersectionTrace, hullTrace, maxFlowTrace, matchingTrace, dftTrace, fftTrace } from './course-graphs';

type Emit = (values: (string | number)[], cols: number, active: number, caption: string, vars?: Record<string, string | number>, table?: Scene['dpTable']) => void;
type Spec = { slug: string; title: string; summary: string; hint: string; input: number[]; min: number; max: number; minLen: number; maxLen: number; complexity: string; pairError?: string; rank?: boolean; code: string[] } & ({ run: (a: number[], emit: Emit) => void } | { visual: (input: number[]) => TraceStep[] });
function courseInput(s: Spec): InputSpec {
  const { min, max, minLen, maxLen, pairError, rank } = s;
  const spec: InputSpec = { min, max, minLen, maxLen };
  const draw = (n: number) => Math.floor(Math.random() * n);
  if (pairError) {
    spec.check = a => a.length % 2 ? pairError : null;
    spec.random = () => Array.from({ length: minLen + 2 * draw((maxLen - minLen) / 2 + 1) },
      () => min + draw(max - min + 1));
  } else if (rank) {
    spec.check = a => a[0] > a.length - 1 ? `k 须在 1 到 ${a.length - 1} 之间` : null;
    spec.random = () => {
      const size = minLen - 1 + draw(maxLen - minLen + 1);
      return [1 + draw(size), ...Array.from({ length: size }, () => min + draw(max - min + 1))];
    };
  }
  return spec;
}

function create(s: Spec): AlgorithmMeta {
  return {
    slug: s.slug, title: s.title, chapter: '课程算法', category: 'oi', summary: s.summary,
    complexity: { time: s.complexity, space: '依具体演示而定' }, difficulty: '进阶', inputHint: s.hint,
    defaultInput: s.input, input: courseInput(s),
    codeLabel: '伪代码', code: { cpp: s.code.map((text, i) => ({ text, anchor: `line${i}` })) },
    doc: [{ heading: '演示说明', body: s.summary }],
    quiz: [],
    generate: (input) => {
      if ('visual' in s) return s.visual(input);
      const steps: TraceStep[] = [];
      const emit: Emit = (values, cols, active, caption, vars = {}, table) => {
        const nodes = values.map((value, i) => node(`v${i}`, value, i === active ? 'active' : 'default'));
        const scene = gridScene(nodes, cols);
        if (table) scene.dpTable = table;
        steps.push({ id: steps.length, anchor: `line${Math.min(Number(vars['代码行'] ?? 0), s.code.length - 1)}`, phase: '演示', caption, scene, vars });
      };
      s.run(input, emit);
      return steps;
    },
  };
}
function lcs(a: number[], emit: Emit) {
  const m = Math.floor(a.length / 2), x = a.slice(0, m), y = a.slice(m);
  const n = y.length, w = n + 1;
  const dp = Array.from({length:m+1}, (_, i) =>
    Array.from({length:w}, (_, j): string | number => i && j ? '·' : 0));
  const show = (i: number, j: number, caption: string, line: number, sources: number[] = []) =>
    emit(dp.flat(), w, i*w+j, caption, {行:i, 列:j, 代码行:line},
      {corner:'A / B', rows:['∅', ...x.map(String)], columns:['∅', ...y.map(String)], sources, guide:{kind:'lcs',a:x,b:y,i,j,done:line===4}});
  show(0, 0, '第一行和第一列表示空前缀，与任何序列的公共子序列长度均为 0。', 0);
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    const index = i*w+j;
    if (x[i-1] === y[j-1]) {
      const prev = Number(dp[i-1][j-1]);
      dp[i][j] = prev + 1;
      show(i, j, `两个元素都是 ${x[i-1]}，左上角加一，${prev} + 1 = ${prev+1}。`, 2, [index-w-1]);
    } else {
      const up = Number(dp[i-1][j]), left = Number(dp[i][j-1]);
      dp[i][j] = Math.max(up, left);
      show(i, j, `${x[i-1]} 与 ${y[j-1]} 不同，取上方和左方的较大值，max(${up}, ${left}) = ${dp[i][j]}。`, 3, [index-w, index-1]);
    }
  }
  show(m, n, `最长公共子序列长度为 ${dp[m][n]}。`, 4);
}

function intervalCost(data: number[], emit: Emit, matrix: boolean) {
  const n = matrix ? data.length - 1 : data.length;
  const d = Array.from({length:n}, () => Array<number>(n).fill(Infinity));
  const choices = Array.from({length:n},()=>Array<number>(n).fill(-1));
  const names = Array.from({length:n}, (_, i) => (matrix ? 'A' : 'K') + (i+1));
  function show(i: number, j: number, caption: string, line: number, sources: number[] = [], k?: number) {
    const cells = d.flat().map((v, index) => index % n < Math.floor(index/n) ? '' : isFinite(v) ? v : '·');
    emit(cells, n, i*n+j, caption, {行:i+1, 列:j+1, 代码行:line,
      ...(k === undefined ? {} : {[matrix ? '分割点' : '根']:k+1})},
      {corner:'起止', rows:names, columns:names, sources, guide:{kind:matrix?'chain':'bst',data,i,j,k,choices:choices.map(row=>[...row]),done:line===(matrix?4:3)}});
  }
  if (matrix) for (let i = 0; i < n; i++) d[i][i] = 0;
  show(0, 0, matrix ? `维度序列为 ${data.join(' × ')}。单个矩阵无需相乘，主对角线为 0。`
    : `各键权重依次为 ${data.join('、')}。空子树代价为 0。`, 0);
  for (let len = matrix ? 2 : 1; len <= n; len++) for (let i = 0; i+len <= n; i++) {
    const j = i+len-1;
    const weight = matrix ? 0 : data.slice(i,j+1).reduce((a,b) => a+b, 0);
    for (let k = i; k <= (matrix ? j-1 : j); k++) {
      const leftEnd = matrix ? k : k-1;
      const sources: number[] = [];
      if (leftEnd >= i) sources.push(i*n+leftEnd);
      if (k < j) sources.push((k+1)*n+j);
      const left = leftEnd >= i ? d[i][leftEnd] : 0, right = k < j ? d[k+1][j] : 0;
      const extra = matrix ? data[i]*data[k+1]*data[j+1] : weight;
      const cost = left + right + extra;
      if(cost < d[i][j]) { d[i][j] = cost; choices[i][j] = k; }
      const decision = matrix ? `在 A${k+1} 后分割` : `以 K${k+1} 为根`;
      const term = matrix ? `${data[i]}×${data[k+1]}×${data[j+1]}` : String(weight);
      show(i, j, `${decision}，${left} + ${right} + ${term} = ${cost}，当前最小值 ${d[i][j]}。`,
        matrix ? 3 : 2, sources, k);
    }
  }
  show(0, n-1, matrix ? `最少需要 ${d[0][n-1]} 次标量乘法。` : `最小加权代价为 ${d[0][n-1]}。`, matrix ? 4 : 3);
}

function assembly(a: number[], emit: Emit) {
  const n = a.length/2;
  const dp = Array<number | string>(2*n).fill('·');
  const prev=Array<number>(2*n).fill(-1);
  const guide=(done=false)=>({kind:'lines' as const,times:a,prev:[...prev],done});
  const table = {corner:'工站', rows:Array.from({length:n}, (_, i) => String(i+1)), columns:['线路 1','线路 2']};
  dp[0] = a[0]; dp[1] = a[n];
  emit([...dp], 2, -1, `第一站用时分别为 ${a[0]}、${a[n]}。`, {代码行:0}, {...table, sources:[],guide:guide()});
  for (let i = 1; i < n; i++) for (let line = 0; line < 2; line++) {
    const id = i*2+line, stay = id-2, change = i*2-1-line;
    const cost = a[i+line*n], best = Math.min(Number(dp[stay]),Number(dp[change])+1);
    prev[id]=Number(dp[stay])===best?stay:change;
    dp[id] = best + cost;
    emit([...dp], 2, id, `第 ${i+1} 站到线路 ${line+1}，留在原线或换线加 1，再加工站用时。min(${dp[stay]}, ${dp[change]} + 1) + ${cost} = ${dp[id]}。`,
      {站:i+1, 线路:line+1, 代码行:1}, {...table, sources:[stay,change],guide:guide()});
  }
  const end = 2*n-2;
  const winner = Number(dp[end]) <= Number(dp[end+1]) ? end : end+1;
  emit(dp, 2, winner, `最短用时为 ${dp[winner]}。`, {代码行:2}, {...table, sources:[],guide:guide(true)});
}

function activityTrace(input:number[]) {
  const jobs = Array.from({length:input.length/2},(_,p)=>({
    id:p+1, s:Math.min(input[2*p],input[2*p+1]), t:Math.max(input[2*p],input[2*p+1]),
  }));
  type Activity=NonNullable<Scene['activity']>;
  const selectedAt:number[]=[];
  const steps:TraceStep[]=[], chosen:number[]=[];
  let end=-1;
  function show(phase:Activity['phase'], index:number, caption:string, boundary=end, sort?:Activity['sort']) {
    const line={input:0,compare:0,merge:0,sorted:0,check:1,accept:2,skip:2,done:3}[phase];
    const scene=gridScene(jobs.map((v,p)=>node('a'+v.id,v.s+'-'+v.t,p===index?'active':'default')),jobs.length);
    scene.activity={jobs:[...jobs],index,chosen:[...chosen],end:boundary,phase,sort,selectedAt:[...selectedAt]};
    steps.push({id:steps.length,anchor:'line'+line,scene,caption,
      phase:{input:'输入顺序',compare:'比较结束时间',merge:'合并有序段',sorted:'结束时间排序',check:'检查能否衔接',accept:'选入',skip:'跳过',done:'完成'}[phase],
      vars:{已选:chosen.join(',')||'无',最早可用时间:end<0?'—':end,代码行:line}});
  }
  show('input',-1,'先按结束时间升序排列。活动编号保持不变，排序时还不做选择。');
  function mergeSort(lo:number,hi:number) {
    if(hi-lo<2)return;
    const mid=Math.floor((lo+hi)/2);
    mergeSort(lo,mid);
    mergeSort(mid,hi);
    const merged:typeof jobs=[];
    let left=lo,right=mid;
    while(left<mid&&right<hi){
      const a=jobs[left], b=jobs[right];
      const next=(a.t-b.t||a.s-b.s||a.id-b.id)<=0?a:b;
      merged.push(next);
      const reason=a.t!==b.t?'结束更早':a.s!==b.s?'结束相同，开始更早':'起止时间相同，原编号更小';
      show('compare',-1,`比较 A${a.id} 和 A${b.id}，A${next.id} ${reason}，先放入合并序列。`,end,
        {lo,mid,hi,left,right,output:merged.map(v=>v.id)});
      if(next===a)left++;else right++;
    }
    merged.push(...jobs.slice(left,mid),...jobs.slice(right,hi));
    jobs.splice(lo,hi-lo,...merged);
    show('merge',-1,'接上剩余活动，按合并后的顺序写回时间轴。',end,
      {lo,mid,hi,left:-1,right:-1,output:merged.map(v=>v.id)});
  }
  mergeSort(0,jobs.length);
  show('sorted',-1,'编号沿用输入顺序。按结束时间从早到晚检查，给后续活动留出尽可能多的时间。');
  jobs.forEach(({id,s,t},i)=>{
    const before=end;
    show('check',i,before<0?`A${id} 最早结束，当前还没有安排活动。`:`检查 A${id} 的开始时间 ${s} 是否早于上个已选活动的结束时间 ${before}。`);
    if(s>=before){
      selectedAt.push(steps.length);
      chosen.push(id);
      end=t;
      show('accept',i,`选入 A${id}，下一项活动最早可以从 ${t} 开始。`,before);
    } else show('skip',i,`${s} < ${before}，跳过 A${id}，可用时间保持在 ${before}。`);
  });
  show('done',-1,`共选择 ${chosen.length} 个活动。`);
  return steps;
}

const specs: Spec[] = [
  { slug:'dp/lcs-numbers', title:'最长公共子序列 LCS', summary:'把输入分为两个序列，逐格计算最长公共子序列长度。', hint:'输入 2–10 个整数，前半为 A，后半为 B，奇数个时 B 多一个元素。', input:[1,2,3,2,1,3], min:0,max:9,minLen:2,maxLen:10,complexity:'O(mn)',
    code:['初始化第一行和第一列为 0','依次遍历序列 A 和 B','若元素相等：dp[i][j] = dp[i-1][j-1] + 1','否则取上方和左方的较大值','返回 dp[m][n]'],
    run: lcs },
  { slug:'dp/matrix-chain',title:'矩阵链乘法 MCM', summary:'枚举区间及分割位置，求最少标量乘法次数。',hint:'输入 3–7 个正整数作为矩阵维度，例如 10,30,5,60。',input:[10,30,5,60],min:1,max:99,minLen:3,maxLen:7,complexity:'O(n³)',
    code:['对角线为 0，其他有效区间初值为 ∞','按区间长度递增','枚举分割点 k','dp[i][j] = min(dp[i][j], dp[i][k] + dp[k+1][j] + p[i-1]p[k]p[j])','返回 dp[1][n]'],
    run: (p,e) => intervalCost(p,e,true) },
  {slug:'greedy/activity',pairError:'缺少最后一个活动的结束时间，请成对输入起止时间',title:'活动安排',summary:'按结束时间排序，依次选择与已选活动兼容的活动。',hint:'输入偶数个整数，每两个表示一个活动的开始与结束时间，起止顺序颠倒时自动交换。',input:[5,7,1,4,8,9,0,6,3,5],min:0,max:20,minLen:2,maxLen:12,complexity:'O(n log n)',
   code:['按结束时间递增排序','依次检查每个活动','若开始时间不早于上个活动的结束时间，则选择','输出已选择的活动'],
   visual:activityTrace },
  {slug:'geometry/cross',title:'叉积与方向判断',summary:'用向量叉积判断三个点的转向。',hint:'输入六个整数：Ax, Ay, Bx, By, Cx, Cy。',input:[0,0,3,1,2,4],min:-20,max:20,minLen:6,maxLen:6,complexity:'O(1)',
    code:['构造向量 AB 和 AC','计算叉积 AB.x * AC.y - AB.y * AC.x','正数左转，负数右转，零表示共线'],
    visual: crossTrace },
  {slug:'oi/selection-statistic',rank:true,title:'顺序统计量',summary:'使用分区过程寻找第 k 小的数。',hint:'第一个整数是 k，后面是数据；k 必须在 1 到数据个数之间。',input:[3,7,2,9,1,4,6],min:1,max:99,minLen:2,maxLen:10,complexity:'平均 O(n)，最坏 O(n²)',
   code:['取一个基准并分区','确定基准的最终位置','目标在左侧或右侧时继续分区','返回第 k 小的值'],
   visual: input => {
     const a = input.slice(1), k = input[0]-1;
     const steps: TraceStep[] = [];
     let l = 0, r = a.length-1, q = l, pivot = a[r];
     const show = (active: number, caption: string, line: number, scan = -1, checked?: number) => {
       const anchor = 'line' + line;
       const scene = gridScene(a.map((v,x) => node('v'+x,v,x===active?'active':'default')), a.length);
       scene.sortGuide = { kind:'rank', anchor, l, r, k, q, pivot, scan, checked };
       steps.push({id:steps.length, anchor, phase: ['分区','基准归位','缩小区间','完成'][line], scene,
         vars:{目标序号:k+1, 当前区间:`[${l}, ${r}]`, 代码行:line}, caption});
     };
     while (l < r) {
       pivot = a[r];
       q = l;
       show(r, `选择 ${pivot} 为基准，q 指向下一次写入的位置。`, 0);
       for (let j = l; j < r; j++) {
         const checked = a[j], accepted = checked <= pivot;
         if (accepted) {
           [a[q], a[j]] = [a[j], a[q]];
           q++;
         }
         show(accepted ? q-1 : j, `检查 ${checked}，小于等于基准的部分长度为 ${q-l}。`, 0, j, checked);
       }
       [a[q], a[r]] = [a[r], a[q]];
       show(q, `基准最终位于第 ${q+1} 位。`, 1);
       if (q === k) break;
       if (k < q) r = q-1;
       else l = q+1;
       show(k, `继续在第 ${l+1} 至 ${r+1} 位查找。`, 2);
     }
     show(k, `第 ${k+1} 小的数为 ${a[k]}。`, 3);
     return steps;
   } },
  {slug:'oi/automaton',title:'有限自动机字符串匹配',summary:'构造状态转移表，再按输入字符推进匹配状态。',hint:'输入 4–12 个数字；前两个是模式，其余是主串，数字表示字符。',input:[1,2,1,2,1,1,2],min:0,max:3,minLen:4,maxLen:12,complexity:'O(m²|Σ| + n)',
   code:['构造模式前缀对应的状态','计算每个状态遇到字符后的转移','逐字符更新状态','状态等于模式长度时匹配成功'],
   visual: automatonTrace },
  {slug:'fft/dft',title:'离散傅里叶变换 DFT',summary:'直接计算 n 个频率，每个频率累加 n 项，共 n² 项。FFT 用分治加速同一变换。',hint:'输入 2–8 个整数作为实数序列。',input:[1,2,3,4],min:-9,max:9,minLen:2,maxLen:8,complexity:'O(n²)',
   code:['对每个频率 k 初始化 X[k]','依次累加 x[j] exp(-2πijk/n)','输出所有频率'],
   visual: dftTrace },
  {slug:'fft/fft',title:'快速傅里叶变换 FFT',summary:'用蝶形运算计算 DFT。补零后长度为 N，共 log₂ N 层，每层 N/2 对。',hint:'输入 2、4 或 8 个整数；其他长度会补零至下一个 2 的幂。',input:[1,2,3,4],min:-9,max:9,minLen:2,maxLen:8,complexity:'O(n log n)',
   code:['补零并按位逆序排列','长度从 2 开始倍增','计算旋转因子并执行蝶形合并','输出频域结果'],
   visual: fftTrace },
  {slug:'graph/max-flow',title:'最大流与残留网络',summary:'使用广度优先搜索寻找增广路径，更新正向与反向残量。',hint:'输入 4 个 0–20 整数，依次为 s→a、s→b、a→t、b→t 的容量；a→b 容量为 1。',input:[4,3,2,5],min:0,max:20,minLen:4,maxLen:4,complexity:'O(VE²)',
   code:['初始化残量网络','BFS 入队、出队，记录前驱寻找增广路','按瓶颈更新正反向残量，重复 BFS','无增广路时，DFS 沿正残量边标记可达集 S','累加原图从 S 到 T 的边容量，得到最小割'],
   visual: maxFlowTrace },
  {slug:'graph/bipartite',title:'最大二分匹配',summary:'通过增广路径逐个尝试为左侧顶点匹配右侧顶点。',hint:'输入 4 个 0 或 1，表示 2×2 邻接矩阵。',input:[1,1,1,0],min:0,max:1,minLen:4,maxLen:4,complexity:'O(VE)',
   code:['逐一尝试匹配左侧顶点','遍历相邻右侧顶点','若已匹配则递归寻找替代','更新匹配并输出结果'],
   visual: matchingTrace }
,
 {slug:'geometry/intersection',title:'线段相交判定',summary:'使用叉积方向和包围盒判断两线段是否相交，包含端点与共线情形。',hint:'输入八个整数，依次为线段两个端点的横纵坐标。',input:[0,0,4,4,0,4,4,0],min:-20,max:20,minLen:8,maxLen:8,complexity:'O(1)',code:['计算四个方向叉积','判断包围盒相交','方向跨立且包围盒相交则相交'],visual: intersectionTrace },
 {slug:'dp/assembly-line',pairError:'两条线路的站数必须相同，请输入偶数个用时',title:'流水线调度 ALS',summary:'逐站比较留在线路和切换线路的代价，计算最短时间。',hint:'输入偶数个数字：前半是第一条线各站时间，后半是第二条线；换线时间固定为 1，入口出口为 0。',input:[4,5,3,2,6,3],min:0,max:30,minLen:2,maxLen:10,complexity:'O(n)',code:['初始化两条线第一站的用时','每一站比较留在线路或换线','输出两条线最后一站的较小值'],run: assembly },
 {slug:'dp/optimal-bst',title:'最优二叉搜索树 OBST',summary:'枚举根节点，以区间动态规划计算最小加权查找代价。',hint:'输入 1–6 个非负整数，代表各键的访问权重；本例不包含查找失败权重。',input:[3,1,4,2],min:0,max:20,minLen:1,maxLen:6,complexity:'O(n³)',code:['空区间代价为 0','按区间长度递增','枚举根并加上区间权重总和','返回全区间最优代价'],run: (a,e) => intervalCost(a,e,false) }
,
 {slug:'geometry/hull',pairError:'缺少最后一个点的纵坐标，请成对输入 x 和 y',title:'凸包',summary:'Graham 扫描先按极角排序，再用栈维护左转边界。排序用时 O(n log n)，扫描用时 O(n)。',hint:'输入 6–12 个整数，每两个整数表示一个点，只保留凸包拐点。',input:[0,0,4,0,4,4,0,4,2,0,2,2],min:-9,max:9,minLen:6,maxLen:12,complexity:'O(n log n)',code:['去重，选最低且最左的点 P 入栈','其余点按极角升序排列，同角按距离平方升序','遍历点 Q，栈顶两点与 Q 非左转时反复弹栈','将 Q 入栈，继续扫描','连接栈底和栈顶，计算凸包周长'],visual: hullTrace },
 {slug:'fft/polynomial',title:'多项式计算',summary:'使用霍纳法则从高次到低次计算多项式。',hint:'第一个数为 x，后续依次是常数项到高次项系数。',input:[2,1,2,3],min:-9,max:9,minLen:2,maxLen:8,complexity:'O(n)',code:['初始化结果为 0','从高次到低次枚举系数','结果乘 x 后加上当前系数','输出结果'],run:(a,e)=>{let x=a[0],coeff=a.slice(1),v=0;for(let i=coeff.length-1;i>=0;i--){let old=v;v=v*x+coeff[i];e(coeff,coeff.length,i,`(${old}) × ${x} + ${coeff[i]} = ${v}。`,{'结果':v,'次数':i,'代码行':2})}e(coeff,coeff.length,-1,`多项式的值为 ${v}。`,{'结果':v,'代码行':3})}}
,
 {slug:'oi/priority-queue',title:'优先队列与堆',summary:'依次将数据插入最大堆，然后反复取出最大元素。',hint:'输入 1–10 个整数，依次插入最大优先队列。',input:[4,1,7,3,8,2],min:-9,max:99,minLen:1,maxLen:10,complexity:'每次操作 O(log n)',code:['将新元素插入堆尾 i','比较 i 与父结点 p = (i - 1) / 2 向下取整','若子大于父，交换并继续上浮','选择堆顶最大值出队','交换堆顶与堆尾，再删除末尾元素','选出较大的孩子 j','若父结点不小于孩子，停止下沉','否则交换，继续向下调整','重复出队直到堆为空'],visual:priorityTrace},
 {slug:'oi/multiway-merge',title:'多路归并',summary:'将输入分为三段，分别排序后逐次选择各段首部的最小值。',hint:'输入 3–12 个整数，按输入顺序分为三组。',input:[7,1,5,4,2,8,6,3,9],min:-9,max:99,minLen:3,maxLen:12,complexity:'本演示 O(n log n)',code:['将原数组按顺序分为三段','段内排序，i、j、k 指向各段开头','比较未取完的各段队首，选最小值','将选中的值写入 B[t]','只移动选中段的指针，t 加一','返回 B'],visual:multiwayTrace},
 {slug:'oi/shuffle',title:'随机置换',summary:'Fisher–Yates 洗牌：每一轮等概率选择一个尚未确定的位置。',hint:'输入 2–10 个整数；每次应用输入重新生成随机步骤，回放期间随机选择保持不变。',input:[1,2,3,4,5],min:-9,max:99,minLen:2,maxLen:10,complexity:'O(n)',code:['从末尾开始向前遍历','从尚未确定的位置中等概率选择 j','交换当前位置和 j','输出随机排列'],visual:shuffleTrace}
,
 {slug:'oi/backtracking',title:'回溯 · 子集和',summary:'递归尝试选择或跳过每个数字，找到一个和为目标的子集。',hint:'第一个数为目标，后面的数为候选数字（最多 7 个）。',input:[7,2,3,4,5],min:0,max:20,minLen:2,maxLen:8,complexity:'O(2ⁿ)',code:['若所有数字已处理，判断和是否等于目标','选择当前数字并递归','撤销选择，尝试跳过','返回搜索结果'],visual:subsetTrace}
,
 {slug:'oi/hiring',title:'随机化雇佣问题',summary:'随机排列候选人并依次面试，遇到更优秀者就更新最优人选。',hint:'输入 2–10 个整数表示候选人的能力值；数值越大越优秀。',input:[4,7,2,9,5],min:0,max:99,minLen:2,maxLen:10,complexity:'O(n)',code:['随机置换候选人','逐个面试','若当前人选优于已见最优者则雇佣','输出雇佣次数'],visual:hiringTrace}

];
export const courseAlgorithms = specs.map(create);
