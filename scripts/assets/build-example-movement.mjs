#!/usr/bin/env node
// Art for the example site's "캐릭터 이동" example: a construction site at dusk, seen from the side. World 800 × 480.
// robot.png is the Engine Playground robot, copied as is. Every other picture is shown at 2×:
// site.png 400 × 240 background. block.png 48 × 48 nine-slice (top 8, sides and bottom 4) for ground, steps, ramps.
// beam.png 48 × 8 moving platform; hook.png 16 × 32, hook tip (8, 31). conveyor.png four 48 × 8 cells, belt moving
// right. spring.png two 16 × 16 cells (0 resting, 1 released), base on row 15. fan.png four 24 × 16 cells. wind.png
// 8 × 8 particle. cone.png 8 × 12. crate.png 14 × 14, the two crates riding the conveyor.
// site.png: dusk sky, distant city, a tower crane on the right, and steelwork; the bottom 20 rows are dark ground
// shadow. Sprites and sheet cells are centered on their entity unless noted above. robot.png is 128 × 40: four
// 32 × 40 cells shown at 40 × 50 (1.25×).
import {copyFile, rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('movement');
await copyFile(fileURLToPath(new URL('../../examples/starter-runtime/public/playground/robot.png', import.meta.url)), root + 'robot.png');
for (const old of ['sky', 'ground', 'platform']) await rm(`${root}${old}.png`, {force: true});

const next = random(2117);
const ink = '29343e';
const site = image(root,400,240);
for (let y=0; y<240; y++) {
  const t = Math.min(1,y/148);
  site.rect(0,y,400,1,[Math.round(106+136*t),Math.round(115+73*t),Math.round(153-18*t),255]);
}
site.ellipse(81,98,18,18,'f7cb94');
site.ellipse(81,98,15,15,'ffdaa0');
for (const [x,y,w] of [[24,38,60],[102,63,43],[191,26,78],[248,72,52],[352,43,36],[8,94,38]]) {
  site.ellipse(x+Math.floor(w/2),y,Math.floor(w/2),3,'b89aaa');
  site.ellipse(x+Math.floor(w*.45),y-2,Math.floor(w*.27),4,'c2a2ad');
  site.rect(x-3,y+1,w+5,2,'d6adaa');
  site.rect(x+9,y+3,w-13,1,'edbcb1');
}
for (const [base,lo,range,face,side,window] of [
  [158,11,31,'b2979a','aa9199','c5a6a1'],
  [190,26,50,'8b8291','80798a','b4a19e'],
  [222,28,54,'686c7e','5d6476','92838b'],
]) {
  let x = -5;
  while (x<400) {
    const w = 9+Math.floor(next()*17), top = base-lo-Math.floor(next()*range);
    site.rect(x,top,w,240-top,face);
    site.rect(x+w-4,top,4,240-top,side);
    site.rect(x+3,top-3,w-7,3,side);
    if (next() > .66) site.rect(x+4,top-9,1,7,side);
    for (let wy=top+4; wy<base; wy+=5) for (let wx=x+2; wx<x+w-5; wx+=4) {
      if (next()>.29) site.rect(wx,wy,2,2,window);
    }
    x += w+1+Math.floor(next()*5);
  }
}
// A rooftop water tank breaks the distant city's flat roofline.
site.rect(40,154,27,60,'797789');
site.rect(61,154,6,60,'706f80');
for (let y=159; y<214; y+=6) for (let x=43; x<60; x+=6) site.rect(x,y,2,3,'998c95');
for (const x of [48,57]) site.rect(x,143,2,12,'827d8b');
site.line(48,145,58,153,'827d8b');
site.line(48,153,58,145,'827d8b');
site.rect(46,133,15,12,'98909a');
site.rect(46,135,3,9,'ada0a2');
site.rect(46,137,15,1,'827f8b');
site.rect(46,143,15,2,'827f8b');
site.polygon([[44,133],[54,128],[63,133],[61,135],[46,135]],'877f8b');
// Tower crane with a counterweight, lattice jib, operator's cab and distant hoist.
const crane = '655e71', glint = 'a18a91';
for (const x of [307,315]) site.rect(x,37,2,162,crane);
for (let y=48; y<198; y+=11) {
  site.line(308,y,315,y+10,crane);
  site.line(308,y+10,315,y,crane);
  site.rect(307,y,10,1,glint);
}
site.rect(208,40,144,2,crane);
site.rect(220,34,132,2,crane);
for (let x=216; x<349; x+=8) {
  site.line(x,40,x+5,35,crane);
  site.line(x+5,35,x+8,40,crane);
}
site.line(210,40,221,34,crane);
site.line(223,34,311,13,crane);
site.line(311,13,346,34,crane);
site.rect(310,13,2,22,crane);
site.rect(311,9,1,5,crane);
site.polygon([[312,9],[321,10],[323,12],[319,12],[312,11]],'cc9b87');
site.rect(339,35,12,12,crane);
site.rect(340,36,9,3,glint);
site.rect(300,41,9,9,crane);
site.rect(301,42,5,4,'c9a59c');
site.rect(236,42,4,3,crane);
site.rect(237,45,1,39,glint);
site.line(237,84,240,86,crane);
site.line(240,86,242,83,crane);
// Steelwork of two unfinished buildings. The muted cross braces stay behind the playable surfaces.
for (const [left,top,bays] of [[-9,142,4],[258,136,5]]) {
  for (let bay=0; bay<bays; bay++) {
    const x=left+bay*22;
    site.rect(x,top-4,2,224-top,'635f6f');
    for (let y=top; y<217; y+=18) {
      site.rect(x,y,22,2,'777283');
      site.line(x+2,y+2,x+21,y+17,'7d7483');
      site.line(x+2,y+17,x+21,y+2,'7d7483');
    }
  }
}
site.rect(0,220,400,20,'454956');
for (let i=0; i<160; i++) site.rect(Math.floor(next()*400),221+Math.floor(next()*18),2+Math.floor(next()*5),1,'50525b');
await site.save('site');

const block = image(root,48,48);
block.rect(0,0,48,48,ink);
block.rect(1,2,46,44,'947358');
block.rect(3,8,42,36,'a68662');
block.rect(1,0,46,8,'a8a89a');
block.rect(0,0,48,2,'e0d7b8');
block.rect(0,6,48,2,'736d64');
for (let i=0; i<100; i++) {
  const x=2+Math.floor(next()*43), y=9+Math.floor(next()*34);
  block.rect(x,y,1+Math.floor(next()*2),1,next()>.48 ? '957752' : 'b6956e');
}
for (let x=2; x<47; x+=4) block.rect(x,2+Math.floor(next()*3),2,1,'c6c4ad');
for (let y=10; y<45; y+=6) block.rect(1,y,2,2,'b69b71');
block.rect(1,45,46,1,'7f6753');
await block.save('block');
const beam = image(root,48,8);
beam.rect(0,0,48,2,'e0b48b');
beam.rect(1,2,46,4,'945b49');
beam.rect(2,2,44,1,'744d46');
beam.rect(0,6,48,2,ink);
beam.rect(1,6,46,1,'c98361');
for (const x of [2,22,44]) beam.rect(x,3,2,2,'c99c78');
await beam.save('beam');
const hook = image(root,16,32);
for (const x of [5,9]) {
  hook.rect(x,0,2,17,ink);
  for (let y=0; y<17; y+=3) hook.point(x,y,'a9acaa');
}
hook.polygon([[3,15],[12,15],[13,20],[9,23],[6,23],[2,19]],ink);
hook.rect(4,16,7,4,'c9944f');
hook.ellipse(7,18,2,2,'e6ba65');
hook.point(7,18,ink);
hook.polygon([[6,22],[9,22],[8,26],[8,28],[11,28],[13,25],[14,28],[12,31],[8,32],[5,30],[5,26]],ink);
hook.line(6,27,6,29,'b3bac0');
hook.line(7,30,10,30,'a7adb0');
await hook.save('hook');
const conveyor = image(root,192,8);
for (let f=0; f<4; f++) {
  const x=f*48;
  conveyor.rect(x,0,48,8,ink);
  conveyor.rect(x+1,3,46,4,'687884');
  for (let dx=0; dx<48; dx++) {
    const phase=(dx+8-2*f)%8;
    conveyor.rect(x+dx,0,1,1,phase<3 ? 'edc37c' : '8a918c');
    conveyor.rect(x+dx,1,1,1,phase===2 ? 'bd945d' : '576b73');
  }
  for (let dx=4; dx<48; dx+=8) {
    conveyor.ellipse(x+dx,5,2,2,'374955');
    conveyor.ellipse(x+dx,5,1,1,'aab6b0');
    conveyor.point(x+dx+(f%2),4,'d4d2b9');
  }
}
await conveyor.save('conveyor');
const spring = image(root,32,16);
for (const x of [0,16]) {
  const y=x ? 2 : 10;
  spring.rect(x+1,14,14,2,ink);
  spring.rect(x+2,14,12,1,'a6afaa');
  const coil = [[x+4,y+4],[x+11,y+5],[x+4,Math.round((y+19)/2)],[x+11,13],[x+5,14]];
  for (let i=1; i<coil.length; i++) spring.line(...coil[i-1],...coil[i], 'e7c16d');
  spring.rect(x,y,16,4,ink);
  spring.rect(x+1,y,14,2,'df994c');
  for (let dx=2; dx<14; dx+=4) spring.rect(x+dx,y,2,1,'fff0ad');
}
await spring.save('spring');
const fan = image(root,96,16);
for (let f=0; f<4; f++) {
  const x=f*24;
  fan.rect(x,2,24,14,ink);
  fan.rect(x+1,3,22,11,'668694');
  fan.rect(x+3,4,18,9,'344d5a');
  for (let blade=0; blade<3; blade++) {
    const angle=blade*2*Math.PI/3+f*Math.PI/6;
    const radial=(r,a)=>[x+12+r*Math.cos(a),8+r*.55*Math.sin(a)];
    fan.polygon([radial(1,angle),radial(8,angle-.4),radial(8,angle+.26),radial(4,angle+.8)],blade===0 ? 'c1d4cb' : '8eaea9');
  }
  fan.ellipse(x+12,8,2,2,'d6af67');
  for (const dx of [2,21]) fan.rect(x+dx,13,1,1,'c6c7ae');
  fan.rect(x+2,1,20,2,'a6bab8');
  for (let dx=3; dx<22; dx+=4) fan.rect(x+dx,1,2,1,'4c6877');
}
await fan.save('fan');
const wind=image(root,8,8);
for (let y=0; y<8; y++) wind.rect(3,y,y>3 ? 3 : 2,1,[219,244,240,20+y*24]);
await wind.save('wind');
const cone=image(root,8,12);
cone.polygon([[3,0],[5,0],[7,10],[1,10]],ink);
cone.polygon([[3,1],[5,1],[6,9],[2,9]],'e7864a');
cone.rect(3,5,2,2,'ffe3ae');
cone.rect(0,10,8,2,ink);
cone.rect(1,10,6,1,'d79c63');
await cone.save('cone');
const crate=image(root,14,14);
crate.rect(0,0,14,14,ink);
crate.rect(1,1,12,12,'be8c58');
for (const x of [4,9]) crate.rect(x,2,1,10,'946545');
crate.line(2,10,11,2,'805d45');
crate.line(2,11,11,3,'e0b578');
for (const y of [1,11]) {
  crate.rect(1,y,12,2,'deb07a');
  for (const x of [2,11]) crate.point(x,y+1,'735641');
}
await crate.save('crate');
