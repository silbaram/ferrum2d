#!/usr/bin/env node
// Art for the example site's "광선과 영역 찾기" example: a museum vault at night, seen from above. World 640 × 384,
// every picture shown at 2×. vault.png 320 × 192 background; its outer 8 texels are the walls, which the example cuts
// out as wall bodies. exhibits.png five 24 × 24 cells, centered: 0 jar, 1 marble bust, 2 gem on a cushion, 3 knight's
// helmet, 4 golden idol; 0, 2, 3 and 4 fit a radius-10 circle, 1 a centered 16 × 20 box (the colliders' shapes).
// column.png 24 × 24 round column. crate.png 24 × 16 storage crate. alarm.png 36 × 36 floor alarm pad (a sensor).
// drone.png two 16 × 16 cells (1 = lens lit), its center is where the queries start. hit.png two 8 × 8 spark cells.
// The vault floor is dark checkered marble with pools of light under three ceiling lamps. Every sprite is centered.
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('physics-queries');
for (const old of ['block', 'disk', 'floor', 'pillar']) await rm(`${root}${old}.png`, {force: true});

const next = random(1404), ink = '242e3c';
const vault=image(root,320,192);
const pools=[[68,43,63,35],[163,36,69,39],[239,137,65,36]];
for (let y=0; y<192; y++) for (let x=0; x<320; x++) {
  const col=Math.floor((x-8)/24), row=Math.floor((y-8)/24);
  const u=(x-8+24)%24, v=(y-8+24)%24;
  const base=(col+row)%2 ? [53,64,76] : [60,72,81];
  const seam=u===0 || v===0 ? -12 : (u===1 && v>1 || v===1 && u>1) ? 4 : 0;
  const glow=Math.max(0,...pools.map(([cx,cy,rx,ry])=>1-((x-cx)/rx)**2-((y-cy)/ry)**2));
  vault.point(x,y,[base[0]+seam+Math.round(glow*24),base[1]+seam+Math.round(glow*20),base[2]+seam+Math.round(glow*12),255]);
}
for (let y=8; y<184; y+=24) for (let x=8; x<312; x+=24) {
  const dx=3+Math.floor(next()*8), dy=4+Math.floor(next()*9);
  vault.line(x+dx,y+dy,x+dx+5,y+dy-2,[162,180,179,44]);
  vault.line(x+dx+5,y+dy-2,x+dx+9,y+dy-2,[162,180,179,35]);
  vault.line(x+dx+9,y+dy-2,x+dx+12,y+dy-4,[162,180,179,31]);
}
for (const [x,y,w,h] of [[8,8,304,2],[8,182,304,2],[8,8,2,176],[310,8,2,176]]) vault.rect(x,y,w,h,'816e57');
// Paired brass fillets follow the vault perimeter, with stepped corners.
for (const y of [13,178]) vault.line(21,y,298,y,'746f64');
for (const x of [13,306]) vault.line(x,21,x,170,'746f64');
for (const [x,y,dx,dy] of [[13,21,1,-1],[306,21,-1,-1],[13,170,1,1],[306,170,-1,1]]) {
  vault.line(x,y,x+8*dx,y+8*dy,'92816b');
}
for (const y of [0,184]) {
  vault.rect(0,y,320,8,ink);
  for (let x=1; x<320; x+=20) {
    vault.rect(x,y+1,19,5,'536575');
    vault.rect(x,y+1,19,1,'869299');
    vault.rect(x+3,y+3,13,1,'627888');
    vault.rect(x+8,y+4,3,1,'947e60');
  }
}
for (const x of [0,312]) {
  vault.rect(x,0,8,192,ink);
  for (let y=1; y<192; y+=20) {
    vault.rect(x+1,y,6,19,'526473');
    vault.rect(x+1,y,1,19,'859398');
    vault.rect(x+3,y+4,1,10,'657c89');
    vault.point(x+5,y+9,'b8996c');
  }
}
for (const [x,y] of [[8,8],[300,8],[8,172],[300,172]]) {
  vault.line(x,y+5,x+5,y,'af926b');
  vault.line(x+5,y+10,x+10,y+5,'af926b');
  vault.line(x,y+5,x+5,y+10,'8f795f');
  vault.line(x+5,y,x+10,y+5,'8f795f');
  vault.ellipse(x+5,y+5,2,2,'967e61');
}
for (const x of [64,159,239]) {
  vault.rect(x-5,3,11,4,ink);
  vault.rect(x-4,3,9,1,'af9875');
  vault.rect(x-3,5,7,2,'cbba92');
  vault.rect(x-2,7,5,1,'f2deaf');
}
await vault.save('vault');

// Each silhouette is drawn on its own grid. The same circle/box bounds as the query
// example clip only the extreme corners where its radius meets the pixel grid.
const exhibits=image(root,120,24);
function icon(cell,rows,colors) {
  const width=Math.max(...rows.map(row=>row.length));
  const left=Math.floor((24-width)/2), top=Math.floor((24-rows.length)/2);
  rows.forEach((row,j)=>Array.from(row).forEach((symbol,i)=>{
    const x=left+i,y=top+j;
    if (colors[symbol] && (cell===1 || Math.hypot(x-12,y-12)<=10)) exhibits.point(cell*24+x,y,colors[symbol]);
  }));
}
// Two-handled painted amphora, with a rolled rim, glazed belly and narrow foot.
icon(0,[
  '.....oooooo.....','....oahhhhao....','.....oaabbo.....','..oooohhaaoooo..',
  '.oahhohaaaoahao.','.oa.ohhhhaao.ao.','.oa.ohhhaabo.ao.','..oohhhhaabboo..',
  '...ohhhhaabbbo..','...oawwwwwwwbo..','...oabwbwbwbbo..','....ohaaaabbo...',
  '....ohhaabbbo...','.....ohaabbo....','......oaabo.....','......oaabo.....','.....oahhabo....',
],{o:ink,a:'c18157',h:'e6a76c',b:'935947',w:'f0cd91'});
// Sculpted profile, hair curls and a folded toga on a square plinth.
icon(1,[
  '.....ooooooo....','....oslllmmmo...','...oslmmlmlmmo..','...olhlllmmddo..',
  '...olhhhlmdmdo..','...olhlmmdmdo...','..olhhlhdmdo....','...olhlhmmo.....',
  '....olhlmmo.....','.....ollmmdo....','......olmmdo....','....oolllmdoo...',
  '..oolhhhllmmdoo.','.olhllhhllmmdmdo','olhllhllmmdmmddo','olllhllmmdmmdddo',
  '.ooolllmmmmoooo.','....olllmmmo....','..olhhllllmmmo..','..oooooooooooo..',
],{o:ink,s:'adbaa9',l:'ced1bd',m:'a1ada8',h:'ebe6ca',d:'798a92'});
// A faceted turquoise resting on velvet, with gold embroidery at the cushion corners.
icon(2,[
  '.......oooo.......','.....ootlltoo.....','....otlhhllmmo....','...otthllmmmdmo...',
  '...ohhhllmmmdmo...','....ohhlmmmdmo....','..oo.ohtmmdmo.oo..','.oppo.ottmmo.oppo.',
  'oprrrpotmoo.pprrpo','oprrrpppoopppprrpo','.oprrrppppppprrpo.','..oprrrrppprrrpo..',
  '...ogpprrrrrpgo...','.....ogppppgo.....','.......oooo.......',
],{o:ink,p:'935273',r:'b36883',g:'e7bb73',t:'61c4c3',l:'98e4cc',h:'d4f0d4',m:'3f9caa',d:'386078'});
// Crested helmet with a slotted visor and articulated cheek plate.
icon(3,[
  '......oooooo.....','....orrhhrro.....','...orrrrro.......','...orrooooooo....',
  '...oolllmmmddo...','..olhhlllmmmddo..','..olllhhllmmddo..','.olhllllmmmmdddo.',
  '.olhhlllllmmmmdo.','..ooddddddddmdo..','...olmlmlmdmddo..','...olmmlmmdmddo..',
  '...olllllmmddo...','....ollmmmddo....','.....olmmdmdo....','......omdddo.....',
  '.......oooo......',
],{o:ink,r:'b65852',h:'d2d9cf',l:'a6b8be',m:'788d9e',d:'536575'});
// Gold owl idol, its chased feather rows framing a pair of inlaid eyes.
icon(4,[
  '...oo......oo...','...oho....oho...','...ohhoooohho...','..ohhhhaaaahbo..',
  '..ohwwhbbhwwoo..','..ohwohaahowbo..','..ohhhaahhaabo..','...oahhbbhaao...',
  '..oahhaabhaabo..','..ohhahahahbbo..','..ohahahahabbo..','..oahaaahabbbo..',
  '...oahhaabbbo...','....ooabbboo....','....ohhoohbo....','...oahhhhhabbo..','...ooooooooooo..',
],{o:ink,h:'f0c66e',a:'c69749',b:'976737',w:'fff1a5'});
await exhibits.save('exhibits');

const column=image(root,24,24);
for (let y=0; y<24; y++) for (let x=0; x<24; x++) {
  const dx=x-11.5,dy=y-11.5,r=Math.hypot(dx,dy);
  if (r>12) continue;
  let c=r>11 ? ink : dx+dy>6 ? '78848a':'b2b5a6';
  if (r<9.8) c=r>8.1 ? 'd8d5bd' : '9aa8a5';
  if (r<7.4) c=dx+dy>5 ? 'bbc0af' : 'd3d2bb';
  if (r>8.3 && r<10.8 && Math.cos(Math.atan2(dy,dx)*12)>.6) c='859196';
  column.point(x,y,c);
}
column.line(6,13,11,11,'b1b9ad');
column.line(11,11,15,8,'b1b9ad');
await column.save('column');
const crate=image(root,24,16);
crate.rect(0,0,24,16,ink);
crate.rect(1,1,22,14,'a48766');
for (const y of [2,6,10]) {
  crate.rect(2,y,20,3,'bb9e78');
  crate.rect(4,y+1,8,1,'ac8e69');
}
for (const x of [3,18]) {
  crate.rect(x,1,3,14,'556672');
  crate.rect(x,1,1,14,'9aaca7');
  crate.point(x+1,3,'c2caba');
  crate.point(x+1,12,'c2caba');
}
crate.rect(10,5,4,4,'e4c993');
crate.rect(11,6,2,1,'987d61');
await crate.save('crate');
const alarm=image(root,36,36);
alarm.rect(0,0,36,36,'482f42');
alarm.rect(1,1,34,34,'c35e60');
alarm.rect(3,3,30,30,'614350');
for (let i=5; i<32; i+=5) {
  alarm.line(i,4,i,31,'79515c');
  alarm.line(4,i,31,i,'79515c');
}
alarm.rect(10,10,16,16,'674a54');
for (const x of [2,31]) for (const y of [2,31]) alarm.rect(x,y,3,3,'f39b77');
await alarm.save('alarm');
const drone=image(root,32,16);
for (const x of [0,16]) {
  for (const dx of [3,12]) for (const y of [3,12]) {
    drone.ellipse(x+dx,y,3,3,ink);
    drone.ellipse(x+dx,y,2,2,'8eacae');
    drone.line(x+dx-1,y+1,x+dx+1,y-1,'4e6979');
    drone.point(x+dx,y,'b8c8ba');
  }
  drone.line(x+3,3,x+12,12,'839ca7');
  drone.line(x+3,12,x+12,3,'839ca7');
  drone.ellipse(x+8,8,5,5,ink);
  drone.ellipse(x+8,7,4,3,'77929a');
  drone.ellipse(x+8,8,3,3,'3e5766');
  drone.ellipse(x+8,8,2,2,x ? '73e1db':'51889b');
  drone.point(x+7,7,x ? 'e3fff0':'97c6ca');
}
await drone.save('drone');
const hit=image(root,16,8);
hit.polygon([[4,0],[5,3],[8,4],[5,5],[3,8],[3,5],[0,4],[3,3]],'e8a55d');
hit.rect(3,3,2,2,'ffe6a4');
for (const [x,y] of [[9,1],[13,1],[9,5],[14,5]]) hit.line(x,y,x+1,y-1,'f1bc70');
hit.rect(11,3,2,2,'fff6cf');
await hit.save('hit');
