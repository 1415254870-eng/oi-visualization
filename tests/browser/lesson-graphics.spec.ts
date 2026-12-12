import { expect, test, type Page } from '@playwright/test';

const controls = (p: Page) => p.locator('.col-center > .controls-panel');

test('切换原图和剩余容量不会改变步骤，最小割与总流量相符', async ({ page }) => {
  await page.goto('/#/algo/graph/max-flow');
  const bar = controls(page);
  await bar.getByTitle('下一步 (→)').click();
  await bar.getByTitle('下一步 (→)').click();
  const diagram = page.locator('.lesson-network');
  const residual = await diagram.innerHTML();
  await expect(diagram.locator('[data-edge="a>s"]')).toHaveCount(1);
  await page.getByRole('button', { name: '流量 / 容量', exact: true }).click();
  await expect(diagram.locator('[data-edge]')).toHaveCount(5);
  await expect(diagram).toContainText('2/4');
  await expect(bar.locator('.step-no')).toHaveText('步骤 3 / 8');
  await bar.getByTitle('上一步 (←)').click();
  await expect(diagram).toContainText('0/4');
  await bar.getByTitle('下一步 (→)').click();
  await page.getByRole('button', { name: '剩余容量', exact: true }).click();
  expect(await diagram.innerHTML()).toBe(residual);
  await bar.getByTitle('跳到结尾 (End)').click();
  await expect(diagram.locator('[data-edge][data-state=candidate]')).toHaveCount(3);
  await expect(page.locator('.teaching-step')).toContainText('3 + 2 + 1 = 6');
});

test('Floyd 展开真实路径，区分两个子路径和重复经过的边', async ({ page }) => {
  await page.goto('/#/algo/graph/floyd?input=5&step=7');
  await controls(page).getByRole('button', { name: /跳到下一次更新/ }).click();
  await expect(page.locator('.teaching-step')).toContainText('D → A → B → C');
  await expect(page.locator('[data-edge][data-state=active]')).toHaveCount(2);
  await expect(page.locator('[data-edge="vB>vC"]')).toHaveAttribute('data-state', 'candidate');
  await expect(page.locator('[data-role=target]')).toHaveText('12');
  await page.goto('/#/algo/graph/floyd?input=5&step=19');
  await expect(page.locator('[data-edge="vA>vB"] .shared-segment')).toHaveCount(1);
  await expect(page.locator('.teaching-step')).toContainText('走了两次');
});

test('跳到新的访问事件、跳过已访问的邻居和回溯均同步恢复', async ({ page }) => {
  await page.goto('/#/algo/graph/bfs');
  const bar = controls(page);
  const jump = bar.getByRole('button', { name: /跳到下一个访问的顶点/ });
  await jump.click();
  await jump.click();
  await expect(page.locator('.visit-sequence b')).toHaveText(['A', 'B']);
  await expect(page.locator('.visit-slots b')).toHaveText(['C']);
  await bar.getByTitle('下一步 (→)').click();
  await expect(page.locator('[data-edge="vA>vB"]')).toHaveAttribute('data-state', 'candidate');
  await page.goto('/#/algo/graph/dfs?input=6&step=14');
  await expect(page.locator('.teaching-title')).toHaveText('从 D 退回 B');
  await expect(page.locator('.visit-slots b')).toHaveText(['A', 'B']);
  await bar.getByTitle('上一步 (←)').click();
  await expect(page.locator('.visit-slots b')).toHaveText(['A', 'B', 'D']);
});

test('几何转角、交点、FFT 重排及频谱能在画布内查看', async ({ page }) => {
  for (const [slug, selector] of [
    ['geometry/hull?input=0,0,2,0,2,2,0,2,1,1&step=6', '.geometry-turn'],
    ['geometry/intersection?input=0,0,4,4,0,4,4,0&step=3', '.geometry-intersection'],
    ['fft/fft?input=4,3,-2,1,5&step=0', '.fft-reorder'],
  ]) {
    await page.goto('/#/algo/' + slug);
    await expect(page.locator(selector)).toBeVisible();
    expect(await page.locator('.stage-canvas').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  }
  await controls(page).getByTitle('跳到结尾 (End)').click();
  await expect(page.locator('.fft-bars b')).toHaveCount(8);
  await expect(page.locator('.fft-bars b').first()).toHaveText('11');
  await controls(page).getByTitle('上一步 (←)').click();
  await expect(page.locator('.fft-flow')).toBeVisible();
  await expect(page.locator('.aux-cell[data-state=active]')).toHaveCount(2);
});

test('二分匹配先找替代伙伴再更新两条边，播放暂停和跳转可用', async ({ page }) => {
  await page.goto('/#/algo/graph/bipartite');
  const bar = controls(page);
  const slider = bar.getByRole('slider');
  await bar.getByLabel('播放速度').selectOption('4');
  await bar.getByTitle('播放 / 暂停 (空格)').click();
  await expect(slider).not.toHaveValue('0');
  await bar.getByTitle('播放 / 暂停 (空格)').click();
  await expect(bar.getByTitle('播放 / 暂停 (空格)')).toHaveText('播放');
  await slider.press('End');
  await slider.press('ArrowLeft');
  await slider.press('ArrowLeft');
  await expect(page.locator('.teaching-step')).toContainText('L2 → R1 → L1 → R2');
  await expect(page.locator('[data-edge][data-state=tree]')).toHaveCount(1);
  await bar.getByTitle('下一步 (→)').click();
  await expect(page.locator('[data-edge][data-state=tree]')).toHaveCount(2);
});
