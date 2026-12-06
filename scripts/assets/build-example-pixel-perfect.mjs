// All coordinates are native pixels at 1×, with hard edges. Sheets read left to right.
// valley.png: 480 × 192, top-left origin, rail at y=160 and mill axle at (392,118).
// train.png: 192 × 24, two 96 × 24 cells, engine at the right pulling two carriages. Wheels rest on y=23, chimney lip at (78,2).
// wheel.png: 32 × 32, eight spokes about (16,16). clouds.png: 144 × 16, three 48 × 16 cells, centred.
// smoke.png: 32 × 8, four 8 × 8 cells centred on the plume. pin.png: 7 × 11, tip at (3,10).
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('pixel-perfect');
const scene = image(root,480,192);
const next = random(94113);
const ink = '253440';
const pick = a => a[Math.floor(next()*a.length)];
const sky = ['9084ac','ab8baa','c99ba9','e4adac','f3bea9','f8d1ac','f7ddb6'];
for (let y=0;y<110;y++) {
  const band=Math.min(sky.length-1,Math.floor(y/13));
  scene.rect(0,y,480,1,sky[band]);
  if (band<sky.length-1 && y%13>9) {
    const spacing=16-4*(y%13-9);
    for (let x=(y%2)*2;x<480;x+=spacing) scene.point(x,y,sky[band+1]);
  }
}
scene.ellipse(107,53,17,17,'ffe3ae');
scene.ellipse(106,52,14,14,'ffebbc');

// Each ridge has its own silhouette. Facets on the sunward faces pick up the warm sky.
function mountains(points,base,light,shade) {
  scene.polygon([...points,[480,135],[0,135]],base);
  for (let i=1;i<points.length-1;i++) {
    const [x,y]=points[i], [lx,ly]=points[i-1], [rx,ry]=points[i+1];
    if (y>=Math.min(ly,ry)) continue;
    const level=Math.min(ly,ry)-y;
    scene.polygon([[lx,ly],[x,y],[x-3,y+level*.42],[x+2,y+level*.47],[x-7,y+level*.63],[x-5,y+level*.76]],light);
    scene.polygon([[x,y],[rx,ry],[x+7,y+level*.6],[x+10,y+level*.85]],shade);
  }
}
mountains([[0,65],[28,55],[49,63],[80,47],[101,62],[137,50],[165,64],[203,36],[230,52],[254,41],[285,65],[315,50],[345,64],[375,42],[396,54],[422,32],[459,60],[480,48]],'bc9da6','e2bab0','b094a3');
mountains([[0,82],[23,73],[40,76],[73,57],[97,76],[122,68],[152,83],[176,70],[194,76],[233,50],[261,73],[284,58],[313,79],[338,68],[355,75],[382,59],[410,77],[453,54],[480,74]],'938a9d','c6a5aa','837f96');
mountains([[0,96],[32,87],[55,92],[92,76],[128,87],[150,79],[190,98],[218,85],[247,95],[276,77],[315,96],[353,82],[385,94],[415,84],[447,90],[480,80]],'8c9394','adaba1','808791');
function pine(x,base,h,shadow,light) {
  const half=Math.max(2,Math.round(h*.32));
  scene.rect(x-1,base-6,2,6,shadow);
  for (let j=0;j<3;j++) {
    const y=base-h+Math.round(h*j*.2), w=Math.round(half*(.58+j*.21));
    const low=y+Math.round(h*.49);
    scene.polygon([[x,y],[x+w+1,low],[x-w,low]],shadow);
    scene.polygon([[x,y+1],[x,low-1],[x-w,low]],light);
  }
}
for (let x=-3;x<484;x+=3+Math.floor(next()*3)) {
  const y=Math.round(101+5*Math.sin(x/29)+4*Math.cos(x/13));
  pine(x,y,7+Math.floor(next()*8),'7a8788','98a398');
}
scene.polygon([[0,95],[43,107],[103,100],[158,111],[211,104],[250,114],[317,103],[375,110],[439,100],[480,107],[480,192],[0,192]],'97a189');
scene.polygon([[0,107],[39,114],[88,104],[135,111],[170,118],[218,108],[275,124],[324,109],[367,115],[431,108],[480,113],[480,192],[0,192]],'b6af87');
scene.polygon([[0,126],[56,114],[139,125],[199,124],[268,135],[335,120],[392,130],[480,118],[480,192],[0,192]],'8e9b75');
for (let i=0;i<1200;i++) {
  const x=Math.floor(next()*480),y=131+Math.floor(next()*61);
  scene.rect(x,y,1+Math.floor(next()*4),1,pick(['82916d','a3ad7f','b4b68b']));
}
for (const [x,y,h] of [[6,118,26],[17,118,21],[53,108,13],[69,112,19],[121,118,17],[128,118,20],[160,121,14],[279,120,21],[290,119,14],[309,123,19],[438,118,21],[453,116,24],[474,116,20]]) {
  pine(x,y,h,'596d68','718570');
}
// A mill race bends away from the wall through the meadow and under the bridge.
const stream=[[480,114],[436,119],[401,125],[373,122],[363,125],[397,130],[376,135],[288,138],[260,144],[231,150],[209,161],[193,178],[180,192],
  [235,192],[232,188],[240,179],[249,169],[260,161],[273,152],[303,146],[382,141],[415,132],[425,127],[480,120]];
scene.polygon(stream,'687974');
scene.polygon([[480,116],[416,123],[405,128],[410,131],[375,137],[292,140],[254,148],[225,155],[208,165],[197,179],[185,192],[228,192],[233,182],[251,163],[270,151],[302,144],[382,139],[412,133],[422,126],[480,119]],'76a5a0');
for (const [x,y,w] of [[433,123,17],[393,132,12],[335,140,22],[305,142,19],[251,151,10],[235,156,11],[227,172,9],[206,186,11],[198,190,7]]) {
  scene.rect(x,y,w,1,'bed0b3');
}
function cottage(x,y,w,h) {
  scene.rect(x,y,w,h,'d5bb91');
  scene.rect(x+w-4,y,4,h,'bda286');
  scene.polygon([[x-3,y+1],[x+3,y-6],[x+w-4,y-6],[x+w+3,y+1]],'866b6f');
  scene.rect(x+3,y+3,3,4,'566778');
  scene.rect(x+w-7,y+h-5,3,5,'77675e');
}
cottage(33,109,15,9); cottage(79,105,11,7); cottage(143,111,10,6);
// Timber-framed mill and covered sluice. Keep the axle on the open race.
scene.rect(361,85,30,41,'c5ab87');
scene.rect(346,96,18,31,'d7bd95');
scene.rect(361,112,30,13,'9d8b79');
for (let y=113;y<125;y+=4) for (let x=363+(y%3);x<388;x+=7) scene.rect(x,y,5,2,'b9a68e');
scene.rect(379,71,5,15,'776c6b');
scene.rect(378,71,7,2,'544f56');
scene.polygon([[354,91],[374,72],[397,89],[397,93],[355,93]],ink);
scene.polygon([[358,89],[374,74],[394,89]],'af7763');
for (let y=80;y<89;y+=4) scene.line(374-(y-75),y,374+y-75,y,'ca9579');
scene.polygon([[341,98],[350,89],[364,89],[368,98]],'776267');
for (const x of [347,360,365,386]) scene.rect(x,95,2,30,'7b6556');
scene.rect(361,104,30,2,'816b59');
scene.line(365,94,385,104,'816b59');
scene.rect(369,92,8,10,'555966');
scene.rect(370,93,2,6,'ecd192');
scene.rect(350,115,6,12,'5c5754');
scene.rect(389,104,5,17,'715c4e');
scene.rect(392,103,40,4,'735d50');
scene.rect(392,103,40,1,'d3b68a');
scene.rect(395,105,2,8,'bad5bf');
for (const x of [408,428]) scene.rect(x,107,2,13,'896f58');

// Ballast ends exactly at the bridge abutments, so the stream is visible below the rail.
for (const [x,w] of [[0,200],[261,219]]) {
  scene.rect(x,161,w,6,'766f66');
  scene.rect(x,167,w,1,'aba08a');
  for (let i=0;i<w;i+=3) scene.point(x+i,165+i%2,'b2a48d');
}
scene.rect(200,164,61,3,'514d4c');
scene.rect(200,166,61,1,'8c7766');
for (let x=200;x<=250;x+=10) {
  scene.line(x,167,x+5,173,'564f4e');
  scene.line(x+5,173,x+10,167,'564f4e');
}
scene.rect(201,173,59,2,'655959');
for (const x of [201,256]) scene.rect(x,166,3,11,'736658');
for (let x=0;x<480;x+=5) scene.rect(x,161,3,3,'5c514b');
scene.rect(0,160,480,1,'e2d2af');
scene.rect(0,161,480,1,'47474a');
function grassTuft(x,y) {
  scene.line(x,y,x-3,y-4,'687d61');
  scene.line(x,y,x+3,y-6,'71835f');
  scene.rect(x,y-2,4,2,'aeb480');
}
for (let i=0;i<75;i++) {
  const x=Math.floor(next()*480), y=171+Math.floor(next()*21);
  if (x>180 && x<259) continue;
  grassTuft(x,y);
  if (i%4===0) scene.rect(x+3,y-6,2,2,'e2b891');
}
await scene.save('valley');

// The right-facing tank engine pulls the two carriages behind it: carriages at x 1 and 33, the engine from x 64,
// so its chimney lip, where the smoke starts, is at (78, 2).
const train=image(root,192,24);
for (const frame of [0,1]) {
  const o=frame*96, e=64;
  const rect=(x,y,w,h,c)=>train.rect(o+x,y,w,h,c);
  const engine=(x,y,w,h,c)=>rect(e+x,y,w,h,c);
  engine(1,6,12,12,ink);
  engine(2,7,10,10,'508a88');
  engine(3,8,6,5,'263d48');
  engine(4,8,3,4,'b7d8ca');
  engine(0,5,14,2,ink);
  engine(1,5,12,1,'829b8c');
  engine(12,9,16,8,ink);
  engine(12,10,14,5,'528883');
  engine(13,10,13,1,'9cb7a2');
  engine(14,3,3,7,'3f5257');
  engine(12,2,7,2,ink);
  engine(13,2,5,1,'c8aa7b');
  engine(21,6,3,4,'d2ab68');
  engine(26,10,3,5,'40555b');
  engine(28,9,2,3,'f4d08b');
  train.polygon([[o+e+27,15],[o+e+31,19],[o+e+24,19]],'855b4b');
  for (const x of [1,33]) {
    rect(x,6,30,12,ink);
    rect(x+1,7,28,10,'ae6d50');
    rect(x-1,5,32,2,'4e5357');
    rect(x,5,30,1,'b8aea0');
    for (let dx=3;dx<27;dx+=6) {
      rect(x+dx,8,5,6,'5e5050');
      rect(x+dx,8,4,5,'9dc0bb');
      rect(x+dx,8,2,2,'e6d6a7');
    }
    rect(x+1,15,28,1,'e7c18b');
  }
  rect(1,17,94,2,'3c464d');
  for (const x of [6,25,38,57,70,78,86]) {
    train.ellipse(o+x,20,3,3,ink);
    train.ellipse(o+x,20,2,2,'687777');
    train.point(o+x+1-frame*2,20+frame,'dec8a3');
  }
  engine(6+frame,20+frame,17,1,'cdad86');
}
await train.save('train');

const wheel=image(root,32,32);
// Reflect one spoke across all octants, keeping the silhouette centred on the axle.
for (let y=1;y<32;y++) for (let x=1;x<32;x++) {
  const dx=Math.abs(x-16), dy=Math.abs(y-16), r=Math.hypot(dx,dy);
  const spokeDistance=Math.min(dx,dy,Math.abs(dx-dy)/Math.SQRT2);
  if (r<13 && spokeDistance<=1) wheel.point(x,y,spokeDistance<0.5 ? 'c29467' : '7d5747');
  if (r>=12 && r<=15) wheel.point(x,y,r<13 || r>14.4 ? ink : 'bb8a5d');
}
for (let i=0;i<8;i++) {
  const a=i*Math.PI/4, x=16+Math.round(13*Math.cos(a)), y=16+Math.round(13*Math.sin(a));
  wheel.rect(x-1,y-1,3,3,'e0b681');
  wheel.point(x,y,'72594d');
}
wheel.ellipse(16,16,3,3,ink);
wheel.ellipse(16,16,2,2,'c39568');
wheel.point(16,16,'ece0b9');
await wheel.save('wheel');

const clouds=image(root,144,16);
const puffs=[
  [[11,10,9,3],[19,8,8,6],[27,9,9,4],[35,11,10,2]],
  [[10,11,9,2],[17,10,7,3],[26,8,7,5],[33,7,6,6],[39,11,7,2]],
  [[12,10,9,3],[22,7,11,6],[30,8,7,4],[35,10,9,3]],
];
for (const [i,parts] of puffs.entries()) {
  for (const [x,y,rx,ry] of parts) clouds.ellipse(i*48+x,y+1,rx,ry,'d9aeb1');
  for (const [x,y,rx,ry] of parts) clouds.ellipse(i*48+x,y,rx,ry,'f6d8bd');
  const [x,y,rx,ry]=parts[1];
  clouds.ellipse(i*48+x-1,y-2,rx-2,Math.max(1,ry-2),'ffe7c7');
}
await clouds.save('clouds');
const smoke=image(root,32,8);
for (const [i,c] of ['a5979e','c5b0ae','e0c2b6','f2d4bd'].entries()) {
  const x=8*i;
  smoke.ellipse(x+3,4,1+Math.min(i,2),1+Math.min(i,2),c);
  if (i>0) smoke.ellipse(x+5,3,Math.min(i,2),Math.min(i,2),c);
  if (i===3) {
    smoke.rect(x+1,1,2,1,c);
    smoke.rect(x+6,6,2,1,c);
  }
}
await smoke.save('smoke');
const pin=image(root,7,11);
pin.polygon([[0,4],[7,4],[4,10],[3,11]],ink);
pin.ellipse(3,3,3,3,ink);
pin.ellipse(3,3,2,2,'e48465');
pin.rect(2,2,2,2,'ffe2a8');
pin.point(3,10,ink);
await pin.save('pin');
