#!/usr/bin/env node
// Art for the example site's "에셋 로딩: 취소와 재시도" example: a cargo shelf in a harbour warehouse, filled one file
// at a time. World 640 × 384, every picture shown at 2×. Texture coordinates below.
// dock.png 320 × 192: the shelf seen from the front, eight empty bays (2 rows × 4 columns) centred at x 52, 124, 196,
// 268 and y 64, 136, each 56 × 56 inside; a crane rail along the top, the floor below. The bays stay empty: the
// example sets each cargo picture in its bay as its file arrives.
// cargo-1.png … cargo-8.png 48 × 48 each, centred on their bay, transparent around the goods: 1 fruit crate, 2 wooden
// barrel, 3 toolbox, 4 potted plant, 5 fish crate packed with ice, 6 lantern, 7 coiled rope, 8 anchor.
// marks.png four 16 × 16 cells (64 × 16), shown 32 × 32 in a bay's centre: 0 and 1 an hourglass turning (the file
// on its way), 2 a red cross (the file failed), 3 a dim dotted ring (the file waits its turn).
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('asset-loading');
for (const old of ['cargo-a.png', 'cargo-b.png', 'slot.png']) await rm(`${root}${old}`, {force: true});

const dock=image(root,320,192);
const next=random(12161);
const ink='24313b';
dock.rect(0,0,320,192,'56666b');
for(let y=1;y<176;y+=9) {
  for(let x=-14+(y%2)*15;x<320;x+=29) {
    dock.rect(x,y,27,7,next()>.5?'526268':'57676b');
    dock.rect(x+1,y,24,1,'617176');
  }
}
// Overhead monorail and its travelling chain block.
dock.rect(0,4,320,10,ink); dock.rect(0,4,320,2,'9ba69c');
dock.rect(0,8,320,3,'60747b'); dock.rect(0,12,320,1,'889596');
for(let x=9;x<320;x+=22) {
  dock.rect(x,7,3,3,'415660'); dock.point(x,7,'a5b0a2');
}
dock.rect(91,4,24,8,'475760');
for(const x of [95,110]) {dock.ellipse(x,6,3,3,ink); dock.ellipse(x,6,1,1,'baae92');}
dock.polygon([[96,10],[110,10],[108,17],[99,17]],'bd9565');
dock.rect(101,17,3,4,'30444f'); dock.line(102,20,102,24,'c4b797'); dock.line(102,24,106,22,'c4b797');
for(const [x,side] of [[9,1],[308,-1]]) {
  dock.rect(x,15,3,153,'697c7d');
  for(let y=30;y<165;y+=23) dock.line(x,y,x+side*9,y-9,'78898a');
}
dock.rect(13,27,294,146,ink);
dock.rect(16,29,288,143,'776655');
for(const y of [64,136]) {
  for(const x of [52,124,196,268]) {
    // Inset backboard is precisely 56 × 56; the metal frame sits outside it.
    dock.rect(x-30,y-30,60,60,'32434b');
    dock.rect(x-28,y-28,56,56,'38484e');
    dock.rect(x-26,y-26,52,52,'35444b');
    for(let bx=x-24;bx<x+26;bx+=13) {
      dock.rect(bx,y-25,1,49,'303e45');
      dock.rect(bx+2,y-23,1,44,'39484e');
    }
    dock.rect(x-28,y+26,56,2,'4b5859');
    for(const px of [x-29,x+28]) {
      dock.rect(px,y-29,2,58,'8d826f');
      dock.rect(px,y+26,1,2,'c2ae8b');
    }
  }
  dock.rect(13,y+30,294,8,ink); dock.rect(14,y+30,292,2,'bd9770');
  dock.rect(15,y+32,290,3,'89705d');
  for(let x=24;x<304;x+=24) dock.rect(x,y+33,12,1,'9d8269');
}
dock.rect(13,27,294,6,'3c4c53'); dock.rect(13,27,294,2,'a39780');
for(const x of [14,86,158,230,302]) {
  dock.rect(x,32,4,140,'4d6267'); dock.rect(x,33,1,139,'8a9c99');
  for(const y of [33,92,105,163]) {dock.rect(x-1,y,6,3,'566c73'); dock.point(x+1,y,'c1c4ae');}
  dock.rect(x-3,172,9,2,'35434b');
}
dock.rect(0,174,320,18,'677171'); dock.rect(0,174,320,2,'84918a');
for(let x=-13;x<320;x+=33) dock.line(x,176,x-6,191,'58676b');
dock.rect(0,185,320,1,'59686c');
for(let x=-4;x<320;x+=18) {
  dock.polygon([[x+4,180],[x+12,180],[x+9,182],[x+1,182]],'bb9b69');
}
await dock.save('dock');

function crate(box,wood,light,dark) {
  box.polygon([[3,23],[30,20],[45,24],[45,38],[32,43],[3,39]],ink);
  box.polygon([[5,24],[31,22],[43,24],[31,28]],dark);
  box.polygon([[4,26],[31,29],[31,41],[4,38]],wood);
  box.polygon([[32,29],[43,25],[43,37],[32,41]],dark);
  for(const y of [26,32,38]) {
    box.line(5,y,30,y+2,light); box.line(32,y+2,42,y-1,wood);
  }
  for(const x of [5,28]) {
    box.rect(x,27,2,10,light); box.point(x,28,ink); box.point(x,36,ink);
  }
}
const fruit=image(root,48,48);
crate(fruit,'ae7950','dba46b','7f5946');
for(const [x,y,r,skin,light] of [[11,20,6,'c96c50','eda36b'],[20,16,6,'a85a4d','e58f67'],[33,17,7,'d7914c','f5bc78'],
  [38,23,5,'be6e4d','eb9d64'],[24,23,6,'c27e40','ebb866'],[14,24,5,'a6564a','e48763']]) {
  fruit.ellipse(x,y,r,r,'594740'); fruit.ellipse(x,y,r-1,r-1,skin); fruit.rect(x-2,y-3,3,1,light);
  fruit.line(x,y-r+1,x+1,y-r-2,'635849'); fruit.line(x+1,y-r,x+4,y-r-2,'73925d');
}
fruit.polygon([[3,24],[31,27],[45,23],[45,26],[31,31],[3,28]],'be8b5d');
fruit.line(4,25,30,28,'e0ae72'); fruit.line(31,28,43,24,'cf9a62');
await fruit.save('cargo-1');

const barrel=image(root,48,48);
for(let y=8;y<=41;y++) {
  const w=Math.round(11+4*Math.sin((y-8)*Math.PI/33));
  barrel.rect(24-w,y,w*2+1,1,ink); barrel.rect(25-w,y,w*2-1,1,'a17456');
  barrel.rect(25-w,y,3,1,'795949'); barrel.rect(23+w-3,y,4,1,'765648');
  for(const t of [-.58,-.17,.24,.63]) {
    const x=24+Math.round(t*w);
    barrel.point(x,y,'745646'); barrel.point(x+1,y,'b28460');
  }
}
barrel.ellipse(24,41,11,2,'594c43'); barrel.ellipse(24,8,12,4,ink); barrel.ellipse(24,8,11,3,'c19b70');
barrel.ellipse(24,8,9,2,'987251'); barrel.line(18,8,28,7,'ad8662');
for(const y of [14,32]) {
  barrel.ellipse(24,y+2,14,3,'3c4851'); barrel.ellipse(24,y,14,3,'779294');
  barrel.ellipse(24,y-1,13,2,'9eae9e'); barrel.rect(18,y+1,2,1,'d8d4b5'); barrel.point(32,y+2,'41535b');
}
await barrel.save('cargo-2');

const toolbox=image(root,48,48);
toolbox.polygon([[15,18],[15,10],[18,7],[31,8],[33,11],[33,19],[29,19],[29,12],[19,12],[19,18]],ink);
toolbox.line(18,8,30,9,'94a8a4'); toolbox.rect(19,8,9,3,'58686c');
toolbox.polygon([[4,19],[15,14],[42,18],[45,22],[44,37],[33,42],[4,38]],ink);
toolbox.polygon([[5,20],[15,16],[41,19],[33,24]],'d48b72');
toolbox.polygon([[5,21],[32,25],[32,31],[5,27]],'c76b60');
toolbox.polygon([[34,24],[43,20],[43,27],[34,31]],'9b5958');
toolbox.polygon([[5,29],[32,33],[32,40],[5,36]],'a95a53');
toolbox.polygon([[34,32],[43,28],[43,36],[34,40]],'854c4e');
toolbox.line(5,28,32,32,'7a4e50');
for(const [x,y] of [[10,26],[25,28]]) {
  toolbox.rect(x,y,4,7,ink); toolbox.rect(x+1,y+1,2,4,'ddc59b'); toolbox.point(x+1,y+4,'939997');
}
await toolbox.save('cargo-3');

const plant=image(root,48,48);
for(const [x,y,dx,c] of [[23,8,-8,'77a980'],[29,9,10,'658e76'],[18,16,-11,'50947a'],[27,18,13,'78a47e'],[21,19,-6,'8cb185'],[26,8,3,'8bba87']]) {
  plant.line(24,29,x,y+1,'3c6157');
  plant.polygon([[x,y+5],[x+dx*.8,y+2],[x+dx,y-5],[x+dx*.48,y-4],[x+2,y],[x+2,y+4]],'3e5d58');
  plant.polygon([[x,y+3],[x+dx*.63,y+1],[x+dx,y-5],[x+dx*.42,y-3],[x+1,y]],c);
  plant.line(x,y+3,x+dx*.8,y-3,'a1bc89');
}
plant.polygon([[12,27],[35,27],[31,41],[28,43],[19,43],[16,40]],ink);
plant.polygon([[14,28],[33,28],[29,41],[20,41]],'b5755b');
plant.polygon([[16,29],[20,29],[23,41],[20,41]],'cd9070');
plant.ellipse(24,27,13,4,ink); plant.ellipse(24,26,12,3,'ce9776'); plant.ellipse(24,25,10,2,'665d4d');
plant.rect(23,22,2,5,'64845e'); plant.line(15,31,32,31,'e3ad7d');
await plant.save('cargo-4');

const fish=image(root,48,48);
crate(fish,'65939d','a3c8c3','4f717e');
fish.polygon([[4,23],[15,18],[37,17],[44,23],[31,27]],'acd5d6');
for(const [x,y] of [[9,20],[17,16],[25,18],[34,17],[38,23],[13,24]]) {
  fish.polygon([[x-3,y],[x-1,y-3],[x+4,y-2],[x+4,y+1],[x,y+3]],'83b8cb');
  fish.polygon([[x-3,y],[x-1,y-3],[x+4,y-2],[x+1,y]],'e3efe2');
}
for(const [x,y] of [[13,19],[21,23]]) {
  fish.polygon([[x-7,y-4],[x-2,y-1],[x+3,y-4],[x+9,y-3],[x+12,y],[x+7,y+2],[x+1,y+2],[x-2,y],[x-7,y+2]],ink);
  fish.polygon([[x-6,y-3],[x-2,y],[x+3,y-3],[x+9,y-2],[x+11,y],[x+5,y+1],[x,y+1],[x-2,y],[x-6,y+1]],'749ca8');
  fish.line(x+2,y,x+9,y,'c4d6c8'); fish.point(x+8,y-1,ink);
}
fish.line(4,26,31,29,'c0ddd2'); fish.line(31,29,43,25,'a3cbd1');
await fish.save('cargo-5');

const lantern=image(root,48,48);
// Leave the centre of the handle open above the lantern cap.
for (let n=0;n<64;n++) {
  const angle=n*Math.PI/32, end=(n+1)*Math.PI/32;
  for (const [rx,ry,color] of [[8,9,ink],[7,8,'b69364']]) {
    lantern.line(24+rx*Math.cos(angle),13+ry*Math.sin(angle),24+rx*Math.cos(end),13+ry*Math.sin(end),color);
  }
}
lantern.polygon([[10,19],[13,16],[19,13],[20,10],[28,10],[30,14],[36,16],[38,19]],ink);
lantern.polygon([[13,18],[17,16],[21,14],[27,14],[34,18]],'ae8254');
lantern.polygon([[14,20],[34,20],[33,35],[29,40],[18,39],[14,35]],ink);
lantern.polygon([[16,20],[32,20],[31,35],[28,38],[19,37],[16,34]],'cf9755');
lantern.polygon([[18,21],[29,21],[28,35],[21,36],[17,33]],'ebbd71');
lantern.polygon([[20,33],[22,28],[24,22],[25,27],[27,26],[28,31],[25,35],[22,35]],'fff0aa');
lantern.line(15,20,19,38,'655749'); lantern.line(32,20,29,37,'74614e');
lantern.line(19,20,30,35,'b38b58'); lantern.line(29,20,18,34,'c39a62');
lantern.rect(15,38,18,4,ink); lantern.rect(16,38,16,2,'af8054'); lantern.rect(17,41,14,1,'8d7056');
await lantern.save('cargo-6');

const rope=image(root,48,48);
// Layered elliptical turns leave the central hole open to the back of the rack.
function coil(cx,cy,rx,ry) {
  for(const [width,color] of [[5,'514b40'],[3,'c19a63']]) {
    for(let step=0;step<72;step++) {
      const a=step*Math.PI/36, x=Math.round(cx+rx*Math.cos(a)),y=Math.round(cy+ry*Math.sin(a));
      rope.ellipse(x,y,Math.floor(width/2),Math.floor(width/2),color);
    }
  }
  for(let step=0;step<24;step++) {
    const a=step*Math.PI/12,x=Math.round(cx+rx*Math.cos(a)),y=Math.round(cy+ry*Math.sin(a));
    rope.line(x-1,y+1,x+1,y-1,'e1be81'); rope.point(x+1,y,'a47d55');
  }
}
coil(21,30,15,6); coil(21,26,15,6); coil(21,22,14,6); coil(21,19,12,5);
for(const [y,c] of [[0,'544c42'],[-1,'b18a5c'],[-2,'d1ac73']]) {
  rope.line(32,20+y,35,31+y,c); rope.line(35,31+y,41,34+y,c); rope.line(41,34+y,44,31+y,c);
}
await rope.save('cargo-7');

const anchor=image(root,48,48);
for(const [a,b,c] of [[5,6,ink],[4,5,'81979e'],[3,4,'a8b6b2']]) {
  for(let n=0;n<48;n++) {
    const angle=n*Math.PI/24;
    anchor.point(24+Math.round(a*Math.cos(angle)),9+Math.round(b*Math.sin(angle)),c);
  }
}
anchor.polygon([[21,12],[27,12],[27,34],[31,33],[36,28],[32,27],[42,21],[42,34],[39,31],[34,37],[28,40],[24,44],[20,40],[12,36],[8,31],[6,34],[5,22],[16,27],[12,28],[16,33],[21,34]],ink);
anchor.polygon([[23,13],[26,13],[25,35],[30,35],[37,29],[35,27],[41,23],[40,31],[39,29],[33,36],[27,39],[24,42],[21,39],[13,35],[8,29],[7,31],[7,24],[13,27],[10,28],[16,35],[23,36]],'7792a0');
anchor.line(23,14,23,35,'b7c4c3'); anchor.line(9,29,15,34,'a3b3b8'); anchor.line(29,36,37,29,'b8c9c4');
anchor.rect(13,16,22,5,ink); anchor.rect(14,17,20,2,'a1b2af');
for(const x of [12,34]) {anchor.rect(x,16,3,4,'b7a07b'); anchor.point(x,16,'e1c49a');}
await anchor.save('cargo-8');

const marks=image(root,64,16);
// Each hourglass is drawn in its own orientation; the loose grains move as it turns.
for(const cell of [0,1]) {
  const put=(x,y,c)=>marks.point(cell*16+(cell?15-y:x),cell?x:y,c);
  const rows=['..........','bbbbbbbbbb','.ss....ss.','..sggggs..','...sggs...','....ss....','....gg....','....ss....','...s..s...','..s.gg.s..','.sggggggs.','bbbbbbbbbb','..........'];
  const colors={b:'caa570',s:'add2d5',g:'f2ce84'};
  rows.forEach((row,y)=>[...row].forEach((p,x)=>{if(colors[p]) put(x+3,y+1,colors[p]);}));
}
for(const shift of [-1,0,1]) {
  marks.line(35+shift,3,44+shift,12,'8f515e'); marks.line(44+shift,3,35+shift,12,'8f515e');
}
marks.line(35,3,44,12,'ff9b8a'); marks.line(44,3,35,12,'ff9b8a');
for(let i=0;i<12;i++) {
  const a=i*Math.PI/6; marks.rect(55+Math.round(5*Math.cos(a)),7+Math.round(5*Math.sin(a)),2,2,'91a3a7b0');
}
await marks.save('marks');
