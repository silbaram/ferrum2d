import assert from 'node:assert/strict';

export async function checkInputFocus(browser, base) {
  const page = await browser.newPage({locale: 'ko-KR', viewport: {width: 1440, height: 900}});
  try {
    await page.clock.install();
    await page.goto(base + '?example=input');
    const status = page.locator('.sb');
    await page.waitForFunction(() => document.querySelector('.sb')?.textContent.includes('로봇 176, 176'));
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 500));

    const splitter = page.getByRole('separator', {name: '예제 목록 너비'});
    const width = () => splitter.evaluate(element => Number(element.getAttribute('aria-valuenow')));
    await splitter.focus();
    const initialWidth = await width();
    await page.keyboard.down('ArrowRight');
    await page.clock.runFor(800);
    assert.equal(await width(), initialWidth + 8);
    assert.match(await status.textContent(), /축 0, 0.*로봇 176, 176/, 'resizing must leave the robot at its starting position');
    await page.keyboard.up('ArrowRight');

    await page.locator('.ex-canvas').focus();
    await page.keyboard.down('ArrowRight');
    await page.clock.runFor(800);
    const moving = await status.textContent();
    assert.match(moving, /축 1, 0/);
    // At the default speed of 160 units/s the robot must cover at least half a second of movement.
    assert.ok(Number(moving.match(/로봇 (\d+), 176/)?.[1]) >= 256, moving);
    assert.equal(await width(), initialWidth + 8);
    await page.keyboard.up('ArrowRight');
  } finally {
    await page.close();
  }
}
