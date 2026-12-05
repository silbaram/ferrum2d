#!/usr/bin/env node
// Art for the example site's "지형 파괴" example: a quarry seen from the side. World 640 × 384, every picture shown at 2×.
// sky.png 320 × 192 background behind the terrain; its bottom 8 texels are the quarry floor the cart stands on.
// ground.png 256 × 96 is the carvable cliff at world (64–576, 136–328):
// its alpha is the collision shape (0 or 255 only), one texel per terrain cell. The top edge rolls between y 18 and 30
// with flat ledges at x 28–52 and 204–228 and a dip at x 128 between two low hills, where the three rocks come to rest.
// rocks.png three 12 × 12 cells (boulder, ore, crystal), each a round silhouette 12 across. dynamite.png two 12 × 12
// cells (fuse lit, fuse flaring). chips.png four 4 × 4 particle cells (dirt, stone, grass, spark). cart.png 32 × 16
// mine cart, open at the top.
// sky.png shows layered distant benches, a derrick on the right rim, and a hut by the floor. ground.png has soil beds,
// stones, a grass rim with roots, and small ore pockets. Sprites are centered; the cart's wheels touch its bottom row.
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('destructible-terrain');
for (const old of ['ball', 'floor', 'quarry']) await rm(`${root}${old}.png`, {force: true});

const next=random(707), ink='2c343c';
const sky=image(root,320,192);
for (let y=0; y<192; y++) {
  const t=Math.min(1,y/128);
  sky.rect(0,y,320,1,[Math.round(119+89*t),Math.round(166+45*t),Math.round(183+7*t),255]);
}
for (const [x,y,r] of [[32,21,22],[100,40,15],[184,14,19],[271,32,27]]) {
  sky.ellipse(x,y,r,3,'d4dcd1');
  sky.ellipse(x-3,y-2,r-5,4,'e3e5d3');
  sky.ellipse(x+5,y-3,Math.floor(r*.47),5,'e9e9d8');
  sky.rect(x-r-3,y+2,r*2+6,2,'c1d3cf');
}
// Distant benches are cut in wide steps, with warm talus slopes and cool vertical faces.
function escarpment(profile,depth,face,light,shade,beds) {
  sky.polygon([...profile,[320,192],[0,192]],face);
  for (let i=1; i<profile.length; i++) {
    const [x0,y0]=profile[i-1], [x1,y1]=profile[i];
    sky.polygon([[x0,y0],[x1,y1],[x1+1,y1+2],[x0+1,y0+2]],light);
    if (y1>y0) sky.polygon([[x0,y0+2],[x1,y1+2],[x1-3,y1+depth],[x0-4,y0+depth]],shade);
    if (x1-x0>12) {
      for (let j=0; j<3; j++) {
        const dy=4+j*4;
        sky.line(x0+4+j,y0+dy,x1-3-Math.floor(next()*4),y1+dy,beds);
      }
    }
  }
}
escarpment([[0,76],[24,75],[28,73],[47,72],[59,80],[74,78],[87,66],[124,64],[131,72],[146,74],
  [155,81],[175,81],[187,69],[210,69],[215,63],[249,62],[257,73],[277,76],[293,70],[320,71]],
  25,'a6adb0','c0c3b9','939da5','a0a7ab');
escarpment([[0,86],[29,86],[33,92],[48,92],[52,103],[72,104],[79,110],[103,109],[112,120],
  [141,118],[151,113],[180,111],[186,104],[205,104],[213,94],[243,94],[250,86],[286,86],[293,91],[320,90]],
  31,'bcaa97','d7c1a4','a39490','a89c93');
escarpment([[0,111],[22,111],[26,122],[52,122],[66,136],[87,135],[93,146],[115,149],[129,156],
  [171,156],[181,148],[207,148],[216,135],[235,134],[249,122],[265,122],[273,113],[298,113],[306,109],[320,108]],
  30,'aa8c76','c4a482','967f76','9e8475');
for (let i=0; i<190; i++) {
  const x=Math.floor(next()*320), y=159+Math.floor(next()*25);
  sky.rect(x,y,2+Math.floor(next()*8),1,next()>.5?'a18370':'b3957b');
}
// Derrick on the far right rim, deliberately clear of the editable silhouette.
sky.rect(280,53,2,33,'69787c');
sky.rect(286,53,2,33,'69787c');
for (let y=55; y<85; y+=6) {
  sky.line(281,y,286,y+5,'708082');
  sky.line(281,y+5,286,y,'708082');
}
sky.line(258,59,283,42,'67797d');
sky.line(259,61,284,45,'67797d');
sky.line(283,42,296,59,'67797d');
sky.rect(279,59,16,2,'697779');
sky.rect(292,58,6,7,'748184');
sky.rect(257,60,1,17,'8c9893');
sky.line(257,77,260,76,'758487');
sky.line(257,77,253,80,'7c8987');
sky.line(257,77,261,80,'7c8987');
sky.polygon([[252,80],[262,80],[261,83],[254,83]],'7c8884');
// The equipment hut sits near the lower bench, visible beside the editable face.
sky.rect(6,166,22,18,'9d8e78');
sky.rect(22,166,6,18,'8d806e');
sky.polygon([[3,167],[9,163],[26,163],[30,167]],'7e7d72');
sky.rect(8,170,5,6,'77827c');
sky.rect(9,171,3,3,'b1b49a');
sky.rect(16,171,5,13,'7b7468');
sky.rect(23,159,2,5,'8d8677');
for (const [x,y] of [[286,178],[293,175],[299,177],[307,179]]) {
  sky.polygon([[x-4,y+4],[x-2,y],[x+2,y-1],[x+5,y+3],[x+3,y+5]],'998471');
  sky.line(x-2,y,x+2,y-1,'b49b7e');
}
for (const x of [12,16,289,294]) {
  sky.rect(x,84,1,3,'657d75');
  sky.ellipse(x,83,2,1,'799081');
}
sky.rect(0,184,320,8,'61584d');
sky.rect(0,184,320,2,'bfaa85');
sky.rect(0,186,320,1,'917c63');
for (let i=0; i<110; i++) {
  sky.rect(Math.floor(next()*320),187+Math.floor(next()*5),1+Math.floor(next()*3),1,next()>.5?'89745e':'756654');
}
await sky.save('sky');

// Same eased profile as the terrain collision mask. Drawing below it preserves
// the exact two plateaus and the starting height of all three rolling objects.
const edge=[[0,26],[28,18],[52,18],[80,28],[108,20],[128,25],[148,20],[176,30],[204,20],[228,20],[256,28]];
function surface(x) {
  const i=edge.findIndex(([end])=>end>x)-1;
  const [x0,y0]=edge[i], [x1,y1]=edge[i+1];
  return Math.round(y0+(y1-y0)*(1-Math.cos(Math.PI*(x-x0)/(x1-x0)))/2);
}
const ground=image(root,256,96);
for (let x=0; x<256; x++) {
  const top=surface(x), dip=Math.round(3*Math.sin(x/21)+2*Math.sin(x/10.5));
  for (let y=top; y<96; y++) {
    const bed=y-dip;
    let c='93684f';
    if (bed>81) c=bed<84 ? 'a27a60':'82604e';
    else if (bed>68) c=bed<71 ? '8e6551':'a07859';
    else if (bed>51) c=bed<55 ? 'c09267':'af805e';
    else if (bed>38) c=bed<41 ? '966c50':'bc9067';
    else c='ae815a';
    if (y-top<6) c=['a9b66e','7e9959','66824f','806b45','99734e','9d7652'][y-top];
    ground.point(x,y,c);
  }
}
for (let i=0; i<1050; i++) {
  const x=Math.floor(next()*253), top=surface(x);
  const y=top+7+Math.floor(next()*(95-top-6));
  ground.rect(x,y,next()>.64?3:1,1,next()>.55?'b58b67':'956e53');
}
for (let i=0; i<64; i++) {
  const x=2+Math.floor(next()*246), y=surface(x)+11+Math.floor(next()*48);
  const w=3+Math.floor(next()*5), h=2+Math.floor(next()*3);
  ground.polygon([[x,y],[x+w-2,y-1],[x+w,y],[x+w-1,y+h],[x+1,y+h]],'7c6457');
  ground.rect(x+1,y,w-2,1,'c2a18a');
  ground.rect(x+1,y+1,w-2,1,'a38d78');
}
for (let x=2; x<253; x+=3+Math.floor(next()*6)) {
  const y=surface(x), h=3+Math.floor(next()*5);
  ground.line(x,y+3,x-1,y+h,'7c6647');
  if (h>5) ground.line(x-1,y+h-2,x+2,y+h+1,'826347');
  ground.point(x,y,'c0c37a');
  ground.point(x+1,surface(x+1),'c0c37a');
}
// Small, spaced ore pockets have individual angular inclusions in darker host rock.
for (const [x,y,colors] of [[22,50,['4f8a88','84b5a4','b4d0b3']],[67,74,['a67b42','cca15c','e5c783']],
  [107,45,['5f8a8a','7fb5ae','b4d3c0']],[150,82,['9d7046','c99963','e7c188']],
  [195,59,['838395','aca1b1','cfc3c1']],[232,71,['5d8b89','84b7ac','bcd2b4']]]) {
  for (const [dx,dy,s] of [[0,1,3],[4,-2,4],[8,-1,2],[3,4,2]]) {
    const cx=x+dx,cy=y+dy;
    ground.polygon([[cx-1,cy],[cx+s-1,cy-s],[cx+s+1,cy-s+1],[cx+s,cy+2],[cx+1,cy+3]],'725e51');
    ground.polygon([[cx,cy],[cx+s-1,cy-s+1],[cx+s,cy-s+2],[cx+s-1,cy+1],[cx,cy+2]],colors[0]);
    ground.line(cx,cy,cx+s-2,cy-s+2,colors[1]);
    ground.point(cx+s-2,cy-s+2,colors[2]);
  }
}
await ground.save('ground');

const rocks=image(root,36,12);
for (let f=0; f<3; f++) {
  const x=f*12;
  const colors=[['9b998c','797e78','59636a'],['ae9774','827760','5e5d59'],['88c7cb','5799b0','46728e']][f];
  for (let y=0; y<12; y++) for (let dx=0; dx<12; dx++) {
    const r=Math.hypot(dx-5.5,y-5.5);
    if (r<=6) rocks.point(x+dx,y,r>5.3 ? ink : dx+y<8 ? colors[0] : dx+y>13 ? colors[2] : colors[1]);
  }
}
rocks.polygon([[1,5],[3,2],[7,1],[6,4],[3,6]],'b4b0a0');
rocks.line(4,7,8,5,'8c9086');
for (const [x,y] of [[14,4],[17,3],[18,7]]) {
  rocks.rect(x,y,3,2,'c19a55');
  rocks.point(x,y,'efd08b');
}
rocks.polygon([[26,5],[29,2],[31,2],[30,5],[28,8]],'abd7ce');
rocks.polygon([[28,8],[30,5],[33,5],[31,9]],'6fbbb9');
rocks.line(29,2,26,6,'d8e9d7');
await rocks.save('rocks');
const dynamite=image(root,24,12);
for (const x of [0,12]) {
  for (const [dx,dy] of [[2,4],[6,4],[4,5]]) {
    dynamite.rect(x+dx,dy,4,7,ink);
    dynamite.rect(x+dx+1,dy,2,6,'c55d4c');
    dynamite.point(x+dx+1,dy,'ef9b6a');
  }
  dynamite.rect(x+2,7,8,2,'b7a075');
  dynamite.line(x+6,4,x+8,2,'e4bc7e');
  if (x) {
    dynamite.rect(x+7,1,4,1,'ed9a52');
    dynamite.rect(x+8,0,1,3,'ffe19a');
  } else dynamite.point(x+8,1,'ffa75d');
}
await dynamite.save('dynamite');
const chips=image(root,16,4);
for (const [f,base,glint] of [[0,'947052','c39a6b'],[1,'67747a','a5aaa0'],[2,'789251','b6bf71'],[3,'eb9c4f','ffdc88']]) {
  const x=f*4;
  chips.polygon([[x,1],[x+2,0],[x+4,1],[x+3,4],[x+1,3]],base);
  chips.rect(x+1,1,2,1,glint);
}
await chips.save('chips');
const cart=image(root,32,16);
for (const x of [7,25]) {
  cart.ellipse(x,12,3,3,ink);
  cart.ellipse(x,12,2,2,'8c9998');
  cart.point(x,12,'535f68');
}
cart.polygon([[0,2],[32,2],[29,11],[25,13],[5,12],[1,7]],ink);
cart.polygon([[2,3],[30,3],[28,10],[24,11],[5,10]],'677d84');
cart.polygon([[4,4],[28,4],[26,7],[6,7]],'82969a');
cart.rect(0,1,32,3,'42515b');
cart.rect(2,1,28,1,'b0b9a7');
cart.rect(3,2,26,1,'35464e');
for (const x of [4,26]) {
  cart.rect(x,4,2,6,'617078');
  cart.point(x,5,'c2c1a8');
}
cart.rect(7,11,18,2,'44545d');
await cart.save('cart');
