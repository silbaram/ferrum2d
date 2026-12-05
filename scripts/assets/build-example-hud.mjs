#!/usr/bin/env node
// Art for the example site's "HUD·다국어·접근성" example: a weather station on a mountain top at night.
// World 640 × 384, every picture shown at 2×. Texture coordinates below.
// station.png 320 × 192: the station's roof at night, mountains and stars behind. The left part (0–150 across, 0–150
// down) stays dark and plain, since the HUD panel covers it. Four instruments stand on the right, their tops where the
// example floats a status icon: a radio antenna at (172, 100), a battery box at (200, 155), an anemometer mast at
// (250, 82), a thermometer screen box at (292, 145). Nothing the player must see sits left of x 170.
// icons.png six 12 × 12 cells (72 × 12), bright line icons: 0 signal bars, 1 battery, 2 warning triangle, 3 check mark,
// 4 wind (three curved lines), 5 thermometer.
import {rm} from 'node:fs/promises';
import {exampleFolder} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';

const root = await exampleFolder('hud');
for (const old of ['radar.png']) await rm(`${root}${old}`, {force: true});

// Placeholder art: replaced by the drawn station (docs/planning/codex-art/20-hud.md).
await placeholder(root, 'station', {width: 320, height: 192, shape: 'fill', color: '10182a', paint(station) {
  for (let i = 0; i < 60; i++) station.point(160 + (i * 97) % 160, (i * 37) % 90, i % 3 ? '5a6a8a' : 'c8d0e8');
  station.polygon([[0, 130], [70, 80], [120, 110], [190, 60], [260, 100], [320, 70], [320, 150], [0, 150]], '1c2638');
  station.rect(0, 150, 320, 42, '2a3444'); station.rect(0, 150, 320, 2, '4a5668');
  station.rect(168, 100, 8, 50, '6a7488'); station.polygon([[162, 100], [172, 86], [182, 100]], '8a94a8');
  station.rect(188, 155, 24, 16, '5a6a4a'); station.rect(192, 152, 16, 4, '7a8a6a');
  station.rect(248, 82, 4, 68, '6a7488'); station.rect(240, 80, 20, 3, '8a94a8');
  station.rect(282, 145, 20, 22, 'c8ccd4'); station.rect(284, 147, 16, 2, '8a8e98'); station.rect(284, 152, 16, 2, '8a8e98');
}});
await placeholder(root, 'icons', {width: 12, height: 12, columns: 6, shape: 'disc',
  color: ['60c0f0', '70d070', 'f0b030', '60e090', 'a0d0f0', 'f08060']});
