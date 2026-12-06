#!/usr/bin/env node
// Art for the example site's "관절" example: a machine workshop seen from the side. World 640 × 384, every picture
// shown at 2×. workshop.png 320 × 192 background: the top 8 texels are a beam, the bottom 16 a workbench floor and the
// outer 8 on each side pegboard walls; the example cuts those bands out as the boundary bodies.
// anchor.png 16 × 16 bolt plate (pivot at the center). weight.png 20 × 20, hook (10, 2). plank.png 64 × 8 seesaw.
// gear-big.png 32 × 32 (12 teeth) and gear-small.png 20 × 20 (8 teeth), centered. pulley.png 24 × 24 wheel.
// rail.png 24 × 96 elevator rail, cab.png 32 × 16 elevator cab. chain.png 4 × 8 one link, repeated along ropes;
// spring.png 8 × 32 coil, stretched along springs. sign.png 32 × 20 hanging sign, hooks (4, 0) and (28, 0).
// Sprites are centered on their entity; the plank's axle hole is at (32, 4) and the cab's rope eye at (16, 0). The
// background keeps bare wall where the example places the devices' bolts, axles, rail, and pulley.
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('joints');
for (const old of ['load', 'room']) await rm(`${root}${old}.png`, {force: true});

const next=random(5159), ink='27313b';
const room=image(root,320,192);
for (let y=0; y<176; y++) for (let x=0; x<320; x++) {
  const light=Math.max(0,1-Math.hypot((x-124)/176,(y-38)/154));
  room.point(x,y,[82+Math.round(31*light),68+Math.round(24*light),67+Math.round(10*light),255]);
}
for (let y=12,row=0; y<170; y+=12,row++) {
  room.rect(0,y,320,1,[45,43,49,65]);
  for (let x=row%2*18; x<320; x+=36) room.rect(x,y,1,12,[45,43,49,54]);
}
for (let i=0; i<720; i++) room.rect(Math.floor(next()*320),9+Math.floor(next()*165),1+Math.floor(next()*4),1,[222,174,122,21]);
// Enamel task lights graze the brickwork above the mechanism bays.
for (const x of [54,221]) {
  for (let y=17; y<65; y++) {
    const spread=Math.floor((y-15)*.50);
    room.rect(x-spread,y,spread*2+1,1,[250,196,112,Math.round(28*(65-y)/48)]);
  }
  room.rect(x-1,6,2,6,'524a45');
  room.polygon([[x-2,11],[x+2,11],[x+6,15],[x+6,17],[x-6,17],[x-6,15]],'435451');
  room.rect(x-4,16,9,1,'f4d495');
}
// The tool boards start at y 41, below the pendulum's bolt plate (16 × 16 around (44, 32)).
for (const x of [10,277]) {
  room.rect(x,41,33,106,'3f393b');
  room.rect(x+1,42,31,101,'816949');
  room.rect(x+2,43,29,97,'6e5b47');
  for (let y=45; y<139; y+=4) for (let dx=4; dx<30; dx+=4) room.point(x+dx,y,'423e3d');
  // Spanners with an open jaw, a claw hammer and a saw on each tool board.
  for (const [dx,y] of [[7,52],[21,86]]) {
    room.rect(x+dx-3,y,2,5,'929b94');
    room.rect(x+dx+2,y,2,5,'929b94');
    room.rect(x+dx-2,y+4,5,3,'a3a698');
    room.line(x+dx,y+6,x+dx-1,y+17,'a3a698');
    room.line(x+dx+1,y+6,x+dx,y+17,'727f7f');
    room.ellipse(x+dx-1,y+18,2,2,'929b94');
    room.point(x+dx-1,y+18,'524c45');
  }
  room.line(x+23,57,x+19,73,'bc9061');
  room.line(x+24,57,x+20,73,'8e6950');
  room.polygon([[x+17,54],[x+21,52],[x+29,55],[x+28,58],[x+22,57],[x+17,59]],'9aa397');
  room.polygon([[x+6,98],[x+11,94],[x+14,98],[x+8,116],[x+5,119]],'9b9c8e');
  room.rect(x+8,92,6,5,'b08a5c');
  room.rect(x+10,93,3,2,'54493f');
  room.rect(x+4,129,24,3,'a5865c');
  for (let dx=7; dx<28; dx+=5) {
    room.rect(x+dx,120+(dx%3),2,10,'8d9997');
    room.rect(x+dx-1,124,4,5,'ac7750');
  }
  room.rect(x-1,144,35,3,'a17b54');
}
// A small vise bolted to one end of the bench and an oilcan at the other.
room.rect(15,173,15,3,'4e5050');
room.rect(18,168,10,5,'637675');
room.rect(15,164,5,6,'536968');
room.rect(23,163,6,7,'536968');
room.rect(15,163,5,2,'9baba0');
room.rect(23,162,7,2,'a4b1a1');
room.line(28,169,34,169,'9a9e90');
room.rect(33,167,1,5,'b3ae97');
room.ellipse(295,171,5,4,'8c6d4e');
room.rect(290,170,10,5,'947652');
room.line(291,170,286,162,'b59569');
room.rect(294,165,2,4,'afa184');
room.line(299,168,303,168,'aaa48a');
room.line(303,168,303,172,'aaa48a');
room.line(303,172,299,172,'aaa48a');
for (const x of [0,312]) {
  room.rect(x,0,8,192,'4f4542');
  room.rect(x+1,0,3,192,'846e52');
  for (let y=11; y<174; y+=5) room.point(x+3,y,'4f4941');
}
room.rect(0,0,320,8,'423d40');
room.rect(0,1,320,4,'997852');
room.rect(0,2,320,1,'b18b5e');
for (let x=9; x<320; x+=39) {
  room.rect(x,0,5,7,'5e5c58');
  room.point(x+2,3,'baaf8c');
}
room.rect(0,176,320,16,'53423d');
room.rect(0,176,320,2,'bd9567');
room.rect(0,178,320,4,'977253');
room.rect(0,184,320,5,'89664e');
for (let i=0; i<90; i++) {
  const y=179+Math.floor(next()*12);
  room.rect(Math.floor(next()*320),y,3+Math.floor(next()*10),1,y%2 ? '765a47':'9f7854');
}
await room.save('workshop');
const anchor=image(root,16,16);
anchor.polygon([[3,0],[13,0],[16,3],[16,13],[13,16],[3,16],[0,13],[0,3]],ink);
anchor.polygon([[3,1],[12,1],[15,4],[15,12],[12,15],[3,15],[1,12],[1,3]],'869392');
for (const x of [3,12]) for (const y of [3,12]) anchor.point(x,y,'d0c7a6');
anchor.ellipse(8,8,5,5,'4c6168');
anchor.polygon([[5,6],[7,4],[10,5],[12,8],[10,11],[7,12],[4,9]],'c0ac7c');
anchor.ellipse(8,8,2,2,'657278');
anchor.point(7,7,'e3cf9c');
await anchor.save('anchor');
const weight=image(root,20,20);
for (let y=0; y<6; y++) for (let x=6; x<15; x++) {
  const r=Math.hypot((x-10)/1.2,y-2.4);
  if (r>=1.6 && r<=3.0) weight.point(x,y,x<10 ? 'adb8b2':'65777d');
}
for (let y=3; y<=19; y++) for (let x=2; x<=18; x++) {
  const dx=x-10,dy=y-11,r=Math.hypot(dx,dy);
  if (r<=8) weight.point(x,y,r>7 ? ink : dx+dy<-4 ? '83989b' : dx+dy>4 ? '425760':'607780');
}
weight.rect(7,4,7,2,'a7ada1');
weight.ellipse(6,9,1,2,'bdc7b9');
await weight.save('weight');
const plank=image(root,64,8);
plank.rect(0,0,64,8,ink);
plank.rect(1,1,62,5,'c08d5c');
plank.rect(1,1,62,1,'e0b47c');
for (const [x,w] of [[4,10],[19,4],[40,9],[52,7]]) plank.rect(x,3,w,1,'a27553');
for (const x of [1,60]) {
  plank.rect(x,0,3,8,'67777b');
  plank.point(x+1,2,'c2c1a5');
}
plank.ellipse(32,4,3,3,'836b4f');
plank.ellipse(32,4,2,2,'d1b277');
plank.point(32,4,ink);
await plank.save('plank');

// Evaluate tooth flanks and spokes at pixel centers. The hub hole and spoke gaps
// remain transparent through a full rotation, so the fixed axle is visible.
async function gear(name,size,teeth,spokes) {
  const art=image(root,size,size), radius=size/2;
  for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
    const dx=x+.5-radius, dy=y+.5-radius, r=Math.hypot(dx,dy);
    const angle=Math.atan2(dy,dx), toothWave=Math.cos(teeth*(angle+Math.PI/2));
    const tooth=Math.max(0,Math.min(1,(toothWave+.35)*1.55));
    const limit=radius*(.80+.20*tooth);
    const spoke=r*Math.abs(Math.sin(spokes*(angle+.30)/2))*2/spokes;
    if (r>limit || r<radius*.13 || (r>radius*.29 && r<radius*.60 && spoke>radius*.099)) continue;
    const bevel=dx+dy<0 ? 'f2d68a':'8e663d';
    let c=dx+dy < -radius*.23 ? 'ddba6b':'c19550';
    if (r>limit-1 || Math.abs(r-radius*.60)<.7 || Math.abs(r-radius*.28)<.6) c=bevel;
    if (r<radius*.18 || (r>limit-.65 && dx+dy>0)) c='655445';
    art.point(x,y,c);
  }
  await art.save(name);
}
await gear('gear-big',32,12,5);
await gear('gear-small',20,8,4);
const pulley=image(root,24,24);
for (let y=0; y<24; y++) for (let x=0; x<24; x++) {
  const dx=x-11.5,dy=y-11.5,r=Math.hypot(dx,dy), a=Math.atan2(dy,dx);
  if (r>12 || r<1.6 || (r>3.5 && r<7 && Math.abs(Math.sin(a*2+.4))*r>2.5)) continue;
  pulley.point(x,y,r>11 ? ink : r>9.5 ? 'b6c4bf' : r>8.2 ? '536776' : r<3.7 ? 'd6b774' : '80959a');
}
await pulley.save('pulley');
const rail=image(root,24,96);
for (let y=4; y<96; y+=14) {
  rail.rect(1,y,22,4,ink);
  rail.rect(2,y,20,2,'859094');
  rail.line(4,y+4,19,y+13,'52656d');
}
for (const x of [1,19]) {
  rail.rect(x,0,4,96,ink);
  rail.rect(x+1,0,2,96,'889da1');
  rail.rect(x+1,0,1,96,'c0c9bc');
  for (let y=5; y<96; y+=14) rail.point(x+2,y,'635f55');
}
await rail.save('rail');
const cab=image(root,32,16);
cab.line(15,1,16,0,'e6c690');
cab.line(16,0,18,2,'b18d60');
cab.line(15,1,15,3,'90a3a4');
cab.line(16,2,2,8,'7d9196');
cab.line(17,2,29,8,'7d9196');
cab.rect(0,7,32,9,ink);
cab.rect(1,8,30,6,'51808d');
cab.rect(1,7,30,2,'a2b7b1');
for (const x of [3,10,20,27]) {
  cab.rect(x,9,2,6,'709ca2');
  cab.point(x,10,'c7caba');
}
await cab.save('cab');
const chain=image(root,4,8);
chain.rect(1,0,2,1,'e0d3af');
chain.rect(0,1,1,5,'b8c2b5');
chain.rect(3,1,1,5,'677b82');
chain.rect(1,6,2,1,'95a5a1');
chain.point(2,7,'b8c2b5');
await chain.save('chain');
const spring=image(root,8,32);
spring.rect(3,0,2,3,'b2c0b9');
for (let y=2; y<28; y+=5) {
  spring.line(6,y,1,y+3,'637780');
  spring.line(1,y+3,6,y+5,'bdc8bb');
  spring.line(1,y+4,6,y+6,'8c9c9e');
}
spring.rect(3,29,2,3,'b2c0b9');
await spring.save('spring');
const sign=image(root,32,20);
for (const x of [4,28]) {
  sign.rect(x-1,0,3,5,'a39a7d');
  sign.point(x,1,ink);
}
sign.polygon([[2,4],[30,4],[32,6],[32,17],[29,20],[3,20],[0,17],[0,6]],ink);
sign.rect(2,5,28,12,'b18a58');
sign.rect(3,6,26,10,'536a69');
sign.rect(3,17,26,1,'947451');
for (const [x,y] of [[3,6],[28,6],[3,15],[28,15]]) sign.point(x,y,'ebcf8b');
sign.line(11,15,21,8,'e6c77f');
sign.line(11,14,20,8,'c7a067');
sign.polygon([[16,7],[18,6],[23,9],[22,12],[19,11],[18,9],[16,9]],'f1d99e');
await sign.save('sign');
