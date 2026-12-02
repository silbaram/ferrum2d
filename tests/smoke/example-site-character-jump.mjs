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

// Sample the engine's frame counter at the input write, whichever kind of input is sent.
function observeCharacterInputSteps() {
  window.characterInputSteps = [];
  const descriptor = Object.getOwnPropertyDescriptor(WebAssembly.Instance.prototype, 'exports');
  Object.defineProperty(WebAssembly.Instance.prototype, 'exports', {
    ...descriptor,
    get() {
      const exports = descriptor.get.call(this);
      if (!exports.engine_physics_fixed_steps) return exports;
      const observed = { ...exports };
      for (const method of ['engine_set_unified_physics_character_inputs', 'engine_set_unified_physics_character_velocities']) {
        observed[method] = (engine, ...args) => {
          window.characterInputSteps.push(exports.engine_physics_fixed_steps(engine));
          return exports[method](engine, ...args);
        };
      }
      return observed;
    },
  });
}

/** Steer on a render frame before the next 60 Hz physics tick consumes the jump. */
export async function checkPlatformerJumpWhileSteering(browser, base) {
  const page = await browser.newPage({ locale: 'ko-KR' });
  try {
    await page.addInitScript(observeCharacterInputSteps);
    await page.clock.install({ time: new Date(0) });
    await page.clock.pauseAt(new Date(60_000));
    await page.goto(base + '?example=platformer');
    await page.locator('.dot[data-state=running]').waitFor({ state: 'attached' });
    await page.locator('.ex-canvas').focus();

    // The first RAF only seeds the game clock. With the jump frame, the next 25 frames of 16 ms
    // make exactly 24 physics ticks of 1/60 s, so the steering frame after it runs none.
    const frameMs = 16;
    await page.clock.runFor(25 * frameMs);
    const status = page.locator('.sb');
    assert.match(await status.textContent(), /상태 땅.*위치 80, 296/);
    await page.keyboard.press('Space');
    await page.clock.runFor(frameMs);
    await page.evaluate(() => { window.characterInputSteps.length = 0; });
    await page.keyboard.down('ArrowRight');
    await page.clock.runFor(frameMs);
    assert.deepEqual(await page.evaluate(() => window.characterInputSteps), [0],
      'steering must write its input on a frame with zero physics ticks');
    await page.clock.runFor(320);
    await page.keyboard.up('ArrowRight');
    const observed = await status.textContent();
    const position = /상태 공중.*위치 (\d+), (\d+)/.exec(observed);
    assert.ok(position && Number(position[1]) > 80 && Number(position[2]) < 240,
      'steering before the next tick must preserve the jump: ' + observed);
    assert.deepEqual(await page.pageErrors(), []);
  } finally { await page.close(); }
}
