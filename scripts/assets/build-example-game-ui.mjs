#!/usr/bin/env node
// Art for the example site's "게임 UI" example: a fantasy RPG UI kit over a dim tavern. World 640 × 384, every
// picture shown at 2×, so one texel of a 9-slice border is 2 world units (borderScale 2).
// Standalone parts are centred on their cells; the background and 9-slice insets use top-left texture coordinates.
// tavern.png 320 × 192: the background, a dim tavern (fireplace, tables, barrels), low in contrast and saturation.
// frames.png three 24 × 24 cells (72 × 24): 9-slice window frames, 8-texel borders on all sides; 0 wood, 1 stone,
// 2 parchment. The 8 × 8 corners carry the ornament; the 8 × 8 middle is an even fill that stretches well.
// buttons.png three 32 × 16 cells (96 × 16): a 9-slice button, 4-texel borders; 0 normal, 1 hover (lighter),
// 2 pressed (darker, face 1 px lower).
// slots.png two 20 × 20 cells (40 × 20): a bag slot; 0 empty, 1 selected (gold rim).
// icons.png nine 16 × 16 cells (144 × 16): 0 sword, 1 shield, 2 red potion, 3 blue potion, 4 key, 5 gold coins,
// 6 scroll, 7 gem, 8 "use" (an open hand), which sits on the button.
// bars.png 64 × 24, three 64 × 8 rows: 0 the bar's frame (9-slice, 4-texel left and right borders, 2-texel top and
// bottom), 1 the red health fill, 2 the blue mana fill. The fills are stretched sideways.
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('game-ui');
for (const old of ['panel.png', 'room.png']) await rm(`${root}${old}`, {force: true});

const tavern=image(root,320,192);
const next=random(715);
const ink='262a32';
tavern.rect(0,0,320,192,'494044');
for (let y=4;y<114;y+=10) {
  for (let x=-20+(y%20)*2;x<322;x+=27) {
    tavern.rect(x,y,25,8,next()>.5?'4c4243':'514747');
    tavern.rect(x+1,y,20,1,'564a48');
  }
}
for (const x of [3,94,175,266,315]) {
  tavern.rect(x,0,7,119,'342f36');
  tavern.rect(x+1,0,2,119,'51423e');
}
tavern.rect(0,23,320,6,'383438'); tavern.rect(0,28,320,1,'574841');
for (const x of [100,184,276]) {
  tavern.line(x,49,x+24,30,'393539'); tavern.line(x+1,50,x+25,31,'53453f');
}
tavern.rect(0,113,320,79,'413a39');
for (let y=118;y<192;y+=8) {
  tavern.rect(0,y,320,1,'332f32'); tavern.rect(0,y+1,320,1,'51443e');
  for (let x=Math.floor(next()*39);x<320;x+=42+Math.floor(next()*24)) {
    tavern.rect(x,y+2,1,6,'353238'); tavern.rect(x+7,y+4,12,1,'493d39');
  }
}
// Smoke hood, stepped mantel, arched mouth and individual stones around the fire.
tavern.polygon([[12,60],[27,41],[32,0],[69,0],[71,40],[85,60]],'655651');
tavern.polygon([[54,0],[69,0],[71,40],[85,60],[65,58]],'584b4a');
for (let y=4;y<55;y+=7) {
  const x=y>38?27:34;
  tavern.rect(x+(y%3)*4,y,11,2,'736059');
  tavern.rect(x+20,y+3,7,1,'504748');
}
tavern.rect(8,58,81,61,'62534e'); tavern.rect(7,58,83,5,'392f34'); tavern.rect(6,57,85,2,'867362');
for (let y=66;y<117;y+=8) {
  for (let x=9+(y%16===2?0:6);x<82;x+=14) tavern.rect(x,y,10,6,next()>.5?'746057':'655853');
}
tavern.ellipse(48,91,24,19,'443c3d'); tavern.rect(24,91,49,26,'443c3d');
tavern.ellipse(48,92,19,15,'302c32'); tavern.rect(29,92,39,24,'302c32');
for (let n=0;n<7;n++) {
  const a=Math.PI+(n+.08)*Math.PI/7, b=Math.PI+(n+.91)*Math.PI/7;
  tavern.polygon([[48+20*Math.cos(a),91+16*Math.sin(a)],[48+25*Math.cos(a),91+21*Math.sin(a)],
    [48+25*Math.cos(b),91+21*Math.sin(b)],[48+20*Math.cos(b),91+16*Math.sin(b)]],n%2?'8a7162':'7c685c');
}
tavern.ellipse(48,117,35,5,'685143'); tavern.ellipse(47,115,19,4,'45383a');
for (const [x,y,h] of [[32,115,15],[39,115,23],[48,114,28],[55,115,18]]) {
  tavern.polygon([[x,y],[x+1,y-h*.5],[x+5,y-h],[x+6,y-h*.55],[x+9,y-h*.7],[x+11,y-3],[x+9,y]],'aa6b4b');
  tavern.polygon([[x+3,y],[x+6,y-h*.55],[x+7,y-h*.33],[x+9,y-2]],'d09b63');
}
tavern.line(32,112,61,116,'4b3735'); tavern.line(36,116,58,111,'6b463b');
for (const [x,top] of [[119,55],[184,68],[246,50]]) {
  tavern.rect(x,top,51,4,'55453f'); tavern.rect(x+1,top,49,1,'796557');
  for (let j=0;j<5;j++) {
    const px=x+4+j*9, h=4+Math.floor(next()*5);
    tavern.rect(px,top-h,4,h,['626466','73625d','68665b'][j%3]); tavern.rect(px+1,top-h-2,2,2,'797368');
  }
}
function barrel(x,y) {
  tavern.ellipse(x,y,10,14,'302e33'); tavern.ellipse(x,y,9,13,'735845');
  tavern.ellipse(x-2,y,6,12,'82644c');
  for (const dx of [-5,0,5]) tavern.line(x+dx,y-10,x+dx,y+10,'58493e');
  for (const dy of [-7,6]) {tavern.rect(x-8,y+dy,17,3,'48494a'); tavern.rect(x-7,y+dy,14,1,'777471');}
  tavern.ellipse(x,y-11,7,2,'9a7c5c');
}
barrel(283,107); barrel(304,109); barrel(291,90);
function table(x,y,w) {
  for (const dx of [4,w-9]) {
    tavern.rect(x+dx,y+5,5,20,'3a3335'); tavern.rect(x+dx,y+6,2,17,'675047');
  }
  tavern.polygon([[x+5,y-6],[x+w-5,y-6],[x+w,y+2],[x+w,y+6],[x,y+6],[x,y+1]],'342f33');
  tavern.polygon([[x+5,y-5],[x+w-6,y-5],[x+w-1,y+1],[x+1,y+1]],'76604d');
  tavern.rect(x+1,y+2,w-2,2,'59483f');
  tavern.rect(x+9,y-8,4,4,'8c7b65'); tavern.rect(x+13,y-8,2,2,'64564b');
}
table(7,145,68); table(237,152,73); table(130,123,52);
for (const [x,y] of [[24,164],[64,153],[260,168],[317,148]]) {
  tavern.rect(x-4,y+2,3,10,'413839'); tavern.rect(x+3,y+2,3,10,'413839');
  tavern.ellipse(x,y,8,3,'75614e'); tavern.rect(x-6,y+2,13,2,'57493f');
}
await tavern.save('tavern');

const frames=image(root,72,24);
const materials=[
  ['302e35','99694a','c79360','74513f','443d40','e0b377'],
  ['28323d','657580','b4bbb1','485764','37414d','d2c9a4'],
  ['695547','b9956b','f4deb3','a27c56','e4cda6','fff0ca'],
];
for (const [cell,[outline,edge,light,shadow,face,cap]] of materials.entries()) {
  const x=cell*24;
  frames.rect(x+1,0,22,24,outline); frames.rect(x,1,24,22,outline);
  frames.rect(x+1,1,22,22,edge); frames.rect(x+2,2,20,1,light);
  frames.rect(x+2,3,1,17,light); frames.rect(x+21,3,1,18,shadow);
  frames.rect(x+2,21,20,1,shadow); frames.rect(x+5,5,14,14,shadow);
  frames.rect(x+6,6,12,12,light); frames.rect(x+7,7,10,10,face);
  for (const a of [0,1]) for (const b of [0,1]) {
    const point=(i,j,color)=>frames.point(x+(a?23-i:i),b?23-j:j,color);
    if (cell===0) { // brass L-bracket and peened fasteners
      for(let k=2;k<7;k++) {point(k,2,cap); point(2,k,cap);}
      point(3,3,shadow); point(4,3,cap); point(3,4,cap);
      point(2,6,outline); point(6,2,outline);
    } else if (cell===1) { // a riveted chamfered block
      for (let j=1;j<=5;j++) for(let i=1;i<=5;i++) {
        if(i+j<9) point(i,j,i===1||j===1?light:edge);
      }
      for(let i=2;i<=6;i++) point(i,8-i,shadow);
      point(3,3,cap); point(4,4,shadow);
    } else { // the rolled ends curl into the top and bottom bands
      for(let i=2;i<7;i++) {point(i,2,cap); point(i,5,shadow);}
      point(2,3,shadow); point(3,4,edge); point(5,3,light); point(6,4,edge);
    }
  }
}
await frames.save('frames');
const buttons=image(root,96,16);
for(const [cell,[face,light,shadow,drop]] of [
  ['47716e','9ca98a','32474d',0],['638b77','e1ce8b','405b58',0],['405858','809180','293e48',1],
].entries()) {
  const x=32*cell;
  buttons.rect(x+2,0,28,16,ink); buttons.rect(x,2,32,12,ink);
  buttons.rect(x+2,1+drop,28,12,'82715c'); buttons.rect(x+1,3+drop,30,9,shadow);
  buttons.rect(x+2,2+drop,28,10,face);
  buttons.rect(x+3,2+drop,26,1,light); buttons.rect(x+2,3+drop,1,9-drop,light);
  buttons.rect(x+3,12+drop,26,1,shadow);
  for(const px of [2,29]) {buttons.point(x+px,2+drop,'e0c292'); buttons.point(x+px,12+drop,'b29c7f');}
}
await buttons.save('buttons');
const slots=image(root,40,20);
for(const cell of [0,1]) {
  const x=cell*20;
  slots.rect(x+1,0,18,20,ink); slots.rect(x,1,20,18,ink);
  slots.rect(x+1,1,18,18,cell?'d9ab61':'796b61');
  slots.rect(x+2,2,16,16,cell?'9c744c':'4c4748'); slots.rect(x+3,3,14,14,'3d3940');
  slots.rect(x+3,3,14,2,'35333c'); slots.rect(x+3,16,14,1,'51474a');
  for (const [a,b] of [[2,2],[16,2],[2,16],[16,16]]) slots.rect(x+a,b,2,2,cell?'ffe2a0':'988474');
}
await slots.save('slots');

const icons=image(root,144,16);
function icon(cell) {
  const offset=16*cell;
  return {
    rect:(x,y,w,h,c)=>icons.rect(offset+x,y,w,h,c),
    line:(x,y,a,b,c)=>icons.line(offset+x,y,offset+a,b,c),
    poly:(points,c)=>icons.polygon(points.map(([x,y])=>[offset+x,y]),c),
    oval:(x,y,rx,ry,c)=>icons.ellipse(offset+x,y,rx,ry,c),
  };
}
const sword=icon(0);
sword.poly([[3,10],[10,2],[15,0],[14,6],[7,12]],ink);
sword.poly([[5,10],[11,3],[14,2],[13,5],[7,11]],'b3c8cb');
sword.line(5,10,13,2,'eef2db'); sword.line(2,14,6,10,'91624c');
sword.line(3,9,7,13,'d8ad65'); sword.line(2,13,3,14,'efc577');
const shield=icon(1);
shield.poly([[1,3],[8,1],[15,3],[14,10],[11,13],[8,15],[4,13],[2,10]],ink);
shield.poly([[2,4],[8,2],[14,4],[13,10],[8,14],[4,11]],'ccb07c');
shield.poly([[4,5],[8,3],[12,5],[11,10],[8,12],[5,10]],'58878d');
shield.poly([[8,3],[12,5],[11,10],[8,12]],'3d6479'); shield.line(8,5,8,10,'e0c687'); shield.line(6,7,10,7,'e0c687');
for(const [cell,base,mid,light] of [[2,'813c56','c55965','f48a83'],[3,'3c527b','557db4','83bed4']]) {
  const flask=icon(cell);
  flask.oval(8,10,6,5,ink); flask.rect(5,2,6,7,ink);
  flask.rect(6,2,4,2,'ba9066'); flask.rect(5,4,6,1,'c9c6b6'); flask.rect(6,5,4,2,'8599a2');
  flask.oval(8,10,5,4,base); flask.rect(4,8,9,3,mid); flask.rect(5,8,5,1,light);
  flask.rect(4,9,1,3,'e5dcd0'); flask.rect(7,13,4,1,mid);
}
const key=icon(4);
key.oval(5,5,4,4,ink); key.oval(5,5,3,3,'dab671'); key.oval(5,5,1,1,ink);
key.line(7,7,13,13,ink); key.line(7,6,14,13,'dfb563'); key.line(7,7,13,13,'a67a48');
key.line(10,11,12,9,'f2ce84'); key.line(12,13,14,11,'d4a055');
const coins=icon(5);
for(const [x,y] of [[6,10],[10,11],[8,7]]) {
  coins.oval(x,y+1,5,3,ink); coins.oval(x,y,4,2,'b28148'); coins.oval(x,y-1,4,2,'e4b663');
  coins.line(x-2,y-1,x+1,y-2,'ffe2a0'); coins.line(x+2,y+1,x+3,y,'c29255');
}
const scroll=icon(6);
scroll.poly([[4,2],[14,2],[12,13],[11,15],[1,14],[3,11]],ink);
scroll.poly([[5,3],[13,3],[11,13],[4,12]],'d8b88e');
scroll.rect(4,1,10,2,'a47d60'); scroll.rect(6,2,7,1,'f2d6a2');
scroll.rect(2,12,9,2,'e8cb9a'); scroll.rect(2,14,8,1,'997454');
scroll.line(6,7,11,8,'9e6462'); scroll.line(5,8,10,9,'b26c6a');
const gem=icon(7);
gem.poly([[1,6],[5,2],[11,2],[15,6],[8,15]],ink);
gem.poly([[2,6],[5,3],[11,3],[14,6],[8,13]],'3d9b97');
gem.poly([[2,6],[6,6],[8,13]],'67ccba'); gem.poly([[6,6],[8,3],[11,6]],'bef0ce');
gem.poly([[11,6],[14,6],[8,13]],'347983'); gem.line(3,6,11,6,'8ce1c5');
const hand=icon(8);
hand.poly([[1,7],[3,6],[6,9],[5,2],[7,1],[8,4],[8,1],[10,0],[11,4],[12,2],[14,3],[13,7],[15,5],[16,7],[13,12],[11,15],[6,15],[4,12]],ink);
hand.poly([[2,8],[3,8],[7,11],[6,3],[7,3],[8,8],[9,2],[10,2],[10,8],[12,4],[13,4],[12,9],[14,7],[15,7],[12,12],[10,14],[7,14],[5,11]],'dda97e');
hand.line(7,10,10,9,'f1c698'); hand.line(7,13,10,13,'b98470');
await icons.save('icons');
const bars=image(root,64,24);
bars.rect(1,0,62,8,ink); bars.rect(0,1,64,6,ink);
bars.rect(1,1,62,6,'aa8965'); bars.rect(3,2,58,4,'2c303b');
bars.rect(4,6,56,1,'695b55');
for(const x of [1,61]) {bars.rect(x,2,2,4,'c3aa7f'); bars.rect(x,2,1,2,'e9cf99');}
for(const [row,colors] of [[1,['e79882','d46a6b','bd5160','963e55']],[2,['9bcbd2','659ebb','5482a8','465f94']]]) {
  colors.forEach((c,j)=>bars.rect(0,row*8+2+j,64,1,c));
}
await bars.save('bars');
