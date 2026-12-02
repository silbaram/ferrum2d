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

    // Limit 12 stops at x=195. With the airborne edit, the robot clears the 16-unit step
    // and stops at x=291 against the 24-unit step.
    await page.locator('.ex-canvas').focus();
    await page.keyboard.down('ArrowRight');
    await page.clock.runFor(2000);
    await page.keyboard.up('ArrowRight');
    assert.deepEqual(await page.pageErrors(), []);
    assert.match(await page.locator('.sb').textContent(), /상태 땅.*위치 291, 424/,
      'the limit set during the jump must let the robot walk over the 16-unit step');
  } finally { await page.close(); }
}

/** Steer on a render frame before the next 60 Hz physics tick consumes the jump. */
export async function checkPlatformerJumpWhileSteering(browser, base) {
  const page = await browser.newPage({ locale: 'ko-KR' });
  try {
    await page.clock.install({ time: new Date(0) });
    await page.clock.pauseAt(new Date(60_000));
    await page.goto(base + '?example=platformer');
    await page.locator('.dot[data-state=running]').waitFor({ state: 'attached' });
    await page.locator('.ex-canvas').focus();

    // The first RAF seeds the game clock. The next 25 frames of 16 ms complete 24 physics ticks.
    const frameMs = 16;
    await page.clock.runFor(25 * frameMs);
    const status = page.locator('.sb');
    assert.match(await status.textContent(), /상태 땅.*위치 80, 296/);
    await page.keyboard.press('Space');
    await page.clock.runFor(frameMs);
    await page.keyboard.down('ArrowRight');
    await page.clock.runFor(frameMs); // 16 ms since the last tick, so only the steering input runs.
    await page.clock.runFor(320);
    await page.keyboard.up('ArrowRight');
    const observed = await status.textContent();
    const position = /상태 공중.*위치 (\d+), (\d+)/.exec(observed);
    assert.ok(position && Number(position[1]) > 80 && Number(position[2]) < 240,
      'steering before the next tick must preserve the jump: ' + observed);
    assert.deepEqual(await page.pageErrors(), []);
  } finally { await page.close(); }
}
