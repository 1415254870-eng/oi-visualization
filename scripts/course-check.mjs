import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'oi-check-'));
try {
 const bundle=await build({entryPoints:['src/algorithms/registry.ts'],bundle:true,format:'esm',platform:'node',write:false});
 const path=join(dir,'registry.mjs'); await writeFile(path,bundle.outputFiles[0].text);
 const {getAlgorithm}=await import(pathToFileURL(path).href);
 const last=(slug,a)=>getAlgorithm(slug).generate(a).at(-1);
 for(const slug of ['graph/prim','graph/kruskal']) {
   for(const step of getAlgorithm(slug).generate([6])) {
     const order=step.scene.edgeOrder;
     assert.ok(order.every((edge,i)=>i===0 || edge.weight>=order[i-1].weight));
     if(step.anchor==='pick') assert.equal(order[0].weight,step.vars.本轮权值);
   }
 }
 const schedule=last('graph/critical-path',[6]).scene.timing;
 assert.deepEqual(schedule.events.map(v=>v.early),[0,3,2,6,8,9]);
 assert.deepEqual(schedule.events.map(v=>v.late),[0,4,2,6,8,9]);
 assert.equal(schedule.activities.filter(a=>a.early===a.late).length,5);
 assert.match(last('dp/rod-cut',[1,5,8,9,10]).caption,/13/);
 assert.deepEqual(last('dp/rod-cut',[1,5,8,9,10]).scene.rod.cuts,[2,3]);
 assert.deepEqual(last('dp/rod-cut',[0,0,0]).scene.rod.cuts,[1,1,1]);
 assert.deepEqual(last('graph/adj-list',[6]).scene.adjacency.map(row=>row.neighbors),
   [['v1','v2'],['v0','v3'],['v0','v3','v4'],['v1','v2','v5'],['v2'],['v3']]);
 assert.deepEqual(last('oi/automaton',[1,1,1,1,1,1]).scene.machine.hits,[0,1,2]);
 assert.deepEqual(last('oi/automaton',[1,2,2,1]).scene.machine.hits,[]);
 const activities=getAlgorithm('greedy/activity').generate([7,4,1,4,3,5,7,7]);
 assert.deepEqual(activities.at(-1).scene.activity.chosen,[2,1,4]);
 const frames=activities.map(s=>s.scene.activity);
 assert.deepEqual(frames[0].jobs.map(v=>v.id),[1,2,3,4]);
 const sortedAt=frames.findIndex(f=>f.phase==='sorted');
 assert.deepEqual(frames[sortedAt].jobs.map(v=>v.id),[2,3,1,4]);
 assert.ok(frames.slice(0,sortedAt).some(f=>f.phase==='compare'));
 assert.ok(frames.slice(0,sortedAt+1).every(f=>!f.chosen.length));
 assert.equal(frames[sortedAt+4].phase,'skip');
 assert.equal(frames[sortedAt+6].end,4);
 assert.deepEqual(frames.at(-1).selectedAt.map(i=>frames[i].chosen.at(-1)),[2,1,4]);
 const hSteps=getAlgorithm('tree/huffman').generate([4,2,2,7]);
 for(const {scene} of hSteps.filter(s=>s.scene.huffmanMerge?.parent)){
   const {parent,a,b}=scene.huffmanMerge;
   const children=scene.edges.filter(e=>e.from===parent);
   assert.deepEqual(children.map(e=>e.label),['0','1']);
   assert.deepEqual(children.map(e=>Number(scene.nodes.find(x=>x.id===e.to).value)),[a,b]);
 }
 assert.equal(hSteps.at(-2).scene.huffmanMerge.sums.reduce((a,b)=>a+b,0),hSteps.at(-1).scene.huffman.wpl);
 const treeSteps=getAlgorithm('dp/optimal-bst').generate([3,1,4,2]);
 const trial=treeSteps.at(-2).scene.dpTable.guide;
 assert.equal(trial.k,3);
 assert.equal(trial.choices[0][3],2);
 assert.equal(treeSteps[1].scene.dpTable.guide.choices[0][3],-1);
 assert.equal(last('dp/optimal-bst',[0,0,0]).scene.dpTable.guide.choices[0][2],0);
 assert.equal(last('dp/matrix-chain',[10,30,5,60]).scene.dpTable.guide.choices[0][2],1);
 assert.equal(last('dp/assembly-line',[0,9,9,0]).scene.dpTable.guide.prev[3],0);
 assert.match(last('dp/lcs-numbers',[1,2,3,2,1,3]).caption,/2/);
 assert.match(last('dp/matrix-chain',[10,30,5,60]).caption,/4500/);
 assert.match(last('dp/assembly-line',[4,5,3,2,6,3]).caption,/11/);
 assert.match(last('dp/optimal-bst',[3,1,4,2]).caption,/17/);
 for (const [slug, invalid] of [
   ['geometry/hull',[0,0,1,1,2,2,3]], ['dp/assembly-line',[1,2,3]],
   ['greedy/activity',[1,3,5]], ['oi/selection-statistic',[3,8,4]],
 ]) {
   const {input} = getAlgorithm(slug);
   assert.ok(input.check(invalid));
   for (let i=0;i<50;i++) {
     const a=input.random();
     assert.equal(input.check(a),null);
     assert.ok(a.length>=input.minLen && a.length<=input.maxLen && a.every(v=>v>=input.min && v<=input.max));
   }
 }
 const select=getAlgorithm('oi/selection-statistic');
 for(const a of [[7,2,5],[1],[9,9,2,1],[5,4,3,2,1]]) {
   const sorted=[...a].sort((x,y)=>x-y);
   sorted.forEach((v,i)=>assert.equal(last(select.slug,[i+1,...a]).scene.nodes[i].value,String(v)));
 }
 const swapped = select.generate([1,7,2,5])[2];
 assert.match(swapped.caption,/检查 2/);
 assert.equal(swapped.scene.nodes.find(node=>node.state==='active').value,'2');
 const hull=last('geometry/hull',[0,0,4,0,4,4,0,4,2,0,2,2]);
 assert.deepEqual(hull.vars,{顶点数:4,边上共线点:'E',内部点数:1,周长:'16.00'});
 assert.equal(hull.scene.teaching.facts[1].value,'F');
 assert.equal(last('geometry/hull',[0,0,3,4,6,8]).vars.周长,'20.00');
 assert.equal(last('geometry/hull',[1,1,1,1,1,1]).vars.周长,0);
 const graham = getAlgorithm('geometry/hull').generate([4,1,2,4,1,1,1,4,1,2,2,1]);
 const sweep = graham.filter(s => s.phase === '极角排序');
 assert.equal(sweep[0].scene.plane.polar.pivot, 'C');
 assert.deepEqual(sweep.map(s => s.vars.当前点), ['F','A','B','E','D']);
 assert.deepEqual(sweep.map(s => s.vars.距离平方), [1,9,10,1,9]);
 assert.deepEqual(graham.at(-1).vars, {顶点数:4, 边上共线点:'E、F', 内部点数:0, 周长:(7 + Math.sqrt(13)).toFixed(2)});
 const left = getAlgorithm('geometry/hull').generate([3,0,0,3,-1,2,3,0]);
 assert.deepEqual(left[1].scene.plane.polar.rows.map(row => row.degrees), [135,153.43]);
 assert.equal(last('dp/matrix-chain',Array(7).fill(99)).scene.nodes[5].value,String(5*99**3));
 assert.equal(last('dp/lcs-numbers',[1,2,1]).scene.nodes.at(-1).value,'1');
 assert.equal(last('dp/optimal-bst',[0,0,0]).scene.nodes[2].value,'0');
 assert.match(last('dp/assembly-line',[0,9,9,0]).caption,/为 1。/);
 for (const slug of ['dp/lcs-numbers','dp/matrix-chain','dp/assembly-line','dp/optimal-bst']) {
   const algo=getAlgorithm(slug);
   for (const {scene:{nodes,dpTable:{rows,columns,sources}}} of algo.generate(algo.defaultInput)) {
     assert.equal(nodes.length,rows.length*columns.length);
     for (const i of sources) assert.match(nodes[i].value,/^\d+$/);
   }
 }
 const flow = getAlgorithm('graph/max-flow').generate([4,3,2,5]);
 const firstPath = flow.find(s => s.phase === '找路');
 const updated = flow[firstPath.id + 1];
 assert.deepEqual(firstPath.scene.edges.filter(e => ['active','candidate'].includes(e.state)).map(e => [e.from,e.to,e.label]), [['s','a','4'],['a','t','2']]);
 assert.ok(updated.scene.edges.some(e => e.from === 't' && e.to === 'a' && e.label === '2' && e.state === 'tree'));
 assert.equal(flow.at(-1).vars.总流量,6);
 assert.equal(last('graph/max-flow',[0,0,0,0]).vars.总流量,0);
 for (const n of [4, 5]) {
   for (const {scene} of getAlgorithm('graph/floyd').generate([n])) {
     const { i, j, k, legs, values } = scene.distanceMatrix;
     if (i === null) continue;
     for (const [leg, [from, to]] of [[i, k], [k, j]].entries()) {
       const route = legs[leg];
       assert.equal(route[0], scene.nodes[from].id);
       assert.equal(route.at(-1), scene.nodes[to].id);
       const weights = route.slice(1).map((v, index) => {
         const edge = scene.edges.find(e => e.from === route[index] && e.to === v);
         assert.ok(edge);
         return Number(edge.label);
       });
       assert.equal(weights.reduce((a, b) => a + b, 0), Number(values[from][to]));
     }
   }
 }
 for (const input of [[0,0,0,0],[20,20,20,20],[4,3,2,5],[10,1,0,15],[1,0,0,0]]) {
   const steps = getAlgorithm('graph/max-flow').generate(input);
   for (const {scene: {flow: {channels, total, reachable}}} of steps) {
     const balance = {s:0, a:0, b:0, t:0};
     for (const {used, capacity, from, to} of channels) {
       assert.ok(used >= 0 && used <= capacity);
       balance[from] -= used;
       balance[to] += used;
     }
     assert.deepEqual(balance, {s:total ? -total : 0, a:0, b:0, t:total});
     if (reachable) {
       const cut = channels.filter(c => reachable.includes(c.from) && !reachable.includes(c.to));
       assert.equal(cut.reduce((sum, c) => sum + c.capacity, 0), total);
     }
   }
 }
 for(let mask=0;mask<16;mask++) {
   const input=Array.from({length:4},(_,i)=>(mask>>i)&1);
   const matching=getAlgorithm('graph/bipartite').generate(input);
   const expected=(input[0]&&input[3])||(input[1]&&input[2]) ? 2 : mask ? 1 : 0;
   assert.equal(matching.at(-1).scene.edges.filter(e=>e.state==='tree').length,expected);
   for(const stage of matching) {
     const fixed=stage.scene.edges.filter(e=>e.state==='tree');
     assert.equal(new Set(fixed.map(e=>e.from)).size,fixed.length);
     assert.equal(new Set(fixed.map(e=>e.to)).size,fixed.length);
   }
 }
 assert.deepEqual(last('geometry/intersection',[0,0,4,4,0,4,4,0]).scene.plane.intersection,{x:2,y:2});
 assert.match(last('geometry/intersection',[0,0,1,0,1,0,3,0]).caption,/两条线段相交/);
 assert.match(last('geometry/intersection',[0,0,1,0,2,0,3,0]).caption,/不相交/);
 const example = getAlgorithm('fft/dft').generate([6,7,8,-4,-5,4,3,1]);
 assert.equal(example.length, 65);
 assert.equal(example[0].scene.nodes[0].value, '6.00 + 0.00i');
 assert.equal(example.at(-1).scene.nodes[0].value, '20.00 + 0.00i');
 assert.equal(example.at(-1).scene.nodes[4].value, '4.00 + 0.00i');
 for (const step of example.slice(0,-1)) {
   assert.equal(step.scene.dft.sample, step.id % 8);
   assert.equal(step.scene.nodes.findIndex(node => node.state === 'active'), Math.floor(step.id / 8));
 }
 for(const a of [[1,2,3,4],[0,0,0,0],[1,2,3],[3,-2],[6,7,8,-4,-5,4,3,1]]){
   const dft=last('fft/dft',a).scene.nodes.map(n=>n.value);
   const padded=[...a]; while(padded.length&(padded.length-1))padded.push(0);
   const dftPadded=last('fft/dft',padded).scene.nodes.map(n=>n.value);
   const trace=getAlgorithm('fft/fft').generate(a);
   const firstPair=trace[1].scene;
   assert.equal(firstPair.nodes.length,4);
   assert.equal(firstPair.edges.length,4);
   assert.equal(firstPair.aux.nodes.filter(n=>n.state==='active').length,2);
   const fft=trace.at(-1).scene.aux.nodes.map(n=>n.value);
   assert.deepEqual(fft,dftPadded,`FFT mismatch for ${a}; DFT ${dft}`);
 }
 assert.match(last('fft/polynomial',[2,1,2,3]).caption,/17/);
 for(const input of [[0,0],[4,7,2,9,5],[1,3,3,0,1,3,9,9,8,0]]) {
   const steps=getAlgorithm('oi/hiring').generate(input);
   const {order}=steps[0].scene.design;
   assert.deepEqual([...order].sort((a,b)=>a-b),input.map((_,i)=>i));
   const hires=[];
   order.forEach((id,i)=>{
     const before=steps[2*i+1].scene.design,after=steps[2*i+2].scene.design;
     assert.equal(before.previous,hires.at(-1)??-1);
     assert.deepEqual(before.hires,hires);
     if(!hires.length||input[id]>input[order[hires.at(-1)]])hires.push(i);
     assert.deepEqual(after.hires,hires);
   });
   assert.equal(steps.at(-1).vars.雇佣次数,hires.length);
 }
 assert.deepEqual(last('oi/backtracking',[4,2,2,3]).scene.design.taken,[0,1]);
 assert.match(last('oi/backtracking',[7,2,3,4]).caption,/找到/);
 assert.match(last('oi/backtracking',[20,2,3,4]).caption,/不存在/);
 assert.equal(last('geometry/hull',[0,0,2,0,2,2,0,2,1,1]).scene.teaching.facts[0].value,'A → B → C → D');
 assert.equal(last('oi/priority-queue',[4,1,7,3]).vars.已取出,'7, 4, 3, 1');
 assert.equal(last('oi/multiway-merge',[7,1,5,4,2,8]).vars.输出,'1, 2, 4, 5, 7, 8');
 for(const a of [[1,2,3],[2,2,2],[5,4,3,2,1]]) {
   const steps=getAlgorithm('oi/shuffle').generate(a);
   assert.deepEqual(steps.at(-1).scene.nodes.map(n=>Number(n.value)).sort((x,y)=>x-y),[...a].sort((x,y)=>x-y));
 }
 console.log('新增课程演示的数值及边界用例通过。');
} finally {await rm(dir,{recursive:true,force:true})}


