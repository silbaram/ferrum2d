#!/usr/bin/env node
// Art for the example site's "고속 충돌" example: a glass test lab seen from the side. World 640 × 384, every picture
// shown at 2×. lab.png 320 × 192 background with three test lanes centered at y 56, 96 and 136 (24 texels tall each),
// the launchers' bay at x 0–40 and a thick buffer wall at the right end (x 300–320).
// cannon.png two 24 × 16 cells (resting, muzzle flash), muzzle at (23, 8). ball.png 6 × 6.
// pane.png two 4 × 32 cells (intact, cracked); the example stretches it sideways to each pane's thickness.
// trail.png 16 × 4 streak behind a ball, strongest at the right end.
// The lab has an observation gallery above the lanes, a gauge panel over the launch bay, and floor vents below.
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('fast-collisions');
for (const old of ['range', 'wall']) await rm(`${root}${old}.png`, {force: true});

const ink='22323e', next=random(665);
const lab=image(root,320,192);
lab.rect(0,0,320,192,'364b5b');
for (let x=0; x<320; x+=26) {
  lab.rect(x+1,0,25,192,'405969');
  lab.rect(x+2,0,1,192,'4f6673');
}
for (let i=0; i<350; i++) lab.rect(Math.floor(next()*300),Math.floor(next()*192),1+Math.floor(next()*3),1,'455e6a');
// Upper observation gallery with blue-tinted glazing and instruments behind the panes.
lab.rect(0,0,300,7,'293e4c');
lab.rect(43,6,249,21,'2a404f');
for (let x=46; x<292; x+=35) {
  lab.rect(x,8,31,16,'69878c');
  lab.rect(x+1,9,29,11,'84a4a3');
  lab.polygon([[x+3,9],[x+11,9],[x+5,19],[x,19]],'a0b7aa');
  lab.rect(x+12,17,13,6,'516d78');
  lab.rect(x+14,18,4,2,'98b6a9');
  lab.rect(x+29,8,2,16,'536e7a');
}
lab.rect(40,27,255,2,'82999b');
lab.rect(40,29,255,3,'314753');
// A pressure gauge, switches and cable run over the rear of the launch bay.
lab.rect(4,6,32,24,'283c49');
lab.rect(5,7,30,22,'576d73');
lab.ellipse(15,17,7,7,'2f4652');
lab.ellipse(15,17,5,5,'abc0ae');
lab.line(15,17,18,14,'9e6e57');
lab.point(15,17,'4a5e64');
for (const [y,color] of [[10,'bd9e66'],[16,'77a8a3'],[22,'9da49a']]) {
  lab.rect(25,y,7,3,'3b5260');
  lab.rect(26,y,3,2,color);
}
lab.rect(11,30,2,7,'6a7d80');
lab.rect(11,37,25,1,'6a7d80');
for (const y of [56,96,136]) {
  lab.rect(0,y-14,301,28,'2e4350');
  lab.rect(40,y-12,260,24,'526f7b');
  lab.rect(40,y-12,260,1,'879c9a');
  lab.rect(40,y+9,260,3,'435e6a');
  for (let i=0; i<16; i++) {
    const x=44+i*16, h=i%4 ? 3 : 5;
    lab.rect(x,y+11-h,1,h,'a6b3aa');
    lab.rect(x+8,y+9,1,2,'779299');
  }
  // Recessed launch bay. The cannon itself is a separate sprite.
  lab.rect(0,y-12,39,24,'3b505e');
  lab.rect(0,y-11,4,22,'70848b');
  lab.rect(37,y-10,2,20,'839698');
  for (const dy of [-9,7]) for (let dx=5; dx<36; dx+=6) lab.rect(dx,y+dy,3,1,'687d81');
  lab.rect(41,y+14,252,2,'253d4a');
  lab.rect(42,y+15,249,1,'698187');
  for (const x of [83,151,239]) {
    lab.rect(x,y+13,3,4,'7a8b89');
    lab.point(x+1,y+14,'495f68');
  }
}
// Shock-absorbing panels on the catching wall.
lab.rect(300,0,20,192,ink);
lab.rect(300,0,3,192,'a6a58d');
lab.rect(303,0,3,192,'736e62');
for (let y=2; y<192; y+=14) {
  lab.rect(306,y,14,12,'53636a');
  lab.rect(306,y,14,2,'81908b');
  lab.rect(309,y+3,11,7,'43535d');
  lab.point(307,y+7,'b9bb9e');
  for (let dy=0; dy<6; dy++) lab.rect(300,y+dy,3,1,dy<3 ? 'd3ad6c' : '6c716a');
}
lab.rect(0,164,299,28,'354b58');
lab.rect(0,165,299,2,'718788');
for (const x of [8,109,208]) {
  lab.rect(x,172,79,13,'293e4a');
  lab.rect(x+2,173,75,10,'4d6570');
  for (let dx=5; dx<66; dx+=4) lab.rect(x+dx,175,2,6,'304952');
  lab.rect(x+69,175,4,2,'b8af7e');
}
await lab.save('lab');
const cannon=image(root,48,16);
for (const x of [0,24]) {
  cannon.polygon([[1+x,5],[5+x,2],[11+x,2],[15+x,5],[21+x,5],[23+x,6],[23+x,11],[12+x,12],[10+x,14],[2+x,14]],ink);
  cannon.rect(x+2,6,8,5,'658795');
  cannon.rect(x+4,4,7,2,'98b2b3');
  cannon.rect(x+8,5,12,4,'899fa6');
  cannon.rect(x+9,6,11,1,'c1d0c3');
  cannon.rect(x+9,9,11,2,'566e7c');
  for (const dx of [7,10,13]) cannon.rect(x+dx,5,1,5,'586f7b');
  cannon.rect(x+19,4,4,8,'3b505e');
  cannon.rect(x+20,5,2,6,'8a9b9d');
  cannon.rect(x+22,6,2,4,'293e4c');
  cannon.rect(x+2,13,10,2,'475c69');
  cannon.ellipse(x+5,10,2,2,'bf9c67');
  cannon.point(x+5,10,'edcc8f');
  if (x) {
    cannon.polygon([[x+20,8],[x+23,3],[x+22,7],[x+24,6],[x+24,11],[x+22,9],[x+20,12]],'f0bd6a');
    cannon.rect(x+21,7,3,2,'fff0b4');
  }
}
await cannon.save('cannon');
const ball=image(root,6,6);
for (let y=0; y<6; y++) for (let x=0; x<6; x++) {
  if (Math.hypot(x-2.5,y-2.5)<=3) ball.point(x,y,x+y<4 ? 'fff7c9' : x+y<7 ? 'f7d276':'b78c57');
}
await ball.save('ball');
const pane=image(root,8,32);
for (const x of [0,4]) {
  pane.rect(x,0,1,32,[174,224,228,210]);
  pane.rect(x+1,0,1,32,[117,186,203,116]);
  pane.rect(x+2,0,1,32,[158,221,227,140]);
  pane.rect(x+3,0,1,32,[88,145,167,205]);
  for (const y of [1,24]) pane.rect(x+1,y,1,5,[218,250,238,118]);
}
for (const [x0,y0,x1,y1] of [[4,11,6,15],[6,15,4,17],[6,15,7,12],[6,15,7,18],[7,18,5,21],[5,21,6,25]]) {
  pane.line(x0,y0,x1,y1,'e2fcf2');
}
await pane.save('pane');
const trail=image(root,16,4);
for (let x=0; x<16; x++) {
  const t=x/15;
  trail.rect(x,1,1,2,[255,223,147,Math.round(225*t)]);
  if (x>4) {
    trail.point(x,0,[244,184,99,Math.round(60*t)]);
    trail.point(x,3,[244,184,99,Math.round(60*t)]);
  }
}
await trail.save('trail');
