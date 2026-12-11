import { expect, test } from '@playwright/test';

for (const slug of ['dp/rod-cut','dp/lcs-numbers','dp/matrix-chain','dp/assembly-line','dp/optimal-bst','greedy/activity','oi/selection-statistic','oi/priority-queue','oi/multiway-merge','oi/shuffle','oi/hiring','oi/backtracking','geometry/cross','geometry/intersection','geometry/hull','graph/max-flow','graph/bipartite','fft/polynomial','fft/dft','fft/fft','oi/automaton']) {
  test(`${slug} 可前进、回退并恢复画面`, async ({ page }) => {
    await page.goto(`/#/algo/${slug}`);
    const controls = page.locator('.col-center > .controls-panel');
    const caption = controls.locator('.caption-text');
    const first = await caption.textContent();
    const stage = page.locator('.stage-canvas');
    const original = await stage.innerHTML();
    await controls.getByTitle('下一步 (→)').click();
    await expect(controls.locator('.step-no')).toContainText('步骤 2 /');
    await controls.getByTitle('上一步 (←)').click();
    await expect(caption).toHaveText(first!);
    expect(await stage.innerHTML()).toBe(original);
    await expect(page.locator('.stage svg').first()).toBeVisible();
  });
}


test('最大流先标出瓶颈，再显示正反向余量如何变化', async ({ page }) => {
  await page.goto('/#/algo/graph/max-flow');
  const workbench = page.locator('.col-center');
  const guide = workbench.locator('.teaching-step');
  const next = page.locator('.col-center > .controls-panel').getByTitle('下一步 (→)');
  const prev = page.locator('.col-center > .controls-panel').getByTitle('上一步 (←)');
  await next.click();
  await expect(guide).toContainText('s → a → t');
  await expect(guide).toContainText('本轮最多可送');
  await next.click();
  await expect(guide).toContainText('s→a / a→s');
  await expect(guide).toContainText('4 → 2 / 0 → 2');
  await prev.click();
  await expect(guide).toContainText('本轮最多可送');
});

test('FFT 将同一蝶形的旧值和新值放在一张图中', async ({ page }) => {
  await page.goto('/#/algo/fft/fft');
  const workbench = page.locator('.col-center');
  await page.locator('.col-center > .controls-panel').getByTitle('下一步 (→)').click();
  const stage = workbench.locator('.stage-canvas');
  await expect(stage).toContainText('更新前');
  await expect(stage).toContainText('更新后');
  await expect(workbench.locator('.teaching-step')).toContainText('上方 A + W × B');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});
