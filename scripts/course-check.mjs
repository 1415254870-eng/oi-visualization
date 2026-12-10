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
 assert.match(last('dp/rod-cut',[1,5,8,9,10]).caption,/13/);
 assert.match(last('dp/lcs-numbers',[1,2,3,2,1,3]).caption,/2/);
 assert.match(last('dp/matrix-chain',[10,30,5,60]).caption,/4500/);
 assert.match(last('dp/assembly-line',[4,5,3,2,6,3]).caption,/11/);
 assert.match(last('dp/optimal-bst',[3,1,4,2]).caption,/17/);
 assert.match(last('graph/max-flow',[4,3,2,5]).caption,/6/);
 assert.match(last('graph/bipartite',[1,1,1,0]).caption,/2/);
 assert.match(last('geometry/intersection',[0,0,4,4,0,4,4,0]).caption,/相交/);
 assert.match(last('geometry/intersection',[0,0,1,0,2,0,3,0]).caption,/不相交/);
 for(const a of [[1,2,3,4],[0,0,0,0],[1,2,3],[3,-2]]){
   const dft=last('fft/dft',a).scene.nodes.map(n=>n.value);
   const padded=[...a]; while(padded.length&(padded.length-1))padded.push(0);
   const dftPadded=last('fft/dft',padded).scene.nodes.map(n=>n.value);
   const fft=last('fft/fft',a).scene.aux.nodes.map(n=>n.value);
   assert.deepEqual(fft,dftPadded,`FFT mismatch for ${a}; DFT ${dft}`);
 }
 assert.match(last('fft/polynomial',[2,1,2,3]).caption,/17/);
 assert.match(last('oi/backtracking',[7,2,3,4]).caption,/找到/);
 assert.match(last('oi/backtracking',[20,2,3,4]).caption,/不存在/);
 assert.match(last('geometry/hull',[0,0,2,0,2,2,0,2,1,1]).caption,/凸包顶点/);
 assert.equal(last('oi/priority-queue',[4,1,7,3]).vars.已取出,'7, 4, 3, 1');
 assert.equal(last('oi/multiway-merge',[7,1,5,4,2,8]).vars.输出,'1, 2, 4, 5, 7, 8');
 for(const a of [[1,2,3],[2,2,2],[5,4,3,2,1]]) {
   const steps=getAlgorithm('oi/shuffle').generate(a);
   assert.deepEqual(steps.at(-1).scene.nodes.map(n=>Number(n.value)).sort((x,y)=>x-y),[...a].sort((x,y)=>x-y));
 }
 console.log('新增课程演示的数值及边界用例通过。');
} finally {await rm(dir,{recursive:true,force:true})}


