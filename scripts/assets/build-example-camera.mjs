// town.png: 960 × 576, 60 × 36 cells of 16 px from the top left. World scale 2×.
// Camera stops (texture px): fountain (480,288), gate (480,64), cabin (144,128),
// market (176,448), bridge (720,224), harbour (816,480). Start at (480,352).
// town-blocks.json: the same 60 × 36 cells, 32 world units per cell; '#' is solid.
// robot.png: 80 × 72, 4 columns × 3 rows of 20 × 24; foot pivot (10,23).
import {writeFile} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('camera');
const cols = 60, rows = 36, tile = 16;
const map = image(root, cols * tile, rows * tile);
const ground = Array.from({length: rows}, () => Array(cols).fill('grass'));
const solid = Array.from({length: rows}, () => Array(cols).fill(false));
const next = random(7421);
const pick = a => a[Math.floor(next() * a.length)];
const ink = '293a42';
function fill(c, r, w, h, material) {
  for (let y = r; y < r + h; y++) ground[y].fill(material, c, c + w);
}
function footprint(c, r, w, h) {
  for (let y = r; y < r + h; y++) solid[y].fill(true, c, c + w);
}
function clearGrass(c, r, w, h) {
  return ground.slice(r, r+h).every((row,y) =>
    row.slice(c,c+w).every((g,x) => g === 'grass' && !solid[r+y][c+x]));
}

// Lay out streets before the banks. Only the deck materials cross open water.
for (const [c,r,w,h] of [
  [29,1,3,33], [8,8,10,2], [15,8,3,11], [10,17,29,2],
  [23,17,3,13], [5,27,19,3], [6,24,9,7], [36,14,3,17], [36,13,21,3],
  [30,24,9,2], [30,29,12,3], [7,21,17,1], [4,14,1,14], [4,14,13,1],
  [20,10,15,1], [20,10,1,8], [31,9,8,1], [37,9,1,7], [51,6,2,17],
  [50,21,8,2], [7,32,30,1],
]) fill(c,r,w,h,'road');
fill(24,14,12,9,'plaza');
fill(6,24,12,8,'market');
fill(7,8,5,2,'porch');
const westBank = [42,42,42,43,44,45,45,45,45,44,43,43,42,42,42,42,43,43,44,44,44,44,43,43,42,42,41,41,40,40,40,39,39,38,37,37];
for (let r = 0; r < rows; r++) {
  const eastBank = r < 21 ? westBank[r] + 5 : Math.min(cols, westBank[r] + 5 + (r - 20) * 2);
  fill(westBank[r], r, eastBank - westBank[r], 1, 'water');
}
fill(40,13,9,3,'bridge');
fill(39,29,15,3,'pier');
fill(48,27,2,2,'pier');
fill(51,32,2,2,'pier');

function grass(x,y) {
  map.rect(x,y,tile,tile,'86aa7b');
  for (let i=0;i<4;i++) {
    const u=x+2+Math.floor(next()*12), v=y+2+Math.floor(next()*12);
    map.rect(u,v,2,1,pick(['7ca174','91b482','9ab884']));
    if (i===0) map.point(u+1,v-1,'a8c48e');
  }
}
function pavement(x,y,market) {
  const stones = market ? ['ccb18b','ddc69d','d6ba8f'] : ['b7b9a8','c7c7b2','ccd0bb'];
  map.rect(x,y,16,16,market?'b4997e':'a4ac9f');
  for (let j=0;j<4;j++) {
    const cut = j%2===0 ? 6 : 11;
    for (const [dx,w] of [[0,cut],[cut,16-cut]]) {
      map.rect(x+dx,y+j*4,w-1,3,pick(stones));
      map.rect(x+dx+1,y+j*4,Math.min(3,w-2),1,market?'ead0a6':'d7dac5');
    }
  }
}
function water(c,r,x,y) {
  // Deep water runs in ribbons along the channel. Near the quay, warmer shoals show through.
  const offshore = c - westBank[r];
  const deep = offshore > 0 && (r > 23 || offshore < 4);
  map.rect(x,y,16,16,deep ? '468d9c' : '579ca0');
  for (let i=0;i<3;i++) {
    const dx=Math.floor(next()*11), dy=Math.floor(next()*15);
    map.rect(x+dx,y+dy,3+i,1,pick(['559aa5','60a5ad','418696']));
  }
  // The wet/dry boundary follows the very same cells used by the navigation mask.
  for (const [dc,dr] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    const adj=ground[r+dr]?.[c+dc];
    if (!adj || ['water','bridge','pier'].includes(adj)) continue;
    const bx=x+(dc===1?14:0), by=y+(dr===1?14:0);
    map.rect(bx,by,dc?2:16,dr?2:16,'526c67');
    map.rect(bx+(dc===-1?2:dc===1?-1:0),by+(dr===-1?2:dr===1?-1:0),dc?1:16,dr?1:16,'a2cebf');
  }
}
function boardwalk(x,y) {
  map.rect(x,y,16,16,'83674f');
  for (let i=0;i<4;i++) {
    map.rect(x+4*i,y,3,16,pick(['d4ad78','e0b984','c69a6c']));
    map.rect(x+4*i,y+2,1,5,'edc99a');
    map.point(x+4*i+1,y+14,'6e6257');
  }
}
for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
  const x=c*tile,y=r*tile,g=ground[r][c];
  if (g==='grass') grass(x,y);
  else if (g==='water') water(c,r,x,y);
  else if (g==='bridge'||g==='pier'||g==='porch') boardwalk(x,y);
  else if (g==='plaza'||g==='market') pavement(x,y,g==='market');
  else {
    map.rect(x,y,16,16,'ddc9a1');
    for (let i=0;i<4;i++) map.rect(x+Math.floor(next()*14),y+Math.floor(next()*15),2,1,'cdb993');
    // A ragged grass verge gives long streets a readable edge at camera scale.
    if (ground[r-1]?.[c]==='grass') map.rect(x,y,16,2,'adac7f');
    if (ground[r]?.[c-1]==='grass') map.rect(x,y,2,16,'b5b084');
  }
}

function wall(c,r,w,h) {
  footprint(c,r,w,h);
  const x=c*tile,y=r*tile,width=w*tile,height=h*tile;
  map.rect(x,y,width,height,'48575c');
  for (let dy=4;dy<height;dy+=6) for (let dx=-(dy%12===4?0:6);dx<width;dx+=12) {
    const start=Math.max(0,dx), end=Math.min(width,dx+11);
    map.rect(x+start,y+dy,end-start,Math.min(5,height-dy),pick(['839093','939b99','899598']));
  }
  map.rect(x,y,width,4,'b4bbb0');
  for (let dx=1;dx<width;dx+=9) {
    map.rect(x+dx,y,5,3,ink);
    map.rect(x+dx,y,4,2,'d0ceba');
  }
}
function tree(c,r,w=1,h=1) {
  footprint(c,r,w,h);
  const x=c*16, y=r*16, cx=x+w*8, radius=w*8-1, base=y+h*16-1;
  const leaf=pick([['436e60','588565','73a171','91b37c'],['466e61','628c69','80a875','aabd83'],['416e62','51816c','699974','86ac7b']]);
  map.ellipse(cx,base-2,radius,2,'648361');
  map.rect(cx-2,base-9,5,10,'544b40');
  map.rect(cx-1,base-8,2,8,'aa8256');
  const cy=y+radius;
  map.ellipse(cx,cy,radius,radius,leaf[0]);
  map.ellipse(cx-1,cy-1,radius-1,radius-2,leaf[1]);
  map.ellipse(cx-Math.floor(radius/4),cy-2,Math.ceil(radius*.68),Math.ceil(radius*.64),leaf[2]);
  map.ellipse(cx-Math.floor(radius/3),cy-Math.floor(radius/2),Math.ceil(radius*.36),Math.ceil(radius*.19),leaf[3]);
  map.rect(cx+2,cy+1,3,1,leaf[2]);
}
function garden(c,r,w,h) {
  footprint(c,r,w,h);
  const x=c*16,y=r*16;
  map.rect(x,y,w*16,h*16,'bca785');
  map.rect(x+2,y+2,w*16-4,h*16-4,'647f5f');
  for (let dy=5;dy<h*16-3;dy+=6) for (let dx=5;dx<w*16-3;dx+=6) {
    const col=pick(['eab7a0','eee2a5','d29698']);
    map.rect(x+dx,y+dy,2,3,'99b177');
    map.rect(x+dx-1,y+dy-1,4,2,col);
    map.point(x+dx,y+dy-1,'ffe0a3');
  }
}
function fence(c,r,w) {
  footprint(c,r,w,1);
  const x=c*16,y=r*16;
  for (const dy of [5,10]) {
    map.rect(x,y+dy,w*16,3,'785d4c');
    map.rect(x,y+dy,w*16,1,'c3a27b');
  }
  for (let dx=2;dx<w*16;dx+=8) {
    map.rect(x+dx,y+2,3,13,'83634e');
    map.rect(x+dx,y+2,2,10,'c7a77e');
  }
}
const roofs = [
  ['874f46','ae6250','d48267','eaa17c'],
  ['465f69','597c84','76a1a0','9db9ab'],
  ['7f624e','a57e53','c09a68','dfb879'],
];
function house(c,r,w,h,scheme=0) {
  footprint(c,r,w,h);
  const x=c*16,y=r*16,width=w*16,height=h*16, roof=roofs[scheme];
  const eave=y+Math.floor(height*.56);
  map.rect(x+2,y+5,width-4,height-5,ink);
  map.rect(x+3,eave,width-6,y+height-eave-2,'e6d1a6');
  map.rect(x+width-9,eave,6,y+height-eave-2,'ccb78f');
  map.rect(x+3,y+height-5,width-6,3,'988973');
  const door=x+Math.floor(width/2)-4;
  map.rect(door-1,y+height-16,10,15,ink);
  map.rect(door,y+height-15,8,13,'8d694e');
  map.point(door+6,y+height-8,'f9cf7a');
  for (const dx of [7,width-15]) {
    map.rect(x+dx-1,eave+5,9,9,'826c59');
    map.rect(x+dx,eave+6,7,6,'507077');
    map.rect(x+dx+1,eave+6,2,4,'9fc5bf');
    map.rect(x+dx-2,eave+13,11,2,'b59e7d');
  }
  map.polygon([[x,y+9],[x+7,y+1],[x+width-7,y+1],[x+width,y+9],[x+width,eave+3],[x,eave+3]],ink);
  map.rect(x+2,y+9,width-4,eave-y-8,roof[1]);
  map.polygon([[x+2,y+9],[x+8,y+2],[x+width-8,y+2],[x+width-2,y+9]],roof[2]);
  for (let dy=10;dy<eave-y-1;dy+=5) {
    map.rect(x+2,y+dy,width-4,1,roof[0]);
    for (let dx=5+(dy%2)*4;dx<width-4;dx+=8) {
      map.rect(x+dx,y+dy+1,1,3,roof[0]);
      map.rect(x+dx+1,y+dy+1,3,1,roof[2]);
    }
  }
  map.rect(x+2,eave,width-4,2,roof[0]);
  map.rect(x+5,eave+3,2,y+height-eave-6,'987658');
  map.rect(x+width-8,eave+3,2,y+height-eave-6,'987658');
  map.rect(x+8,y+3,width-16,2,roof[3]);
  if (width >= 48) {
    const dormer=x+12;
    map.rect(dormer-5,y+10,11,7,'d7c299');
    map.rect(dormer-2,y+10,5,6,'42616b');
    map.rect(dormer-1,y+11,2,4,'a8cccb');
    map.polygon([[dormer-8,y+11],[dormer,y+3],[dormer+8,y+11]],roof[0]);
    map.line(dormer-7,y+10,dormer,y+4,roof[3]);
  }
  map.rect(x+width-14,y,6,10,'6d6560');
  map.rect(x+width-15,y,8,3,'c0aa8b');
}
function stall(c,r,scheme) {
  footprint(c,r,2,1);
  const x=c*16,y=r*16, stripe=['b66259','608e88','d1a156'][scheme];
  map.rect(x+2,y+5,28,10,'835d48');
  map.rect(x+1,y+11,30,3,'d7ac76');
  for (let dx=2; dx<30; dx+=4) {
    map.rect(x+dx,y+1,4,7,dx%8===2?stripe:'f1dfb7');
    map.rect(x+dx,y+7,3,2,dx%8===2?stripe:'dfc89f');
  }
  for (let dx=4; dx<30; dx+=5) map.ellipse(x+dx,y+11,2,1,pick(['d3805c','8aab72','efc874']));
}
function crate(c,r) {
  footprint(c,r,1,1);
  const x=c*16,y=r*16;
  map.rect(x,y,16,16,'6c5043');
  map.rect(x+1,y+1,14,8,'e1b27d');
  map.rect(x+1,y+10,14,5,'b4865f');
  map.line(x+2,y+7,x+13,y+2,'966c4d');
  map.line(x+2,y+8,x+13,y+3,'f1c994');
  for (const dx of [2,12]) map.rect(x+dx,y+9,2,6,'735d4b');
}

// The northern curtain follows both banks. Its two towers flank an open gate.
wall(1,3,26,1); wall(32,3,11,1); wall(48,3,11,1);
for (const c of [26,31]) {
  wall(c,2,2,3);
  const x=c*16;
  map.rect(x,52,32,4,'535f63');
  map.rect(x,52,32,2,'c4baa4');
  for (let dx=0;dx<32;dx+=8) {
    map.rect(x+dx,30,6,6,'596870');
    map.rect(x+dx,30,6,2,'cbd0bf');
  }
  map.rect(x+7,43,4,9,ink);
  map.rect(x+22,43,4,9,ink);
  map.rect(x+10,58,12,14,'955944');
  map.polygon([[x+10,71],[x+22,71],[x+16,77]],'955944');
  map.rect(x+15,60,2,9,'f4cd83');
}
// Raised portcullis: the overhead arch frames the path, its only supports are the two towers.
map.rect(447,41,50,3,'57646a');
map.polygon([[447,42],[497,42],[497,61],[490,58],[485,51],[480,48],[468,48],[461,51],[455,58],[447,61]],'76878b');
map.line(448,43,496,43,'c9cbbb');
for (const [dx,y] of [[0,55],[7,50],[14,46],[24,45],[34,47],[42,52]]) {
  map.rect(448+dx,y,5,2,'b9bdaf');
}
for (let x=460;x<=486;x+=5) map.rect(x,47,2,4,'5b615f');
// The cabin opens south onto a walkable timber porch containing (144,128).
house(7,5,4,3,2);
for (let y=111;y<125;y+=4) {
  map.rect(114,y,20,1,'aa8060');
  map.rect(151,y,22,1,'aa8060');
}
map.polygon([[112,105],[144,80],[176,105]],ink);
map.polygon([[114,104],[144,81],[174,104]],'b48857');
map.polygon([[144,81],[174,104],[154,104]],'906849');
for (let y=88;y<102;y+=4) {
  const half=Math.floor((y-78)*1.12);
  map.rect(144-half,y,half*2,1,'936d4b');
}
map.rect(140,93,9,8,'e6c193');
map.rect(141,94,7,6,'466168');
map.point(142,95,'c4ddd0');
map.rect(137,126,14,2,'dec69f');
footprint(19,24,2,2); // Reserve the well plot before placing neighbouring houses.
for (const [c,r,w,h,s] of [
  [4,16,3,3,1],[8,11,4,3,0],[11,19,3,2,2],[18,12,2,4,0],
  [21,5,4,3,1],[22,11,3,3,0],[26,8,3,3,2],[32,5,3,3,0],
  [33,10,3,3,1],[39,8,3,3,2],[39,18,3,3,0],[32,20,3,3,2],
  [19,23,3,3,2],[18,29,4,3,0],[26,26,3,3,1],[32,26,3,3,0],
  [3,30,3,3,1],[53,8,4,3,1],[54,17,3,3,0],[48,17,3,3,2],
]) if (clearGrass(c,r,w,h)) house(c,r,w,h,s);
for (const [c,r,w,h] of [[25,11,3,2],[20,19,3,2],[9,22,4,1],[33,23,3,1],[54,12,3,1]]) {
  if (clearGrass(c,r,w,h)) garden(c,r,w,h);
}
for (const [c,r,w] of [[5,20,4],[18,9,5],[39,11,3],[18,26,4],[54,20,3]]) {
  if (clearGrass(c,r,w,1)) fence(c,r,w);
}
for (const [i,r] of [24,26,30].entries()) for (const [j,c] of [6,10,14].entries()) {
  stall(c,r,(i+j)%3);
}
// A covered well and its winding drum occupy one garden plot beside the market.
{
  const x=320, y=401;
  map.ellipse(x,y+6,14,6,'577868');
  map.ellipse(x,y+3,11,7,'797f77');
  map.ellipse(x,y,11,5,'c7c5ab');
  map.ellipse(x,y,8,3,'425e67');
  for (const dx of [-9,8]) map.rect(x+dx,y-13,2,16,'785b47');
  map.rect(x-9,y-8,19,2,'d4aa75');
  map.rect(x+2,y-8,1,8,'9a825f');
  map.polygon([[x-14,y-10],[x-3,y-18],[x+9,y-17],[x+14,y-10]],'525e5c');
  map.line(x-11,y-12,x-3,y-17,'cab68d');
}
// A flush, walk-in fountain keeps the plaza camera stop accessible.
for (const [rx,ry,color] of [[38,27,'929e95'],[36,25,'dfd7b7'],[32,22,'839998'],[30,20,'b7c5b6']]) {
  map.ellipse(480,288,rx,ry,color);
}
for (let i=0;i<12;i++) {
  const a=i*Math.PI/6;
  const x=480+Math.round(25*Math.cos(a)),y=288+Math.round(16*Math.sin(a));
  map.ellipse(x,y,3,2,'708e91');
  map.ellipse(x,y,2,1,'b3e1d8');
  map.line(x,y-1,x-Math.round(3*Math.cos(a)),y-5,'dcf1dd');
}
map.ellipse(480,288,9,4,'6a9ba0');
map.ellipse(480,288,6,2,'c5eee4');
map.polygon([[475,287],[479,274],[480,268],[482,277],[485,287]],'8bcac7');
map.line(480,271,478,284,'ecf6e4');
map.rect(481,265,2,3,'d6f1e0');
for (const sign of [-1,1]) {
  for (let dx=1;dx<=15;dx++) {
    const y=274 - Math.round(7*Math.sin(dx/15*Math.PI)) + Math.round(dx*.7);
    map.rect(480+sign*dx,y,1,2,'ecf5df');
  }
}

// Bridge posts delimit the deck visually and leave all bridge cells traversable.
for (const y of [209,251]) {
  map.rect(640,y+1,144,2,'795f4d');
  map.rect(640,y,144,1,'edc593');
  for (let x=642;x<783;x+=16) {
    map.rect(x,y-2,3,5,'655646');
    map.rect(x,y-2,3,2,'d5b48b');
  }
}
for (const [c,r] of [[39,29],[40,29],[42,31],[43,31],[48,27],[52,31],[53,31]]) crate(c,r);

function boat(x,y,sail) {
  map.ellipse(x+2,y+3,14,5,'407f92');
  const hull=[[x-16,y-1],[x-10,y+5],[x+9,y+5],[x+16,y-1],[x+10,y-3],[x-9,y-3]];
  map.polygon(hull,ink);
  map.rect(x-9,y-1,19,4,'b78458');
  map.rect(x-11,y,23,1,'edc68e');
  map.rect(x,y-17,1,17,'705648');
  map.polygon([[x-1,y-17],[x-12,y-3],[x-1,y-5]],sail);
  map.polygon([[x+2,y-14],[x+9,y-4],[x+2,y-5]],'efe3c0');
}
boat(729,449,'d6876c'); boat(869,527,'dabb80'); boat(898,466,'a9c8bf');
for (const [x,y] of [[706,464],[778,464],[852,511]]) {
  map.ellipse(x,y,3,2,'655445');
  map.ellipse(x,y-2,3,2,'c9a47c');
  map.rect(x-1,y-2,2,1,'f2cea1');
}
map.line(706,464,718,451,'98836a');
map.line(852,511,861,525,'98836a');

// Woodland fills unused plots. Large trees occupy a wider patch of ground.
for (let r=1;r<34;r++) for (let c=1;c<58;c++) {
  const forest = c < 15 && r < 14;
  if (!clearGrass(c,r,1,1) || next() > (forest ? 0.51 : 0.065)) continue;
  const size=next()<.5 && clearGrass(c,r,2,2) ? 2 : 1;
  tree(c,r,size,size);
}
// The outer ring is impassable: hedge on land, open water along the river and sea.
for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
  if ((c===0 || r===0 || c===cols-1 || r===rows-1) && ground[r][c]!=='water') {
    tree(c,r);
  }
}
const blocked = ground.map((row,r) => row.map((g,c) => solid[r][c] || g==='water' ? '#' : '.').join(''));
await map.save('town');
await drawWalker(root,'robot');
const mask = new URL('../../examples/site/src/examples/camera/town-blocks.json',import.meta.url);
await writeFile(mask, JSON.stringify({columns:cols, rows, cell:32, blocked}, null, 2) + '\n');
