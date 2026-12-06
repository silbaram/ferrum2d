#!/usr/bin/env node
// Art for the example site's "강체 물리" example: an indoor test hall seen from the side. World 640 × 384, every
// picture shown at 2×. Two test lanes have their floors at texel rows 80 and 161 (world y 160 and 322); the distance
// ruler starts at the launch point, texel x 43 (world 86), with a tick every 16 texels. The hall's outer 10 texel
// columns on each side are steel posts: the example cuts them out of hall.png as the side walls.
// hall.png 320 × 192. girder.png 32 × 8 nine-slice (left and right 4). props.png six 16 × 16 cells, centered:
// 0 wooden crate, 1 rubber ball, 2 ice block (translucent), 3 steel drum, 4 stone, 5 paper box; 1 and 4 are round.
// lbeam.png 24 × 24: the upright bar fills x 0–8, the foot fills y 16–24. ramp.png 64 × 32: a wedge under the line
// from (0, 32) to (64, 0). sleep.png two 8 × 8 cells, a mark floated over a sleeping body.
// The hall has shelves, big windows, and ceiling lamps on its back wall. Every sprite is centered on its entity.
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('rigid-bodies');
for (const old of ['amber', 'mint', 'rail', 'track']) await rm(`${root}${old}.png`, {force: true});

const hall = image(root,320,192), next = random(1303);
const ink = '253640';
hall.rect(0,0,320,192,'596971');
for (let y=0; y<192; y+=10) {
  hall.rect(0,y,320,1,'516269');
  for (let x=y%20 ? 21 : 0; x<320; x+=43) hall.rect(x,y,1,10,'52636a');
}
for (let i=0; i<380; i++) hall.rect(Math.floor(next()*320),Math.floor(next()*192),2+Math.floor(next()*4),1,'607177');
// Two stories of the same bay. The distance scales sit on their own darker strips.
for (const floor of [80,161]) {
  const y=floor-69;
  for (const x of [76,173]) {
    hall.rect(x-2,y-1,86,35,'40555f');
    hall.rect(x,y,82,30,'76909c');
    hall.rect(x+1,y+1,80,13,'8ca8af');
    for (const dx of [12,36,58]) {
      hall.polygon([[x+dx,y+1],[x+dx+10,y+1],[x+dx-2,y+28],[x+dx-10,y+28]],'9cb3b4');
    }
    for (let dx=0; dx<=82; dx+=20) hall.rect(x+dx,y,2,31,'556b76');
    hall.rect(x,y+13,82,2,'5e7580');
    hall.rect(x-3,y+31,88,2,'849596');
  }
  for (const x of [14,264]) {
    hall.rect(x,y+8,39,33,'43585e');
    for (const sy of [y+21,y+36]) {
      for (const [dx,w,h] of [[3,7,6],[12,12,8],[27,8,10]]) {
        hall.rect(x+dx,sy-h,w,h,'7e7c70');
        hall.rect(x+dx,sy-h,w,2,'9a9480');
        hall.rect(x+dx+2,sy-h+2,2,h-2,'8d8878');
      }
      hall.rect(x,sy,39,2,'9a9281');
    }
    for (const dx of [0,37]) hall.rect(x+dx,y+5,2,36,'344b55');
  }
  hall.rect(11,floor-11,298,10,'465c64');
  hall.rect(11,floor-12,298,1,'788b8d');
  // Steel conduit connects each instrument cupboard to the shelf beside it.
  hall.rect(57,y+2,2,32,'40565e');
  hall.rect(57,y+2,1,31,'8a9692');
  hall.rect(56,y+30,11,2,'71888a');
  hall.rect(62,y+16,10,17,'40555f');
  hall.rect(63,y+17,8,14,'7b8887');
  hall.rect(64,y+19,5,4,'4b636a');
  hall.point(65,y+20,'bcc1a5');
  for (let yy=y+25; yy<y+30; yy+=2) hall.rect(65,yy,4,1,'5c7074');
  if (floor===161) {
    // A partly lowered blind breaks up the lower gallery's reflection.
    hall.rect(175,y+1,78,6,'849695');
    for (const dy of [1,4,7]) hall.rect(175,y+dy,78,1,'607981');
    hall.rect(252,y+4,1,13,'a3afa3');
  }
  for (let i=0; 43+i*16<310; i++) {
    const x=43+i*16, h=i%4 ? 4 : 8;
    hall.rect(x,floor-h,1,h,i ? 'adbbb1' : 'edc782');
  }
}
hall.rect(0,0,320,7,'3c4e57');
hall.rect(0,1,320,2,'768788');
for (const x of [29,146,273]) {
  hall.rect(x,4,22,4,'354a54');
  hall.rect(x+2,7,18,2,'f2d9a2');
  hall.polygon([[x+2,9],[x+20,9],[x+33,32],[x-11,32]],[239,219,162,18]);
}
for (const x of [0,310]) {
  hall.rect(x,0,10,192,ink);
  hall.rect(x+1,0,7,192,'6c8186');
  hall.rect(x+2,0,2,192,'97a8a3');
  hall.rect(x+7,0,2,192,'405861');
  for (let y=5; y<192; y+=26) {
    hall.rect(x,y,10,4,'4c626a');
    hall.point(x+2,y+1,'a3b3ae');
    hall.point(x+7,y+1,'9caeaa');
  }
}
await hall.save('hall');
const girder=image(root,32,8);
girder.rect(0,0,32,8,ink);
girder.rect(1,0,30,2,'b8c8c1');
girder.rect(1,2,30,4,'596d79');
girder.rect(1,5,30,1,'738894');
girder.rect(0,6,32,1,'93a8a9');
for (const x of [0,28]) {
  girder.rect(x,1,4,6,'647c85');
  girder.rect(x+1,1,2,1,'d5daca');
  girder.point(x+1,5,'abb7b0');
}
await girder.save('girder');

const props=image(root,96,16);
props.rect(0,0,16,16,ink);
props.rect(1,1,14,14,'af8054');
for (const x of [3,7,11]) props.rect(x,2,1,12,'855f49');
props.line(2,12,13,2,'6d5140');
props.line(2,13,13,3,'dbb277');
for (const y of [1,12]) {
  props.rect(1,y,14,3,'cfa270');
  props.rect(1,y,14,1,'e7be84');
  for (const x of [2,13]) props.point(x,y+1,'624f46');
}
// Round objects use half-texel centers, filling the diameter symmetrically.
for (let py=0; py<16; py++) for (let px=0; px<16; px++) {
  const dx=px-7.5, dy=py-7.5, r=Math.hypot(dx,dy);
  if (r>8) continue;
  const rim=r>6.9, light=dx*.8+dy;
  props.point(16+px,py,rim ? '643d43' : light<-4 ? 'ed7860' : light>5 ? 'a94442' : 'cd5550');
  props.point(64+px,py,rim ? '414855' : light<-4 ? 'a0a196' : light>4 ? '626969' : '838783');
}
props.rect(20,3,4,2,'ffa085');
props.point(19,5,'f98c74');
props.polygon([[66,7],[69,3],[73,2],[72,6],[69,8]],'b0ad9d');
props.polygon([[72,6],[76,5],[77,8],[74,10],[70,9]],'979b91');
props.line(74,10,75,13,'606a69');
// Paint ice once per pixel so even its facets retain the translucent material alpha.
for (let y=0; y<16; y++) for (let x=0; x<16; x++) {
  let color=[148,204,218,220];
  if (x===0 || y===15 || x===15) color=[87,139,166,220];
  else if (y<2 || x===1 || (x+y>12 && x+y<16)) color=[210,241,240,220];
  else if (x>10 || y>11) color=[118,177,201,220];
  props.point(32+x,y,color);
}
props.rect(48,0,16,16,ink);
for (const [x,w,c] of [[49,3,'708894'],[52,2,'a3b5b7'],[54,6,'849aa2'],[60,3,'526977']]) props.rect(x,1,w,14,c);
for (const y of [1,5,11,14]) {
  props.rect(48,y,16,1,'4a606d');
  if (y<14) props.rect(49,y+1,14,1,'b4c2ba');
}
props.rect(80,0,16,16,'6a584c');
props.rect(81,1,14,14,'bc9c6d');
props.rect(81,1,14,5,'e4cea1');
props.rect(81,6,14,1,'a98a64');
props.rect(87,1,3,12,'efdbac');
props.rect(91,9,3,4,'f2e5c5');
props.rect(92,10,2,1,'83785f');
await props.save('props');
const lbeam=image(root,24,24);
lbeam.rect(0,0,8,24,ink);
lbeam.rect(0,16,24,8,ink);
lbeam.rect(1,1,6,21,'648695');
lbeam.rect(1,17,22,5,'648695');
lbeam.rect(1,1,2,20,'a0b6b6');
lbeam.rect(7,17,16,1,'a6bab6');
lbeam.polygon([[1,21],[6,16],[7,20],[5,22]],'839fa6');
for (const [x,y] of [[4,3],[4,19],[20,20]]) lbeam.rect(x,y,2,2,'d1d2b9');
await lbeam.save('lbeam');
const ramp=image(root,64,32);
for (let x=0; x<64; x++) {
  const top=31-Math.floor(x/2);
  ramp.rect(x,top,1,32-top,ink);
  for (let y=top+1; y<31; y++) {
    const c=y<=top+2 ? 'd3ad76' : (y%7===0 || (x>58 && x<61)) ? '795c49' : 'ad8058';
    ramp.point(x,y,c);
  }
}
for (const [x,y,w] of [[16,28,6],[30,24,9],[40,16,8],[43,29,7],[52,18,5],[51,11,4]]) ramp.rect(x,y,w,1,'c39664');
for (const [x,y] of [[14,27],[38,15],[59,6],[59,27]]) ramp.point(x,y,'534f4c');
await ramp.save('ramp');
const sleep=image(root,16,8);
for (const x of [0,8]) {
  for (let y=0; y<8; y++) for (let dx=0; dx<7; dx++) {
    if (Math.hypot(dx-3,y-3.7)<3.7 && Math.hypot(dx-4.5,y-2.2)>2.8) sleep.point(x+dx,y,y<5 ? 'fff1b5':'d9b96c');
  }
  sleep.point(x+6,1,'fff5ca');
  if (x) {
    sleep.rect(x+5,1,3,1,'ffe09a');
    sleep.rect(x+6,0,1,3,'fff4ca');
  }
}
await sleep.save('sleep');
