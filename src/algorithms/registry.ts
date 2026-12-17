import { courseAlgorithms } from './dp/course';
import { rodCut } from './dp/rod-cut';
import type { AlgorithmMeta } from '../engine/types';
import { sequenceInsert } from './array/sequence-insert';
import { sequenceDelete } from './array/sequence-delete';
import { symmetricMatrix } from './array/symmetric-matrix';
import { sparseTriple } from './array/sparse-triple';
import { triDiagonal } from './array/tri-diagonal';
import { linkHeadInsert, linkHeadInsertWithSentinel, linkTailInsert, linkTailInsertWithSentinel } from './list/link-head-node';
import { linkSearch } from './list/link-search';
import { doublyInsert } from './list/doubly-insert';
import { circularJoseph } from './list/circular-joseph';
import { listReverse } from './list/reverse';
import { seqStack } from './stack/seq-stack';
import { linkedStack } from './stack/linked-stack';
import { circularQueue } from './queue/circular-queue';
import { linkedQueue } from './queue/linked-queue';
import { bracketMatch } from './stack/bracket-match';
import { postfixEval } from './stack/postfix-eval';
import { factorial } from './recursion/factorial';
import { bfMatch } from './string/bf-match';
import { kmpMatch } from './string/kmp';
import { preorderTree } from './tree/preorder';
import { inorderTree } from './tree/inorder';
import { postorderTree } from './tree/postorder';
import { levelorderTree } from './tree/levelorder';
import { bstInsert } from './tree/bst-insert';
import { huffmanTree } from './tree/huffman';
import { avlInsert } from './tree/avl-insert';
import { bstSearch } from './tree/bst-search';
import { dfsGraph } from './graph/dfs';
import { adjList } from './graph/adj-list';
import { bfsGraph } from './graph/bfs';
import { primMst } from './graph/prim';
import { kruskalMst } from './graph/kruskal';
import { dijkstraShortest } from './graph/dijkstra';
import { topoSort } from './graph/topo-sort';
import { floydShortest } from './graph/floyd';
import { bellmanFord } from './graph/bellman-ford';
import { criticalPath } from './graph/critical-path';
import { sequentialSearch } from './search/sequential-search';
import { binarySearch } from './search/binary-search';
import { hashLinear } from './search/hash-linear';
import { hashChain } from './search/hash-chain';
import { insertSort } from './sort/insert-sort';
import { bubbleSort } from './sort/bubble-sort';
import { quickSort } from './sort/quick-sort';
import { selectSort } from './sort/select-sort';
import { heapSort } from './sort/heap-sort';
import { mergeSort } from './sort/merge-sort';
import { shellSort } from './sort/shell-sort';
import { radixSort } from './sort/radix-sort';
import { binaryInsertSort } from './sort/binary-insert';

export { validateAlgorithm, validateAll } from '../engine/validate';

/** 算法地图、侧栏与面包屑共用的正式章节。 */
export interface Category {
  id: string;
  title: string;
  slugs: string[];
}

export const categories: Category[] = [
  { id: 'oi-sort', title: '一、排序与顺序统计', slugs: [
    bubbleSort.slug, selectSort.slug, insertSort.slug, binaryInsertSort.slug, shellSort.slug,
    mergeSort.slug, 'oi/multiway-merge', quickSort.slug, heapSort.slug, radixSort.slug,
    'oi/selection-statistic', 'oi/priority-queue',
  ] },
  { id: 'oi-design', title: '二、算法设计思想', slugs: ['recursion/factorial','oi/shuffle','oi/hiring','oi/backtracking'] },
  { id: 'oi-dp', title: '三、动态规划', slugs: ['dp/rod-cut','dp/lcs-numbers','dp/matrix-chain','dp/assembly-line','dp/optimal-bst'] },
  { id: 'oi-greedy', title: '四、贪心算法', slugs: ['greedy/activity','tree/huffman'] },
  { id: 'oi-graph', title: '五、图算法', slugs: [
    adjList.slug, dfsGraph.slug, bfsGraph.slug, topoSort.slug, criticalPath.slug,
    primMst.slug, kruskalMst.slug, dijkstraShortest.slug, bellmanFord.slug, floydShortest.slug,
    'graph/max-flow', 'graph/bipartite',
  ] },
  { id: 'oi-geometry', title: '六、计算几何', slugs: ['geometry/cross','geometry/intersection','geometry/hull'] },
  { id: 'oi-fft', title: '七、多项式与 FFT', slugs: ['fft/polynomial','fft/dft','fft/fft'] },
  { id: 'oi-string', title: '八、字符串匹配', slugs: ['string/kmp','string/bf-match','oi/automaton'] },
  { id: 'oi-linear', title: '九、线性表与链表', slugs: [
    sequenceInsert.slug, sequenceDelete.slug, linkHeadInsert.slug, linkHeadInsertWithSentinel.slug,
    linkTailInsert.slug, linkTailInsertWithSentinel.slug, linkSearch.slug, listReverse.slug,
    doublyInsert.slug, circularJoseph.slug,
  ] },
  { id: 'oi-stack-queue', title: '十、栈与队列', slugs: [
    seqStack.slug, linkedStack.slug, bracketMatch.slug, postfixEval.slug, circularQueue.slug, linkedQueue.slug,
  ] },
  { id: 'oi-matrix', title: '十一、矩阵的压缩存储', slugs: [
    symmetricMatrix.slug, triDiagonal.slug, sparseTriple.slug,
  ] },
  { id: 'oi-tree', title: '十二、树与二叉树', slugs: [
    preorderTree.slug, inorderTree.slug, postorderTree.slug, levelorderTree.slug,
    bstInsert.slug, bstSearch.slug, avlInsert.slug,
  ] },
  { id: 'oi-search', title: '十三、查找与哈希', slugs: [
    sequentialSearch.slug, binarySearch.slug, hashLinear.slug, hashChain.slug,
  ] },
];

export const algorithms: AlgorithmMeta[] = [
  ...courseAlgorithms,
  rodCut,
  sequenceInsert,
  sequenceDelete,
  symmetricMatrix,
  sparseTriple,
  triDiagonal,
  linkHeadInsert,
  linkHeadInsertWithSentinel,
  linkTailInsert,
  linkTailInsertWithSentinel,
  linkSearch,
  doublyInsert,
  circularJoseph,
  listReverse,
  seqStack,
  linkedStack,
  circularQueue,
  linkedQueue,
  bracketMatch,
  postfixEval,
  factorial,
  bfMatch,
  kmpMatch,
  preorderTree,
  inorderTree,
  postorderTree,
  levelorderTree,
  bstInsert,
  huffmanTree,
  avlInsert,
  bstSearch,
  dfsGraph,
  adjList,
  bfsGraph,
  primMst,
  kruskalMst,
  dijkstraShortest,
  topoSort,
  floydShortest,
  bellmanFord,
  criticalPath,
  sequentialSearch,
  binarySearch,
  hashLinear,
  hashChain,
  insertSort,
  bubbleSort,
  quickSort,
  selectSort,
  heapSort,
  mergeSort,
  shellSort,
  radixSort,
  binaryInsertSort,
];

export function getAlgorithm(slug: string): AlgorithmMeta | undefined {
  return algorithms.find((a) => a.slug === slug);
}
