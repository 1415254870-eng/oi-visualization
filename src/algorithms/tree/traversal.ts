type Action = 'visit' | 'left' | 'right';
const actions: Record<string, Action[]> = {
  preorder: ['visit', 'left', 'right'],
  inorder: ['left', 'visit', 'right'],
  postorder: ['left', 'right', 'visit'],
};

// 显式保存每层下一步操作，供动画显示递归调用栈。
export function walk(order: 'preorder' | 'inorder' | 'postorder', left: number[], right: number[],
  emit: (action: Action | 'enter' | 'ret', index: number, stack: number[]) => void) {
  if (!left.length) return;
  const stack = [0], cursor = [0];
  while (stack.length) {
    const top = stack.length - 1, i = stack[top];
    if (!cursor[top]) emit('enter', i, stack);
    if (cursor[top] === 3) {
      stack.pop();
      cursor.pop();
      emit('ret', i, stack);
      continue;
    }
    const action = actions[order][cursor[top]++];
    emit(action, i, stack);
    if (action === 'visit') continue;
    const child = action === 'left' ? left[i] : right[i];
    if (child >= 0) {
      stack.push(child);
      cursor.push(0);
    }
  }
}
