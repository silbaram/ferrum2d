#!/usr/bin/env node
// Art for the example site's "충돌과 트리거" example: a parcel depot seen from above. No downloaded assets.
// World 640 × 384; every picture is shown at 2× (one texture pixel = two world units).
// depot.png 320 × 192: concrete slabs, aisle lines, hatched zones, 8 px outer walls (the example cuts its wall sprites
// from these bands), and a half-open loading door on the left wall at y 80–112.
// shelf-h.png 48 × 24, shelf-v.png 24 × 48: solid shelves. fence-h.png 64 × 8, fence-v.png 8 × 64: inner fences.
// parcel.png four 16 × 16 cells, centered. gate.png two 56 × 48 cells (0 idle, 1 active).
// forklift.png two 32 × 24 cells facing right. robot.png: the shared four-direction walker (courier).
// Props and sheet cells are centered on their entity; the walker's feet sit at (10,23) of each 20 × 24 cell.
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('collision');
for (const old of ['energy', 'floor', 'wall', 'zone']) await rm(`${root}${old}.png`, {force: true});
await drawWalker(root, 'robot', 'courier');

const next = random(813);
const ink = '23333b';
const depot = image(root, 320, 192);
for (let row = 0; row < 7; row++) {
  for (let col = -1; col < 8; col++) {
    const x = col * 48 + row % 2 * 24, y = row * 32;
    depot.rect(x, y, 48, 32, '6f7e80');
    depot.rect(x + 1, y + 1, 47, 31, ['9da9a2','a3aca3','a7ada2','9faaa4'][Math.floor(next() * 4)]);
    depot.rect(x + 2, y + 1, 42, 1, 'b2b9ae');
    depot.point(x + 3, y + 3, '83918a');
  }
}
for (let i = 0; i < 760; i++) {
  depot.rect(Math.floor(next() * 320), Math.floor(next() * 192), 1 + Math.floor(next() * 3), 1,
    next() > .5 ? '96a19b' : 'afb5aa');
}
for (const [x,y,r] of [[72,25,9],[189,117,6],[279,167,11]]) {
  depot.ellipse(x,y,r,Math.floor(r / 2),'8d9891');
  depot.ellipse(x+3,y-2,r-4,2,'87968f');
  depot.ellipse(x+r+4,y+2,2,1,'89948d');
}
for (const y of [79,113]) depot.rect(8,y,82,2,'debc71');
depot.rect(89,50,2,31,'debc71');
depot.rect(89,48,137,2,'debc71');
for (const [x,y,w] of [[13,125,40],[242,14,61]]) {
  depot.rect(x,y,w,12,'89968e');
  for (let dy = 0; dy < 12; dy++) {
    for (let dx = 0; dx < w; dx++) {
      if ((dx + dy) % 8 < 2 || dy === 0 || dy === 11) depot.point(x+dx,y+dy,'cbb777');
    }
  }
}
// Rubber shadows on the inner edge of the four separate wall strips.
for (const [x,y,w,h] of [[8,8,304,3],[8,181,304,3],[8,8,3,176],[309,8,3,176]]) depot.rect(x,y,w,h,'788781');
for (const y of [0,184]) {
  depot.rect(0,y,320,8,ink);
  for (let x = 1; x < 320; x += 24) {
    depot.rect(x,y+1,23,5,y === 0 ? '94a6a2' : '839591');
    depot.rect(x,y+1,22,1,'c0c9b9');
    depot.rect(x,y+5,23,2,'50646a');
    depot.point(x+3,y+3,'64767a');
  }
}
for (const x of [0,312]) {
  depot.rect(x,0,8,192,ink);
  for (let y = 1; y < 192; y += 24) {
    depot.rect(x+1,y,6,23,'74888a');
    depot.rect(x+1,y,2,22,'9badaa');
    depot.rect(x+6,y,1,23,'53676c');
    depot.point(x+4,y+3,'c0c7b6');
  }
}
depot.rect(0,80,8,32,'374951');
for (let y = 82; y < 100; y += 3) {
  depot.rect(1,y,6,2,'94a4a5');
  depot.rect(1,y,6,1,'c6c9b9');
}
for (let y = 80; y < 112; y++) depot.rect(6,y,2,1,(y % 6 < 3) ? 'f3c661' : ink);
for (const y of [80,110]) depot.rect(0,y,8,2,'d8a94e');
await depot.save('depot');

function packageBox(art,x,y,w,h) {
  art.rect(x,y,w,h,ink);
  art.rect(x+1,y+1,w-2,h-2,'ae7954');
  art.rect(x+1,y+1,w-3,h-5,'ddb584');
  art.rect(x+1,y+1,w-3,1,'f1cd97');
  art.rect(x+Math.floor(w/2)-1,y+1,2,h-2,'f2d29b');
  art.rect(x+2,y+h-4,3,2,'ede1bd');
}
for (const [id,w,h] of [['shelf-h',48,24],['shelf-v',24,48]]) {
  const rack = image(root,w,h);
  rack.rect(0,0,w,h,ink);
  rack.rect(2,2,w-4,h-4,'647b7d');
  for (let y = 4; y < h-2; y+=4) rack.rect(2,y,w-4,1,'476168');
  const boxes = w > h ? [[4,4,12,14],[17,7,10,11],[28,4,7,13]] : [[4,4,15,10],[5,16,12,12],[4,32,8,10]];
  for (const box of boxes) packageBox(rack,...box);
  const cx = w > h ? 40 : 16, cy = w > h ? 12 : 36;
  rack.ellipse(cx,cy+2,5,6,ink);
  rack.ellipse(cx,cy,5,5,'53797b');
  rack.ellipse(cx,cy-1,4,4,'8da79b');
  rack.ellipse(cx+1,cy-2,1,1,'d1d1ae');
  for (const y of [0,h-4]) {
    rack.rect(1,y,w-2,3,'3e5b63');
    rack.rect(1,y,w-2,1,'91a5a1');
    for (const x of [1,w-4]) rack.rect(x,y,3,3,'c49761');
  }
  await rack.save(id);
}
for (const vertical of [false,true]) {
  const fence = image(root,vertical ? 8 : 64,vertical ? 64 : 8);
  const pixel = (x,y,color) => vertical ? fence.point(y,x,color) : fence.point(x,y,color);
  for (let x = 0; x < 64; x++) {
    for (let y = 0; y < 8; y++) {
      if ([1,6].includes(y)) pixel(x,y,ink);
      else if (y === 0 || y === 5) pixel(x,y,'cedcd4');
      else if ((x+y)%4 === 0 || (x-y)%4 === 0) pixel(x,y,'92a9aa');
      if (x < 3 || (x >= 31 && x < 34) || x >= 61) pixel(x,y,x%3 === 0 ? ink : y < 2 ? 'f2ddae' : 'bcc3b7');
    }
  }
  await fence.save(vertical ? 'fence-v' : 'fence-h');
}
const parcel = image(root,64,16);
for (let frame = 0; frame < 4; frame++) {
  const x = frame*16, lift = [0,1,2,1][frame];
  parcel.ellipse(x+8,14,5,1,[34,47,51,110]);
  packageBox(parcel,x+2,4-lift,12,10);
  if (frame === 1 || frame === 2) {
    parcel.line(x+12,1,x+12,3,'fff4c3');
    parcel.line(x+11,2,x+13,2,'fff4c3');
  }
}
await parcel.save('parcel');

const gate = image(root,112,48);
for (const x of [0,56]) {
  gate.rect(x+2,3,52,43,'485a60');
  gate.rect(x+3,4,50,41,'768a88');
  gate.rect(x+8,7,40,35,'829490');
  for (let y=10; y<41; y+=4) gate.rect(x+9,y,38,1,'758882');
  for (const y of [6,40]) for (let dx=10; dx<47; dx+=6) gate.rect(x+dx,y,3,2,'cfb374');
  for (const dx of [0,48]) {
    gate.rect(x+dx,3,8,42,ink);
    gate.rect(x+dx+1,4,6,38,'61777f');
    gate.rect(x+dx+2,5,4,7,'a8bab7');
    gate.rect(x+dx+2,14,4,9,x ? '7ef3af' : '79d9f7');
    for (const y of [26,29,32,35]) gate.rect(x+dx+2,y,4,1,'354b54');
    gate.rect(x+dx+1,40,6,2,'a9b9af');
  }
  if (x) {
    gate.rect(x+8,19,40,5,[92,244,167,74]);
    gate.rect(x+8,21,40,1,'acffcf');
  }
}
await gate.save('gate');

const forklift = image(root,64,24);
for (const x of [0,32]) {
  for (const dy of [2,17]) {
    for (const dx of [3,17]) {
      forklift.rect(x+dx,dy,6,5,ink);
      forklift.rect(x+dx+(x ? 1 : 3),dy+1,2,3,'637078');
    }
  }
  forklift.rect(x+1,5,22,14,ink);
  forklift.rect(x+2,6,19,11,'d19b3e');
  forklift.rect(x+2,6,8,10,'eabb52');
  for (const dy of [8,10,12]) forklift.rect(x+4,dy,4,1,'836337');
  forklift.rect(x+11,5,10,14,'324751');
  forklift.rect(x+13,7,6,9,'587577');
  forklift.rect(x+14,9,4,6,'443f39');
  forklift.rect(x+11,5,10,2,'e9b651');
  forklift.rect(x+11,17,10,2,'a6713b');
  forklift.rect(x+21,4,3,16,'526772');
  for (const dy of [5,16]) {
    forklift.rect(x+23,dy,9,2,'87979b');
    forklift.rect(x+23,dy,8,1,'d0d8ca');
  }
  forklift.rect(x+7,4,3,3,x ? 'ffe89a' : 'be613d');
  forklift.point(x+8,4,x ? 'fff7d1' : 'f1b05d');
}
await forklift.save('forklift');
