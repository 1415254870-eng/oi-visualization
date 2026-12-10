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

