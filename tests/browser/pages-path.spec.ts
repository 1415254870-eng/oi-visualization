import { expect, test } from '@playwright/test';
import { algorithms, categories } from '../../src/algorithms/registry';

test('GitHub Pages 子路径可加载课程、回放终帧和按需资源', async ({page, baseURL}) => {
  test.setTimeout(120_000);
  const prefix = '/oi-visualization/';
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== baseURL || !url.pathname.startsWith(prefix)) {
      errors.push(url.href);
      return route.abort();
    }
    const path = url.pathname.slice(prefix.length) || 'index.html';
    if (!/^(index\.html|assets\/[\w.-]+)$/.test(path)) {
      errors.push(path);
      return route.abort();
    }
    return route.fulfill({path:'dist/' + path});
  });
  await page.goto(prefix);
  await expect(page.locator('.github-link')).toHaveAttribute('href', 'https://github.com/1415254870-eng/oi-visualization');
  await expect(page).toHaveTitle(/OI 算法可视化/);
  await expect(page.locator('button.algo-card')).toHaveCount(algorithms.length);
  const headings = categories.map(group => group.title);
  expect(headings).toHaveLength(13);
  expect(headings.every(title => /^[一二三四五六七八九十]+、/.test(title) && !title.includes('补充'))).toBe(true);
  await expect(page.locator('.map-section h2')).toHaveText(headings);
  const search = page.getByRole('searchbox', {name:'搜索算法'});
  await search.fill('Dijkstra');
  await expect(page.locator('.map-section h2').first()).toContainText('五、图算法');
  await page.locator('button.algo-card').filter({hasText:'Dijkstra'}).first().click();
  await expect(page.locator('.breadcrumb')).toContainText('五、图算法');
  await expect(page.locator('.cat-item')).toHaveCount(algorithms.length);
  await expect(page.locator('.cat-title')).toHaveText(headings);
  const controls = page.locator('.col-center > .controls-panel');
  const slider = controls.locator('input.progress');
  for (const {slug, title} of algorithms) {
    await page.goto(prefix + '#/algo/' + slug);
    await expect(page.locator('h1').first(),slug).toContainText(title);
    const chapter = categories.find(group => group.slugs.includes(slug))!;
    await expect(page.locator('.breadcrumb'),slug).toContainText(chapter.title);
    await expect(page.locator('.stage-canvas'),slug).toBeVisible();
    const end = controls.getByTitle('跳到结尾 (End)');
    if (await end.isEnabled()) await end.click();
    expect(await slider.inputValue(),slug).toBe(await slider.getAttribute('max'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),slug).toBeLessThanOrEqual(1);
  }
  expect(errors).toEqual([]);
});

test('动态规划练习读取下一步的表格数值', async ({page}) => {
  await page.goto('/#/lab');
  for (const slug of ['dp/lcs-numbers','dp/matrix-chain','dp/assembly-line','dp/optimal-bst']) {
    await page.locator('#practice-algorithm').selectOption(slug);
    await expect(page.locator('.lab-question')).toContainText('表格中的结果');
    const algo = algorithms.find(a => a.slug === slug)!;
    const next = algo.generate(algo.defaultInput)[1];
    const result = next.scene.nodes.find(n => n.state === 'active')!;
    await page.locator('.lab-options').getByRole('button', {name:result.value, exact:true}).click();
    await expect(page.locator('.lab-result')).toContainText('回答正确');
  }
});
