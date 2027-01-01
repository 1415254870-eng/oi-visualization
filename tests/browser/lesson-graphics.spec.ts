import { expect, test, type Page } from '@playwright/test';

const controls = (p: Page) => p.locator('.col-center > .controls-panel');

test('切换原图和剩余容量不会改变步骤，最小割与总流量相符', async ({ page }) => {
  await page.goto('/#/algo/graph/max-flow');
  const bar = controls(page);
  await bar.getByTitle('下一步 (→)').click();
  await expect(page.locator('.visit-slots b')).toHaveText(['s']);
  await bar.getByRole('button', { name: /跳到下一条增广路/ }).click();
  await bar.getByTitle('下一步 (→)').click();
  const position = await bar.locator('.step-no').innerText();
  const diagram = page.locator('.lesson-network');
  const residual = await diagram.innerHTML();
  await expect(diagram.locator('[data-edge="a>s"]')).toHaveCount(1);
  await page.getByRole('button', { name: '流量 / 容量', exact: true }).click();
  await expect(diagram.locator('[data-edge]')).toHaveCount(5);
  await expect(diagram).toContainText('2/4');
  await expect(bar.locator('.step-no')).toHaveText(position);
  await bar.getByTitle('上一步 (←)').click();
  await expect(diagram).toContainText('0/4');
  await bar.getByTitle('下一步 (→)').click();
  await page.getByRole('button', { name: '剩余容量', exact: true }).click();
  expect(await diagram.innerHTML()).toBe(residual);
  await bar.getByRole('button', { name: 'DFS 求割' }).click();
  await expect(page.locator('.visit-slots b')).toHaveText(['s']);
  await bar.getByTitle('下一步 (→)').click();
  await bar.getByTitle('下一步 (→)').click();
  await expect(page.locator('.visit-slots b')).toHaveText(['s', 'a']);
  await bar.getByTitle('跳到结尾 (End)').click();
  await expect(diagram.locator('[data-edge][data-state=candidate]')).toHaveCount(3);
  await expect(page.locator('.teaching-step')).toContainText('3 + 2 + 1 = 6');
});

test('蝶形网络支持按输出位置回看，位逆序按原位置切换', async ({page}) => {
  await page.goto('/#/algo/fft/fft?input=6,7,8,-4,-5,4,3,1&step=0');
  await page.locator('.fft-positions').first().locator('button').nth(3).click();
  await expect(page.locator('.fft-reorder')).toContainText('011 → 110');
  await page.getByRole('button', {name:'L3 [6]', exact:true}).click();
  await expect(controls(page).getByRole('slider')).toHaveValue('11');
  await expect(page.locator('.fft-outputs b')).toHaveText(['-10−14i', '-10+14i']);
  await expect(page.locator('[data-pair="11"]')).toHaveAttribute('data-progress', 'current');
  await controls(page).getByTitle('上一步 (←)').click();
  await expect(page.locator('[data-pair="10"]')).toHaveAttribute('data-progress', 'current');
});

test('频率跳转与复数累加同步，FFT 与 DFT 的同一频率读数一致', async ({page}) => {
  let readout = '';
  for (const slug of ['dft', 'fft']) {
    await page.goto('/#/algo/fft/' + slug + '?input=1,2,3,4&step=0');
    if (slug === 'dft') {
      await page.locator('.dft-bin').nth(1).click();
      await expect(controls(page).getByRole('slider')).toHaveValue('4');
      await controls(page).getByTitle('下一步 (→)').click();
      await expect(page.locator('.dft-work')).toContainText('-90°');
      await expect(page.locator('.dft-math .result b')).toHaveText('1 − 2i');
    }
    await controls(page).getByTitle('跳到结尾 (End)').click();
    await page.locator('.fft-bars button').nth(1).click();
    const panel = page.locator('.frequency-readout');
    await expect(panel).toContainText('135°');
    await expect(panel).toContainText('-2 + 2i');
    if (slug === 'dft') readout = await panel.innerText();
    else expect(await panel.innerText()).toBe(readout);
  }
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

test('凸包极角同向时按距离排序，扫描后可回看射线', async ({page}) => {
  await page.goto('/#/algo/geometry/hull?input=0,0,4,0,4,4,0,4,2,0,2,2&step=1');
  const table = page.locator('.polar-order');
  await expect(table.locator('button')).toHaveText(['E','B','F','C','D']);
  await expect(table.locator('tr').nth(1).locator('td')).toHaveText(['0°','0°','45°','45°','90°']);
  await expect(table.locator('tr').nth(2).locator('td')).toHaveText(['4','16','8','32','16']);
  await controls(page).getByTitle('跳到结尾 (End)').click();
  await expect(page.locator('.teaching-step')).toContainText('A → B → C → D');
  await table.getByRole('button', { name: 'F', exact: true }).click();
  await expect(page.locator('.polar-sweep .geometry-turn')).toBeVisible();
  await expect(table.locator('th[data-current=true]')).toHaveText('F');
  await controls(page).getByTitle('上一步 (←)').click();
  await expect(table.locator('th[data-current=true]')).toHaveText('B');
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

test('八点 DFT 的复数在首帧、累加、终帧与回退时都完整留在各自格内', async ({ page }) => {
  await page.goto('/#/algo/fft/dft?input=6,7,8,-4,-5,4,3,1&step=0');
  const slider = controls(page).getByRole('slider');
  const canvas = page.locator('.stage-canvas');
  const bins = canvas.locator('.dft-bin');
  const checkValues = async () => {
    await expect(bins).toHaveCount(8);
    expect(await canvas.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    const cells = await bins.evaluateAll(items => items.map(bin => {
      const value = bin.querySelector('.dft-value')!;
      const range = document.createRange();
      range.selectNodeContents(value);
      const rects = [...range.getClientRects()].filter(r => r.width && r.height);
      const bounds = bin.getBoundingClientRect();
      const fits = rects.length > 0 && rects.every(r =>
        r.left >= bounds.left - 1 && r.right <= bounds.right + 1 &&
        r.top >= bounds.top - 1 && r.bottom <= bounds.bottom + 1);
      const clipped = [value, ...value.querySelectorAll('*')].some(el =>
        (getComputedStyle(el).overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1) ||
        (getComputedStyle(el).overflowY !== 'visible' && el.scrollHeight > el.clientHeight + 1));
      return { text: value.textContent!.replace(/\s/g, '').replaceAll('−', '-'), fits, clipped };
    }));
    for (const cell of cells) {
      expect(cell.text).toMatch(/^-?\d+(?:\.\d+)?[+-]\d+(?:\.\d+)?i$/);
      expect(cell, cell.text).toMatchObject({ fits: true, clipped: false });
    }
    return cells.map(c => c.text);
  };

  await expect(slider).toHaveValue('0');
  const first = await checkValues();
  await controls(page).getByRole('button', { name: '频率 2', exact: true }).click();
  await expect(slider).toHaveValue('16');
  await slider.press('ArrowRight');
  await slider.press('ArrowRight');
  await expect(canvas.locator('.dft-reading b')).toHaveText('8');
  const middle = await checkValues();
  expect(middle).not.toEqual(first);
  await slider.press('ArrowRight');
  await controls(page).getByTitle(/上一步/).click();
  expect(await checkValues()).toEqual(middle);
  await slider.press('End');
  const final = await checkValues();
  expect(final[0]).toMatch(/^20(?:\.0+)?[+-]0(?:\.0+)?i$/);
  expect(final).not.toEqual(middle);
  await controls(page).getByTitle(/上一步/).click();
  await expect(slider).toHaveValue(String(Number(await slider.getAttribute('max')) - 1));
  await checkValues();
});
