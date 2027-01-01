import { expect, test } from '@playwright/test';

test('KMP 记录重叠起点，回退、继续和更换输入都同步更新', async ({page}) => {
  await page.goto('/#/algo/string/kmp');
  const bar = page.locator('.col-center > .controls-panel');
  const nextMatch = bar.getByRole('button', { name: /跳到下一处匹配/ });
  const matches = page.locator('.output-sequence .aux-cell');
  await page.locator('#dsv-input').fill('aaaaa');
  await page.locator('#dsv-pattern').fill('aaa');
  await page.getByRole('button', {name: '生成动画'}).click();
  await nextMatch.click();
  await expect(matches).toHaveText(['0']);
  await bar.getByTitle('下一步 (→)').click();
  await expect(bar.locator('.caption-text')).toContainText('next[3] = 2');
  await nextMatch.click();
  await expect(matches).toHaveText(['0','1']);
  await bar.getByTitle('上一步 (←)').click();
  await expect(matches).toHaveText(['0']);
  await bar.getByTitle('跳到结尾 (End)').click();
  await expect(matches).toHaveText(['0','1','2']);
  await expect(nextMatch).toBeDisabled();
  await page.locator('#dsv-pattern').fill('b');
  await page.getByRole('button', {name: '生成动画'}).click();
  await bar.getByTitle('跳到结尾 (End)').click();
  await expect(matches).toHaveCount(0);
  await expect(bar.locator('.caption-text')).toContainText('没有找到');
});
