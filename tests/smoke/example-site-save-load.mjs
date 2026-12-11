import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

export async function checkSaveLoad(page) {
  const button = name => page.getByRole('button', {name, exact: true});
  const status = (key, door, loads) => {
    const entities = door === '열림' ? 1 : key === '있음' ? 2 : 3;
    return page.waitForFunction(([key, door, loads, entities]) =>
      new RegExp(`오브젝트 ${entities}.*열쇠 ${key}.*문 ${door}.*복원 횟수 ${loads}`).test(document.querySelector('.sb')?.textContent),
    [key, door, loads, entities]);
  };
  await status('없음', '닫힘', 0);
  assert.deepEqual(await page.locator('.field-k').allTextContents(), ['게임', '게임 파일']);
  await page.getByRole('tab', {name: '씬 파일'}).click();
  assert.deepEqual(JSON.parse(await page.locator('.dock-scene pre').textContent()).display.fit, {width: 640, height: 384});
  await button('열쇠 줍기').click();
  await status('있음', '닫힘', 0);
  const downloading = page.waitForEvent('download');
  await button('저장').click();
  const download = await downloading;
  assert.equal(download.suggestedFilename(), 'key-room.f2d');
  const bytes = await readFile(await download.path());
  const choose = async buffer => {
    const choosing = page.waitForEvent('filechooser');
    await button('불러오기').click();
    await (await choosing).setFiles({name: 'room.f2d', mimeType: 'application/octet-stream', buffer});
  };
  await button('처음 값으로').click();
  await status('없음', '닫힘', 0);
  await button('문 열기').click();
  await page.getByRole('tab', {name: '이벤트'}).click();
  await page.getByText('열쇠를 먼저 주우세요.', {exact: true}).waitFor();
  await choose(bytes);
  await status('있음', '닫힘', 1);
  const damaged = Buffer.from(bytes);
  damaged[damaged.length - 1] ^= 1;
  await choose(damaged);
  await page.getByText('파일을 처리하지 못했습니다. 지금 방에서 계속할 수 있습니다.', {exact: true}).waitFor();
  await button('문 열기').click();
  await status('없음', '열림', 1);
  await choose(bytes);
  await status('있음', '닫힘', 2);
}
