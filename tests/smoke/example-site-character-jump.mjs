import assert from 'node:assert/strict';

/** Change a limit early in a real touch jump, between known animation frames. */
export async function checkMovementJumpWithLimitChange(browser, base) {
  const page = await browser.newPage({ locale: 'ko-KR', viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    await page.clock.install();
    await page.goto(base + '?example=movement');
    await page.waitForFunction(() => /상태 땅.*위치 50, 424/.test(document.querySelector('.sb')?.textContent ?? ''));
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 500));
    await page.getByRole('button', { name: 'Jump' }).tap({ force: true });
    await page.clock.runFor(64);
    const field = page.locator('.field', { hasText: '계단 한도' });
    await field.locator('input[type=range]').evaluate(slider => {
      slider.value = '18';
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    });
    assert.equal(await field.locator('input[type=number]').inputValue(), '18');
    await page.clock.runFor(320);
    // With its original upward speed the robot rises well past 64 units.
    // Reinitializing the controller at 64 ms instead cuts the jump short.
    assert.match(await page.locator('.sb').textContent(), /상태 공중.*위치 50, 3[0-5]\d/,
      'changing the step limit must preserve the upward motion of the touch jump');
    await page.clock.runFor(800);
    assert.match(await page.locator('.sb').textContent(), /상태 땅.*수직 속도 0.*위치 50, 424/);
  } finally { await page.close(); }
}
