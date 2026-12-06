#!/usr/bin/env node
// Art for the example site's "행동 레시피와 상태 머신" example: a museum gallery at night seen from above, a guard
// on patrol and a thief. World 640 × 384, every picture shown at 2×. Texture coordinates below.
// museum.png 320 × 192: framed abstract paintings on the top wall, a carpet across the middle, floor tiles, 8 px walls
// on all four sides, two squares of moonlight from the windows; glass display cases 32 × 20 standing at (80, 96) and
// (240, 96) (the right one holds the jewel the thief is after; the guard searches in front of it).
// marker.png two 8 × 8 cells (16 × 8): a patrol point on the floor, blinking, centred at (4, 4).
// alert.png two 8 × 12 cells (16 × 12): the sign over the guard's head, 0 a red "!" (chase), 1 a yellow "?" (search).
// guard.png and thief.png: walkers from site-walker.mjs (the guard in a navy uniform, the thief in dark clothes).
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('behavior-fsm');
for (const old of ['hall.png', 'visitor.png']) await rm(`${root}${old}`, {force: true});
await drawWalker(root, 'guard', 'guard');
await drawWalker(root, 'thief', 'thief');

const museum=image(root,320,192);
const next=random(9178);
const ink='202738';
museum.rect(0,0,320,192,ink);
const slate=['344052','364355','374457','344253','354455'];
for (let row=0;row<12;row++) {
  const y=31+row*14;
  for (let x=-16+(row%2)*10;x<320;x+=20) {
    museum.rect(x,y,20,14,'2f3a4a');
    museum.rect(x+1,y+1,19,13,slate[Math.floor(next()*slate.length)]);
    museum.rect(x+2,y+1,16,1,'3b495b');
    if (next()<.25) museum.line(x+5,y+8,x+8,y+7,'3d4b5a');
  }
}
for (const x of [40,200]) {
  museum.rect(x,60,40,28,'7f9cbd33');
  museum.rect(x+1,61,18,11,'a7c0d135'); museum.rect(x+21,61,18,11,'a7c0d135');
  museum.rect(x+1,75,18,12,'98b6d12b'); museum.rect(x+21,75,18,12,'98b6d12b');
  for (let i=0;i<8;i++) museum.point(x+Math.floor(next()*40),61+Math.floor(next()*26),'c3d6da45');
}
// Wood wainscot, upper cornice and narrow border along the side walls.
museum.rect(0,0,320,36,'313849');
museum.rect(0,1,320,3,'71717c');
museum.rect(0,5,320,3,'41475a');
museum.rect(0,8,320,22,'444859');
for (let x=3;x<320;x+=16) {
  museum.rect(x,9,1,19,'504d5d');
  museum.rect(x+2,11,10,1,'4a4b5a');
  museum.rect(x+2,26,10,1,'3a414f');
}
museum.rect(0,30,320,2,'686374'); museum.rect(0,33,320,3,'292e3d');
for (const x of [0,312]) {
  museum.rect(x,0,8,192,'343a48'); museum.rect(x+1,5,4,181,'545460');
  museum.rect(x+5,4,1,181,'817481');
  for (let y=12;y<186;y+=24) museum.rect(x,y,7,2,'292f3c');
}
museum.rect(0,184,320,8,'3a404e'); museum.rect(4,185,312,2,'666373');
museum.rect(2,190,316,2,'262d3a');
const canvases=[
  ['49556e','dbaf88','737286','986e71'],
  ['43566a','b7b5a4','77908c','5c7280'],
  ['575266','dfb39a','8e7b92','a78183'],
  ['484c62','d9c185','718591','637169'],
];
for (const [n,cx] of [40,120,200,264].entries()) {
  const [sky,sun,distant,foreground]=canvases[n];
  museum.rect(cx-15,12,32,21,'292f3b');
  museum.rect(cx-16,11,32,21,'716052');
  museum.rect(cx-15,12,30,19,'b79a72'); museum.rect(cx-14,13,28,17,'5b504c');
  museum.rect(cx-12,15,24,13,sky);
  museum.ellipse(cx+5-n*3,19,2+n%2,2+n%2,sun);
  museum.polygon([[cx-12,26],[cx-12,23],[cx-4,18+n],[cx+1,23],[cx+8,20],[cx+12,24],[cx+12,28],[cx-12,28]],distant);
  museum.polygon([[cx-12,28],[cx-12,25],[cx-5,24],[cx+3,25-n],[cx+8,26],[cx+12,24],[cx+12,28]],foreground);
  museum.line(cx-14,30,cx+13,30,'d2ac7d');
  museum.rect(cx-3,34,6,1,'8e7d6b');
}
museum.rect(8,131,304,24,'292f40');
museum.rect(8,132,304,22,'713d50');
museum.rect(8,134,304,18,'8c704f');
museum.rect(8,135,304,16,'613746');
museum.rect(8,137,304,12,'713d4c');
for (let x=8;x<312;x+=8) {
  museum.line(x,135,x+2,136,'aa8c64'); museum.line(x+3,136,x+5,135,'aa8c64');
  museum.line(x,150,x+2,149,'95785c'); museum.line(x+3,149,x+5,150,'95785c');
  museum.point(x+4,142,'855061'); museum.point(x+3,143,'855061');
}
for (const x of [80,240]) {
  museum.ellipse(x+1,106,15,3,'212a365c');
  museum.rect(x-16,86,32,20,ink);
  museum.rect(x-15,100,30,5,'695a5a'); museum.rect(x-13,103,26,2,'4c434d');
  museum.rect(x-11,101,22,1,'968472'); museum.rect(x-13,105,3,2,'282d3c'); museum.rect(x+10,105,3,2,'282d3c');
  museum.rect(x-15,87,30,14,'426073'); museum.rect(x-13,88,26,9,'52717c');
  museum.rect(x-13,97,26,2,'657584');
  if (x===240) {
    museum.ellipse(x,98,7,2,'3b4b5a');
    museum.polygon([[x-6,92],[x-3,89],[x+3,89],[x+6,92],[x,98]],'d59a51');
    museum.polygon([[x-6,92],[x,92],[x,98]],'eab65b');
    museum.polygon([[x-3,89],[x+2,89],[x,92],[x-5,92]],'ffdc83');
    museum.rect(x-2,89,3,1,'fff1b0'); museum.point(x+5,91,'fff2b8');
  } else {
    museum.ellipse(x,96,4,3,'a6a9a0'); museum.ellipse(x,92,3,3,'cdc4ad');
    museum.rect(x-3,89,6,2,'9a9a9c'); museum.rect(x-1,96,3,2,'cbc5b1');
    museum.rect(x-5,98,10,1,'827885');
  }
  museum.line(x-15,87,x+14,87,'a5c7c7');
  museum.line(x-15,88,x-15,99,'8caeb6'); museum.line(x+14,88,x+14,99,'77949e');
  museum.line(x-11,93,x-7,89,'99b4b8'); museum.line(x+8,96,x+11,93,'8ba9b0');
  museum.rect(x-15,99,30,1,'95b0b3');
}
await museum.save('museum');
const marker=image(root,16,8);
for (const cell of [0,1]) {
  const x=8*cell, rim=cell?'7497aa':'b5d4ce';
  for (const [a,b,c,d] of [[1,3,3,1],[4,1,6,3],[1,4,3,6],[4,6,6,4]]) marker.line(x+a,b,x+c,d,rim);
  marker.rect(x+3,3,2,2,cell?'446379':'e1e7ba');
}
await marker.save('marker');
const alert=image(root,16,12);
for (const cell of [0,1]) {
  const x=8*cell;
  alert.rect(x+1,0,6,10,ink); alert.rect(x,1,8,8,ink);
  alert.polygon([[x+2,9],[x+6,9],[x+3,12]],ink);
  alert.rect(x+1,1,6,7,cell?'f2ca76':'f39280');
  alert.rect(x+2,8,4,1,cell?'d7a759':'bb675f'); alert.point(x+3,9,cell?'d7a759':'bb675f');
}
alert.rect(3,2,2,4,'932e46'); alert.rect(3,7,2,1,'932e46');
alert.rect(10,2,4,1,'784b32'); alert.rect(13,3,1,2,'784b32');
alert.rect(11,4,2,1,'784b32'); alert.point(11,5,'784b32'); alert.point(11,7,'784b32');
await alert.save('alert');
