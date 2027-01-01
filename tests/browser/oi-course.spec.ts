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
    if (slug === 'oi/multiway-merge') {
      const rows = stage.locator('.merge-row');
      await expect(rows).toHaveCount(3);
      for (const row of await rows.all()) {
        await expect(row).toBeVisible();
        await expect(row.locator('.merge-cell')).toHaveCount(9);
      }
      await expect(stage.locator('.buffer.filled')).toHaveCount(0);
      await controls.getByRole('button', { name: /跳到下一次写入/ }).click();
      await expect(stage.locator('.merge-cell.head')).toHaveCount(3);
      await expect(stage.locator('.buffer.filled')).toHaveCount(1);
      await expect(stage.locator('.buffer.selected')).toHaveText(/^1/);
      await expect(stage.locator('.merge-gap svg')).toBeVisible();
    } else {
      await expect(stage.locator('svg, table').first()).toBeVisible();
    }
  });
}


test('最大流先标出瓶颈，再显示正反向余量如何变化', async ({ page }) => {
  await page.goto('/#/algo/graph/max-flow');
  const workbench = page.locator('.col-center');
  const guide = workbench.locator('.teaching-step');
  const next = page.locator('.col-center > .controls-panel').getByTitle('下一步 (→)');
  const prev = page.locator('.col-center > .controls-panel').getByTitle('上一步 (←)');
  await workbench.getByRole('button', { name: /跳到下一条增广路/ }).click();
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

test('不完整的坐标和越界的 k 不能替换当前回放', async ({ page }) => {
  for (const [slug, input, message] of [
    ['geometry/hull', '0,0,1,1,2,2,3', '纵坐标'],
    ['greedy/activity', '1,2,3', '结束时间'],
    ['dp/assembly-line', '1,2,3', '站数'],
    ['oi/selection-statistic', '3,7,5', 'k 须在'],
  ]) {
    await page.goto('/#/algo/' + slug);
    const field = page.locator('#dsv-input');
    await expect(field).toBeVisible();
    const original = await page.locator('.stage-canvas').innerHTML();
    await field.fill(input);
    await field.press('Enter');
    await expect(page.getByRole('alert')).toContainText(message);
    expect(await page.locator('.stage-canvas').innerHTML()).toBe(original);
    await page.locator('.input-panel').getByRole('button', {name:'随机',exact:true}).click();
    await expect(page.getByRole('alert')).toHaveCount(0);
    const values = (await field.inputValue()).split(',').map(Number);
    expect(slug.startsWith('oi/') ? values[0] < values.length : values.length % 2 === 0).toBe(true);
  }
});

test('矩阵链的大数保持完整，跳步时当前格始终可见', async ({page}) => {
  await page.setViewportSize({width:320,height:740});
  await page.goto('/#/algo/dp/matrix-chain?input=99,99,99,99,99,99,99&step=35');
  const cell = page.locator('.dp-sheet td[data-state=result]');
  await expect(cell).toHaveText('4851495');
  await expect(page.locator('.dp-sheet td[data-state=source]')).toHaveCount(2);
  expect(await cell.evaluate(el => {
    const r = document.createRange();
    r.selectNodeContents(el);
    const rect = r.getBoundingClientRect(), parent = el.closest('.dp-scroll')!.getBoundingClientRect();
    return r.getClientRects().length === 1 && rect.right <= parent.right && rect.left >= parent.left &&
      document.documentElement.scrollWidth <= innerWidth;
  })).toBe(true);
  await page.locator('.col-center > .controls-panel').getByTitle('跳到结尾 (End)').click();
  await expect(page.locator('.dp-sheet td[data-state=source]')).toHaveCount(0);
  await page.locator('.col-center > .controls-panel').getByTitle('上一步 (←)').click();
  await expect(cell).toHaveText('4851495');
  await expect(page.locator('.dp-sheet td[data-state=source]')).toHaveCount(2);
});
