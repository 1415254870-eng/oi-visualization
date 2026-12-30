// 在同一版本的引擎上逐帧核对课程重构前后的输出。
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { relative } from 'node:path';
import assert from 'node:assert/strict';

const base = '8f891ca568bd5fdc4355adf1fa8a9f1eaa71c5ac';
const originals = {
  name: 'original-lessons',
  setup(builder) {
    builder.onLoad({ filter: /[\\/]algorithms[\\/].*\.ts$/ }, ({ path }) => {
      const file = relative(process.cwd(), path).replaceAll('\\', '/');
      return { contents: execFileSync('git', ['show', base + ':' + file], { encoding: 'utf8' }), loader: 'ts' };
    });
  },
};
async function load(plugins) {
  const result = await build({
    stdin: { contents: "export { algorithms } from './src/algorithms/registry'; export { randomInput, validateInput } from './src/engine/input'", resolveDir: process.cwd() },
    bundle: true, format: 'esm', platform: 'node', write: false, plugins,
  });
  return import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'));
}
const before = await load([originals]);
const after = await load([]);
assert.deepEqual(after.algorithms.map(a => a.slug), before.algorithms.map(a => a.slug));
let seed = 12345, cases = 0, frames = 0;
Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
for (const [i, a] of after.algorithms.entries()) {
  const inputs = [a.defaultInput];
  if (a.input) for (let j = 0; j < 8; j++) {
    const sample = after.randomInput(a.input);
    if (!after.validateInput(a.input, sample)) inputs.push(sample);
  }
  for (const input of inputs) {
    const startSeed = seed;
    const expected = before.algorithms[i].generate([...input]);
    seed = startSeed;
    const actual = a.generate([...input]);
    assert.deepEqual(actual, expected, a.slug + ' ' + JSON.stringify(input));
    cases++;
    frames += actual.length;
  }
}
console.log({ lessons: after.algorithms.length, cases, frames });
