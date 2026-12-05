#!/usr/bin/env node
// Art and sounds for the example site's "컷신" example: a harbour at dawn that the camera tours from the lighthouse to
// the open sea. World 1280 × 384 (the view shows 640 × 384), every picture shown at 2×. Texture coordinates below.
// harbour.png 640 × 192: x 0–200 a lighthouse on a rock, lamp at (96, 40); x 200–440 the pier and harbour houses,
// berth x 300–420 in the water in front of the pier, the steamer's water line at y 168;
// x 440–640 open sea, horizon y 120, half-risen sun at (560, 110).
// ship.png two 64 × 32 cells (128 × 32): a steamer facing right, water line y 28, funnel top (24, 2); the cells bob.
// gull.png two 12 × 8 cells (24 × 8): a gull, wings up and down, centred at (6, 4).
// beam.png 64 × 24: the lighthouse beam, from the middle of its left edge (0, 12) spreading right and fading.
// Sounds, 22050 Hz mono 16-bit: horn.wav 1.4 s, a steamer horn of two low notes; bell.wav 1.0 s, one harbour bell.
import {rm, writeFile} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('cutscene');
for (const old of ['signal.wav', 'station.png']) await rm(`${root}${old}`, {force: true});

const harbour = image(root, 640, 192);
const next = random(8452);
const ink = '303541';
const sky = ['625780','75628c','8a6f97','a17e9d','ba8ba1','d499a1','e9a7a2','f3b6a3','f6c6aa','f9d2ac'];
function blendStops(stops, position) {
  const band=Math.min(stops.length-2,Math.floor(position)), t=position-band;
  return [0,2,4].map(i=>{
    const start=parseInt(stops[band].slice(i,i+2),16), end=parseInt(stops[band+1].slice(i,i+2),16);
    return Math.round(start+(end-start)*t);
  }).concat(255);
}
for (let y=0;y<120;y++) harbour.rect(0,y,640,1,blendStops(sky,Math.floor(y/2)*2*(sky.length-1)/119));
for (const [x, y, w, h] of [[-18,18,86,7],[60,27,45,4],[155,41,82,7],[242,29,60,5],[340,52,132,9],[488,25,90,6],[586,73,68,6],[12,82,97,7],[164,91,53,4]]) {
  harbour.polygon([[x,y+h],[x+5,y+h-3],[x+w*.2,y+h-3],[x+w*.27,y+1],[x+w*.45,y],[x+w*.56,y+3],[x+w*.77,y+2],[x+w*.85,y+h-2],[x+w,y+h]],'bf929f');
  harbour.rect(x+2,y+h,w-8,2,'edb4a7');
  harbour.rect(x+w-20,y+h+3,34,1,'e7b0a6');
}
harbour.ellipse(560,110,23,23,'ffcf9e');
harbour.ellipse(560,110,19,19,'ffe7ae');
harbour.rect(537,106,13,1,'f9c8a5');
harbour.rect(563,114,19,2,'ffd6a8');
for (const [profile, shade] of [
  [[[0,100],[45,88],[72,94],[107,84],[140,95],[198,88],[242,103],[291,96],[346,108],[385,104],[431,117],[474,118],[498,120]],'b79aa4'],
  [[[0,117],[48,103],[92,112],[138,104],[181,110],[208,105],[256,114],[299,112],[330,118],[366,118],[402,120]],'948999'],
]) harbour.polygon([...profile,[profile.at(-1)[0],121],[0,121]],shade);
const water = ['a799aa','8c90a6','7990a2','70889a','647f92','577789','4b6d83','44687e','3e6179'];
for (let y = 120; y < 192; y++) {
  harbour.rect(0,y,640,1,blendStops(water,(y-120)*(water.length-1)/71));
  const spread = Math.round(11+(y-120)*.72);
  for (let i=0; i<6; i++) {
    const x=560+Math.round((next()-next())*spread);
    harbour.rect(x,y,2+Math.floor(next()*11),1,['ffd4a3','e8b8a2','d0a3a5'][i%3]);
  }
}
for (let i=0;i<900;i++) {
  const x=Math.floor(next()*640), y=121+Math.floor(next()*71);
  harbour.rect(x,y,2+Math.floor(next()*(2+(y-120)/9)),1,i%5 ? 'c7bfd12a':'30394d35');
}

// Quay pilings reflect in the water beneath the landing.
for (let x=194;x<434;x+=18) {
  harbour.line(x,165,x+14,150,'414452');
  harbour.rect(x,148,5,17,'424650');
  harbour.rect(x+3,150,2,14,'78635d');
  for (let y=166;y<181;y+=3) harbour.rect(x+Math.floor(next()*3)-2,y,4,1,'4b536737');
}
harbour.rect(188,144,249,7,'514b50');
harbour.rect(188,144,249,2,'c29679');
for (let x=189;x<435;x+=11) harbour.rect(x,146,8,1,'907361');

function cottage(x, base, w, h, roof, trim) {
  const eave=base-h, peak=eave-Math.floor(w*.31);
  harbour.rect(x, eave, w, h, 'b5a18f');
  harbour.rect(x+w-7,eave,7,h,'867e80');
  harbour.rect(x+3,eave+5,2,h-5,'cdb59c');
  harbour.rect(x+w-10,peak-3,4,12,'847272');
  harbour.rect(x+w-11,peak-4,6,2,'605a64');
  harbour.polygon([[x-4,eave+2],[x+w*.37,peak],[x+w-4,peak+1],[x+w+3,eave+2]],ink);
  harbour.polygon([[x-1,eave],[x+w*.38,peak+2],[x+w-5,peak+3],[x+w+1,eave]],roof);
  for (let y=peak+5;y<eave;y+=4) {
    const left=Math.ceil(x+w*.37-(y-peak)*1.25), right=Math.floor(x+w-5+(y-peak)*.45);
    harbour.line(left,y,right,y,trim);
  }
  harbour.rect(x-2,eave+2,w+5,2,'5c5154');
  for (let px=x+5;px<x+w-8;px+=11) {
    harbour.rect(px,eave+7,6,8,'494d5c');
    harbour.rect(px+1,eave+8,2,5,'e1bc91');
    harbour.rect(px+4,eave+8,1,5,'9ea9a7');
    harbour.rect(px-1,eave+15,8,1,'806e66');
  }
  harbour.rect(x+Math.floor(w/2)-3,base-11,7,11,'665b59');
  harbour.rect(x+Math.floor(w/2)+1,base-8,1,5,'967662');
}
cottage(204,143,28,25,'9b7379','af8581');
cottage(230,143,43,33,'7b697e','978494');
cottage(282,143,37,23,'ad7869','c28b76');
cottage(325,143,28,31,'718080','98a09a');
harbour.rect(358,133,20,11,'7b665b');
for (const x of [360,369]) {
  harbour.rect(x,135,7,7,'b48b69');
  harbour.line(x,135,x+6,141,'826952');
}
// Hand-operated derrick, hook and hanging loop at the end of the pier.
harbour.rect(389,124,6,20,'575459');
harbour.rect(387,142,11,2,'453f48');
harbour.line(392,127,409,112,ink);
harbour.line(392,125,408,111,'b1987d');
harbour.line(392,116,409,111,'6d6871');
harbour.rect(391,114,2,15,'85776c');
harbour.line(409,112,409,130,'66616c');
harbour.line(409,130,412,128,'534e59');
for (const x of [192,277,382,427]) {
  harbour.rect(x,138,3,6,ink);
  harbour.rect(x-1,138,5,2,'8c7770');
}

const rockTop=[[0,118],[23,115],[41,119],[68,110],[101,113],[133,122],[148,122],[169,134],[192,138],[211,150],[224,154]];
harbour.polygon([...rockTop,[242,170],[213,174],[174,171],[147,179],[105,175],[65,184],[0,180]],'484952');
for (const [x,y,w,h] of [[-18,122,45,37],[16,124,44,40],[50,121,56,44],[95,123,41,38],[127,134,39,32],[162,142,39,22],[195,153,32,13]]) {
  harbour.polygon([[x,y],[x+w*.72,y-3],[x+w,y+5],[x+w*.62,y+h*.43],[x+w*.22,y+h],[x+3,y+h-2]],'68606a');
  harbour.polygon([[x,y],[x+w*.72,y-3],[x+w*.49,y+4],[x+w*.2,y+6]],'9b827c');
  harbour.line(x+6,y+h-5,x+w*.49,y+8,'7d6e73');
}
harbour.polygon([...rockTop,[215,155],[175,144],[146,135],[119,130],[80,126],[47,131],[20,126],[0,131]],'637568');
for (let i=0;i<220;i++) {
  const x=Math.floor(next()*210);
  const j=rockTop.findIndex(([px])=>px>x);
  if (j<1) continue;
  const [a,b]=rockTop[j-1], [c,d]=rockTop[j];
  const y=Math.floor(b+(d-b)*(x-a)/(c-a)+next()*3)-1;
  harbour.rect(x,y,1+Math.floor(next()*3),1,i%3?'ac9f7e':'839474');
}
// Layered rock ledges and a worn path across the headland.
for (let i=0;i<125;i++) {
  const x=Math.floor(next()*210);
  const j=rockTop.findIndex(([px])=>px>x);
  if(j<1) continue;
  const [a,b]=rockTop[j-1], [c,d]=rockTop[j];
  const top=b+(d-b)*(x-a)/(c-a), y=Math.round(top+6+next()*(22-x*.07));
  const w=1+Math.floor(next()*5);
  harbour.line(x,y,x+w,y-1,i%3?'81727a':'565363');
}
harbour.polygon([[55,124],[74,120],[90,117],[97,118],[84,121],[68,124],[56,126],[41,127]],'b2a188');
for(const x of [25,39,53,66]) {
  const y=123-Math.round((x-25)*.1);
  harbour.rect(x,y-5,2,6,'5c5b5c'); harbour.rect(x,y-6,2,1,'b1a28d');
  if(x<66) harbour.line(x+1,y-4,x+13,y-5,'877c72');
}
// The curved bands follow the taper of the lantern tower.
for (let y=49;y<118;y++) {
  const half=Math.floor(6+(y-49)*.067), band=(y>=66&&y<76)||(y>=92&&y<103);
  harbour.rect(96-half,y,half*2+1,1,ink);
  harbour.rect(97-half,y,half*2-1,1,band?'aa6862':'d9c2a6');
  harbour.rect(97-half,y,Math.floor(half*.63),1,band?'855664':'a79ca0');
  harbour.rect(96+half-3,y,3,1,band?'cd806b':'f2dab8');
}
for (const y of [59,84]) {
  harbour.rect(94,y,3,5,'56535b');
  harbour.point(96,y+1,'b6b7b2');
}
harbour.rect(92,108,6,10,'60555a');
harbour.rect(85,117,23,3,'817675');
harbour.rect(83,47,27,3,ink);
harbour.line(84,44,108,44,'77686c');
for (let x=84;x<=108;x+=4) harbour.rect(x,44,1,4,ink);
harbour.rect(88,34,17,12,ink);
harbour.rect(90,35,13,10,'f3b472');
harbour.rect(94,37,5,7,'fff3bf');
for (const x of [92,101]) harbour.rect(x,35,1,11,'79696a');
harbour.polygon([[85,34],[96,24],[108,34]],'865f66');
harbour.polygon([[96,24],[108,34],[98,32]],'cf8773');
harbour.rect(85,33,23,2,ink);
harbour.rect(96,21,1,4,ink);
for (let i=0;i<65;i++) {
  const x=Math.floor(next()*235), y=181-Math.floor(x*.04)+Math.floor(next()*4);
  harbour.rect(x,y,1+Math.floor(next()*6),1,'a2a6a7');
}
await harbour.save('harbour');

const ship=image(root,128,32);
for (const pose of [0,1]) {
  const x=64*pose, y=-pose;
  const rect=(a,b,w,h,c)=>ship.rect(x+a,y+b,w,h,c);
  const poly=(points,c)=>ship.polygon(points.map(([a,b])=>[x+a,y+b]),c);
  const line=(a,b,c,d,col)=>ship.line(x+a,y+b,x+c,y+d,col);
  rect(20,2,8,12,ink); rect(21,4,6,8,'ca8064'); rect(25,4,2,8,'e5a477'); rect(21,7,6,2,'aa5c52');
  rect(19,2,10,2,ink); rect(20,2,7,1,'8e8581');
  rect(45,3,1,18,'5e5352'); poly([[46,3],[53,4],[46,6]],'bf6462');
  line(45,6,59,19,'948982'); line(45,7,35,14,'8c8280');
  rect(8,14,41,7,'e3d3b7'); rect(9,13,36,2,'756567');
  rect(30,9,13,6,'c5b49f'); rect(29,8,16,2,ink);
  for (const a of [32,36,40]) rect(a,10,2,3,'537281');
  for (let a=11;a<47;a+=6) {rect(a,16,3,3,'49616b');rect(a,16,1,1,'a0c0be');}
  for (let a=4;a<62;a+=5) rect(a,18,1,3,'706460');
  line(4,18,10,18,'c7af8c'); line(48,18,60,18,'c7af8c');
  poly([[2,20],[48,20],[61,18],[56,26],[49,29],[11,29],[5,26]],ink);
  poly([[5,22],[46,22],[58,20],[55,24],[12,26],[8,25]],'5a6c73');
  poly([[10,26],[51,25],[55,24],[49,28],[14,28]],'b76955');
  for (const a of [14,21,28,35,42]) rect(a,23,2,1,'e5c793');
  rect(14,28,34,1,'819498');
  line(6,28,12,29,'a3b7bd'); line(47,29,55,27,'c5cbc4');
}
await ship.save('ship');

const gull=image(root,24,8);
for (const pose of [0,1]) {
  const x=12*pose, wing=pose?7:0;
  gull.line(x+2,wing,x+6,4,'766e82'); gull.line(x+3,wing,x+7,4,'f8e9d5');
  gull.line(x+5,4,x+9,pose?6:1,'c8bec4');
  gull.line(x,4,x+4,5,'847e8c'); gull.rect(x+3,4,6,2,'efe4d7');
  gull.rect(x+8,3,2,2,'faf1e2'); gull.point(x+10,4,'dfa56c'); gull.point(x+8,5,'947f84');
}
await gull.save('gull');
const beam=image(root,64,24);
for (let x=0;x<64;x++) {
  const spread=1+x*10/63;
  for (let y=Math.ceil(12-spread);y<=Math.floor(12+spread);y++) {
    const alpha=Math.round((1-x/64)**1.3 * (0.34+0.66*(1-Math.abs(y-12)/spread))*170);
    beam.point(x,y,[255,232,158,alpha]);
  }
}
await beam.save('beam');
const RATE = 22050;
async function wav(name, seconds, sample) {
  const length = Math.round(seconds * RATE), wave = Buffer.alloc(44 + 2 * length);
  wave.write('RIFF', 0); wave.writeUInt32LE(wave.length - 8, 4); wave.write('WAVEfmt ', 8);
  wave.writeUInt32LE(16, 16); wave.writeUInt16LE(1, 20); wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(RATE, 24); wave.writeUInt32LE(RATE * 2, 28); wave.writeUInt16LE(2, 32); wave.writeUInt16LE(16, 34);
  wave.write('data', 36); wave.writeUInt32LE(length * 2, 40);
  for (let i = 0; i < length; i++) {
    const fade = Math.min(1, i / (0.02 * RATE), (length - 1 - i) / (0.05 * RATE));
    wave.writeInt16LE(Math.round(32767 * Math.max(-0.6, Math.min(0.6, fade * sample(i / RATE)))), 44 + i * 2);
  }
  await writeFile(root + name + '.wav', wave);
}
const tone = (frequency, t) => Math.sin(2 * Math.PI * frequency * t);
// The horn: two low notes a fifth apart, swelling and fading.
await wav('horn', 1.4, t => 0.32 * Math.min(1, t / 0.15) * Math.min(1, (1.4 - t) / 0.4)
  * (tone(98, t) + 0.6 * tone(147, t) + 0.25 * tone(196, t) + 0.15 * tone(294, t)));
// The bell: one strike, its partials dying away at different rates.
await wav('bell', 1.0, t => 0.4 * (Math.exp(-3 * t) * tone(660, t) + 0.5 * Math.exp(-4.5 * t) * tone(1590, t)
  + 0.3 * Math.exp(-6 * t) * tone(2340, t) + 0.2 * Math.exp(-2 * t) * tone(330, t)));
