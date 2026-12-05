#!/usr/bin/env node
// Art for the example site's "충돌과 트리거" example: a parcel depot seen from above. No downloaded assets.
// World 640 × 384; every picture is shown at 2× (one texture pixel = two world units).
// depot.png 320 × 192: floor, 8 px outer walls, a loading door on the left wall at y 80–112.
// shelf-h.png 48 × 24, shelf-v.png 24 × 48: solid shelves. fence-h.png 64 × 8, fence-v.png 8 × 64: inner fences.
// parcel.png four 16 × 16 cells, centered. gate.png two 56 × 48 cells (0 idle, 1 active).
// forklift.png two 32 × 24 cells facing right. robot.png: the shared four-direction walker (courier).
import {rm} from 'node:fs/promises';
import {exampleFolder} from './site-art-kit.mjs';
import {placeholder} from './site-placeholder.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('collision');
for (const old of ['energy', 'floor', 'wall', 'zone']) await rm(`${root}${old}.png`, {force: true});
await drawWalker(root, 'robot', 'courier');

// Placeholder art: replaced by the drawn depot (docs/planning/codex-art/01-collision.md).
// The outer walls and the loading door are marked, since the example cuts its wall pictures from these bands.
await placeholder(root, 'depot', {width: 320, height: 192, color: '3a4a52', shape: 'fill', paint(depot) {
  depot.rect(0, 0, 320, 8, '26343b'); depot.rect(0, 184, 320, 8, '26343b');
  depot.rect(0, 0, 8, 192, '26343b'); depot.rect(312, 0, 8, 192, '26343b');
  depot.rect(0, 80, 8, 32, 'b08a3a');
}});
await placeholder(root, 'shelf-h', {width: 48, height: 24, color: '7a5a3a'});
await placeholder(root, 'shelf-v', {width: 24, height: 48, color: '7a5a3a'});
await placeholder(root, 'fence-h', {width: 64, height: 8, color: '9aa8b0'});
await placeholder(root, 'fence-v', {width: 8, height: 64, color: '9aa8b0'});
await placeholder(root, 'parcel', {width: 16, height: 16, columns: 4, color: 'c49a5a', anchor: [8, 8]});
await placeholder(root, 'gate', {width: 56, height: 48, columns: 2, color: '3f7fae'});
await placeholder(root, 'forklift', {width: 32, height: 24, columns: 2, color: 'd0a030'});
