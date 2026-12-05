#!/usr/bin/env node
// Art for the example site's "사격과 발사체" example: an indoor turret test range seen from above.
// World 640 × 384 in 32 px tiles (20 × 12), every picture shown at 2×.
// tiles.png five 16 × 16 cells (80 × 16): 0 floor, 1 floor with the firing lane's marking, 2 concrete wall,
// 3 armoured test panel (the range's middle wall), 4 impact absorber (the right wall's face).
// turret.png 16 × 16: a round turret dome seen from above, centred; it does not turn, the aim line shows where it points.
// shots.png three 6 × 6 cells (18 × 6), one per wall response: 0 sky-blue pulse (stops), 1 white-violet lance
// (passes through), 2 green orb (bounces). Round, since shots are not turned to their heading.
// spark.png four 8 × 8 cells (32 × 8): a hit spark bursting and fading about (4, 4), drawn where a shot meets a wall.
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('projectiles');
for (const old of ['floor.png', 'lane.png', 'launcher.png', 'pulse.png', 'wall.png']) await rm(`${root}${old}`, {force: true});

const ink='1d2a33';
const tiles=image(root,80,16);
const grain=random(764);
for (const x of [0,16]) {
  tiles.rect(x,0,16,16,'2c3d4b');
  tiles.rect(x,0,16,1,'394b57'); tiles.rect(x,15,16,1,'22323e');
  tiles.rect(x,1,1,14,'324550'); tiles.rect(x+15,1,1,14,'293744');
  for (let i=0;i<20;i++) tiles.rect(x+1+Math.floor(grain()*13),2+Math.floor(grain()*12),1,1,i%2?'31424f':'293946');
  tiles.line(x+2,2,x+4,2,'40505a'); tiles.point(x+13,13,'23313d');
}
tiles.rect(16,6,16,4,'233544'); tiles.rect(16,7,16,2,'56848c');
tiles.rect(16,7,16,1,'80adb0'); tiles.rect(20,7,3,1,'a1c1b4');
tiles.rect(32,0,16,16,'4f626c');
for (const y of [0,8]) {
  tiles.rect(32,y,16,1,'778790'); tiles.rect(32,y+7,16,1,'354652');
  const joint=y===0?34:42;
  tiles.rect(joint,y+1,1,6,'3c4c58'); tiles.rect(joint+1,y+1,1,4,'6d8088');
  tiles.line(joint+3,y+2,joint+5,y+2,'6a7980');
}
tiles.rect(48,0,16,16,ink);
tiles.rect(49,0,14,16,'695c7d'); tiles.rect(50,0,1,16,'ac91ae'); tiles.rect(61,0,1,16,'473e56');
tiles.polygon([[51,3],[54,1],[59,1],[61,3],[61,12],[58,15],[53,15],[51,13]],'867694');
tiles.rect(52,5,8,1,'ab92aa'); tiles.rect(52,10,8,1,'675f79');
for (const x of [50,60]) for (const y of [2,13]) {
  tiles.rect(x,y,2,2,'413f50'); tiles.point(x,y,'d3b6b7');
}
tiles.rect(64,0,16,16,'44515a');
tiles.rect(64,0,2,16,'8a8380'); tiles.rect(78,0,2,16,'303d49');
for (let y=0;y<16;y+=4) {
  tiles.rect(67,y,10,3,'354553'); tiles.rect(67,y,10,1,'52626a');
  tiles.rect(67,y+2,10,1,'24333f');
}
await tiles.save('tiles');

const turret=image(root,16,16);
turret.ellipse(8,8,7,7,ink); turret.ellipse(8,8,7,6,'5b7479');
turret.ellipse(8,8,6,6,'304a56'); turret.ellipse(8,7,5,5,'639094');
turret.ellipse(8,8,4,4,'405e67'); turret.ellipse(8,8,3,3,'254553');
turret.ellipse(8,8,2,2,'58b9be'); turret.rect(7,7,2,2,'d0f7e4');
for (const [x,y] of [[7,2],[7,13],[2,7],[13,7]]) turret.rect(x,y,2,2,'b4c1ae');
for (const [x,y] of [[4,4],[11,4],[4,11],[11,11]]) turret.point(x,y,'98b7ae');
await turret.save('turret');
const shots=image(root,18,6);
const masks=[
  ['.0110.','012210','123321','123321','012210','.0110.'],
  ['..11..','.1221.','123321','123321','.1221.','..11..'],
  ['.0110.','122221','123321','123211','122211','.0110.'],
];
const palettes=[['3d83ac88','4bafcb','9ce8e5','f0fff2'],['8265a6a0','ab88cb','ddc0ef','fff5ff'],['5bb794a0','8be3a9','45a78a','e4ffb9']];
for (let cell=0;cell<3;cell++) masks[cell].forEach((row,y)=>[...row].forEach((p,x)=>{
  if (p!=='.') shots.point(6*cell+x,y,palettes[cell][Number(p)]);
}));
await shots.save('shots');
const spark=image(root,32,8);
for (const [cell,points] of [
  [0,[[3,2,3,5],[2,3,5,3]]],
  [1,[[0,0,3,3],[7,1,4,3],[6,7,4,4],[0,6,3,4],[3,0,3,2]]],
  [2,[[0,0,1,1],[6,1,7,0],[6,6,7,7],[0,6,1,5],[3,3,4,4]]],
  [3,[[1,1,1,1],[6,0,6,0],[7,6,7,6],[0,7,0,7]]],
]) for (const [x,y,a,b] of points) spark.line(cell*8+x,y,cell*8+a,b,['f9bb75','f6b467','ffce87','db945ca0'][cell]);
spark.rect(3,3,2,2,'fff9cd'); spark.rect(10,3,4,2,'fff7ca'); spark.rect(11,2,2,4,'fff7ca');
await spark.save('spark');
