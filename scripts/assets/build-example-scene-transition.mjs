#!/usr/bin/env node
// Art for the example site's "씬 전환과 로딩" example: four places in one village, all 320 × 192 shown at 2×, seen
// from the same slightly raised side view. Each keeps a standing spot at the bottom middle, near (160, 176), where the
// example's robot stands (its feet at world (320, 352)).
// yard.png the yard by day, garden.png the lantern garden at night, cave.png a crystal cave with a pool, and
// rooftop.png the rooftops at sunset over the sea. robot.png is the walker from site-walker.mjs.
import {exampleFolder, image, random} from './site-art-kit.mjs';
import {drawWalker} from './site-walker.mjs';

const root = await exampleFolder('scene-transition');
const yard = image(root, 320, 192);
yard.rect(0, 0, 320, 192, '80bac9');
yard.rect(0, 115, 320, 77, '589c90');
yard.rect(0, 135, 320, 57, '47877b');
yard.rect(115, 151, 205, 12, '85b3a2');
yard.rect(64, 75, 96, 80, 'e2c49c');
yard.rect(58, 74, 108, 9, '825b63');
yard.rect(101, 109, 20, 46, '526f7b');
yard.rect(77, 98, 14, 19, '7599a4');
yard.rect(130, 98, 14, 19, '7599a4');
for (const x of [21, 196, 274]) {
  yard.rect(x + 13, 110, 4, 38, '725b59');
  for (let y = 77; y < 128; y++) {
    const span = Math.round(20 * Math.sin((y - 77) * Math.PI / 51));
    yard.rect(x + 15 - span, y, span * 2, 1, y < 102 ? '6ba887' : '568f81');
  }
}
const foliage=random(417);
function gradientRow(top,bottom,t) {
  return [0,2,4].map(i=>{
    const a=parseInt(top.slice(i,i+2),16), b=parseInt(bottom.slice(i,i+2),16);
    return Math.round(a+(b-a)*t);
  }).concat(255);
}
for (const [x,y,w] of [[9,31,53],[146,19,57],[214,45,67],[280,27,30]]) {
  yard.rect(x,y,w,4,'c6d6c7'); yard.ellipse(x+12,y,10,5,'dbe1c9');
  yard.ellipse(x+24,y-3,13,7,'e6e8d2'); yard.rect(x+9,y+1,w-5,2,'e6e8d2');
}
// Roof pitch, timber work and shutters on the existing cottage.
yard.rect(137,44,7,18,'746266'); yard.rect(136,43,9,3,'9a8077');
yard.polygon([[54,74],[77,47],[144,47],[167,74]],'795d61');
yard.polygon([[58,73],[78,49],[143,49],[163,73]],'b47965');
for (let y=51;y<74;y+=4) {
  const left=78-(y-49)*.75, right=143+(y-49)*.8;
  yard.line(left,y,right,y,'d49475');
  for(let x=Math.ceil(left)+3;x<right-2;x+=8) yard.rect(x,y+1,1,2,'9f6c63');
}
yard.rect(61,76,103,3,'665559');
for(const x of [65,95,122,156]) {yard.rect(x,82,3,72,'9a806d'); yard.rect(x,83,1,70,'b99578');}
yard.rect(66,123,90,3,'ad9176'); yard.rect(66,149,90,5,'a29983');
for(const x of [77,130]) {
  yard.rect(x-2,96,18,23,'7f746d'); yard.rect(x,98,14,18,'7094a1');
  yard.rect(x+1,99,5,6,'b0c7bf'); yard.rect(x+7,98,1,18,'dcc1a0');
  yard.rect(x,106,14,2,'dcc1a0'); yard.rect(x-4,116,22,2,'897365');
}
yard.rect(103,111,16,43,'496775'); yard.rect(105,114,12,22,'67828a');
yard.rect(115,140,2,2,'e1bc79'); yard.rect(97,154,29,3,'bfa888');
for (const x of [21,196,274]) {
  for(let i=0;i<32;i++) {
    const a=foliage()*2*Math.PI,r=Math.sqrt(foliage());
    const px=x+15+Math.round(15*r*Math.cos(a)),py=101+Math.round(19*r*Math.sin(a));
    yard.rect(px,py,2+Math.floor(foliage()*3),1,i%3?'7bad85':'568e75');
  }
}
yard.polygon([[100,156],[119,156],[169,164],[187,192],[121,192],[140,175]],'cbb998');
for(let i=0;i<160;i++) {
  const x=Math.floor(foliage()*320),y=158+Math.floor(foliage()*34);
  if(x>102&&x<191) continue;
  const c=i%3?'75a791':'8cbc91';
  yard.line(x,y,x+2,y-2,c); if(i%7===0) yard.point(x+2,y-3,'e4ca85');
}
yard.rect(175,95,3,48,'806e5f'); yard.rect(258,91,3,51,'806e5f');
for(let x=176;x<260;x++) {
  const t=(x-176)/84;
  const y=Math.round(97-4*t+6*Math.sin(t*Math.PI));
  yard.point(x,y,'695d60');
}
for(const [x,y,w,c,shade] of [[184,99,12,'e8d9b2','c6c7a6'],[202,100,10,'ba8882','986f71'],[219,100,15,'acd2ca','86b5b1'],[240,97,10,'e3c890','beaa80']]) {
  yard.polygon([[x,y],[x+w,y],[x+w-1,y+14],[x+2,y+13]],c);
  yard.rect(x+2,y+2,2,9,shade); yard.rect(x+2,y-1,1,3,'8d7157');
}
// Village well with a crank, bucket and blockwork.
yard.ellipse(248,155,22,3,'4f8477'); yard.rect(231,141,33,13,'85958b');
for(let y=143;y<155;y+=4) for(let x=232+(y%8===3?0:4);x<260;x+=9) yard.rect(x,y,7,3,'a8ac95');
yard.ellipse(247,140,17,5,'b4b399'); yard.ellipse(247,139,13,3,'576c69');
for(const x of [232,260]) {yard.rect(x,118,3,23,'816e58'); yard.rect(x,118,1,23,'ac9273');}
yard.polygon([[226,120],[238,110],[258,110],[269,120]],'795f65');
yard.polygon([[228,118],[239,111],[257,111],[265,118]],'ad7d68');
yard.rect(234,126,28,2,'85705e'); yard.line(247,128,247,136,'ddc69a');
yard.rect(244,135,6,4,'6c7d76');
await yard.save('yard');

const garden = image(root, 320, 192);
garden.rect(0, 0, 320, 192, '313657');
const stars = random(440);
for (let i = 0; i < 140; i++) garden.point(Math.floor(stars() * 320), Math.floor(stars() * 113), '8a8aa7');
garden.rect(0, 137, 320, 55, '4d5265');
garden.rect(0, 154, 320, 38, '3b565a');
garden.rect(106, 126, 106, 29, '655579');
garden.rect(116, 98, 86, 55, '756082');
garden.rect(126, 81, 66, 17, 'a389a5');
garden.rect(136, 71, 46, 10, 'b99cb2');
garden.rect(148, 50, 14, 21, 'a4a6bf');
garden.rect(150, 49, 10, 4, 'fde6a4');
garden.rect(151, 107, 16, 48, 'f7cb86');
for (const x of [63, 243]) {
  garden.rect(x, 107, 4, 51, '677886');
  garden.rect(x - 3, 103, 10, 9, 'edc979');
  garden.rect(x - 5, 102, 14, 2, '9ea2b3');
}
// Cut out the quiet pond beside the path and reflect the garden lights in it.
garden.ellipse(58,165,47,13,'354952'); garden.ellipse(57,163,44,11,'637079');
garden.ellipse(57,162,41,9,'3d6273');
for(let i=0;i<48;i++) {
  const x=57+Math.floor((stars()-stars())*38), y=157+Math.floor(stars()*11);
  garden.rect(x,y,1+Math.floor(stars()*6),1,i%4?'557c83':'b19e86');
}
for(const [x,y] of [[26,162],[39,167],[72,158],[83,163]]) {
  garden.ellipse(x,y,4,1,'769287'); garden.rect(x+2,y,2,1,'456c69');
}
garden.polygon([[153,154],[165,154],[181,192],[126,192]],'7d7179');
for(let y=157;y<191;y+=6) garden.line(151-(y-157)*.6,y,167+(y-157)*.34,y,'635f70');
for(const [x,side] of [[0,1],[319,-1]]) {
  for(let j=0;j<10;j++) {
    const px=x+side*Math.floor(stars()*64),py=101+Math.floor(stars()*54);
    garden.ellipse(px,py,10+Math.floor(stars()*9),7+Math.floor(stars()*6),j%2?'424d60':'465567');
    garden.line(px-4,py-5,px+1,py-6,'64717c');
  }
}
// Tile caps, screened doorway and hanging strings of ribbed silk lanterns.
for(const [x,y,w] of [[104,125,110],[121,96,77],[131,79,56]]) {
  garden.polygon([[x-4,y+5],[x+6,y-2],[x+w-8,y-2],[x+w+4,y+5]],'5c526e');
  garden.line(x-3,y+4,x+w+3,y+4,'ac91a1');
}
for(const x of [122,143,170,194]) {garden.rect(x,103,3,48,'5b5069'); garden.rect(x,107,1,39,'ae8d95');}
garden.rect(151,107,16,45,'e9bd86'); garden.rect(158,107,2,45,'866776');
for(let y=110;y<142;y+=7) garden.rect(152,y,14,1,'ad8780');
for(const [start,end,base] of [[21,119,88],[197,308,86]]) {
  for(let x=start;x<=end;x++) {
    const y=Math.round(base+9*Math.sin((x-start)*Math.PI/(end-start)));
    garden.point(x,y,'716779');
    if ((x-start)%22!==11) continue;
    garden.rect(x,y+1,1,4,'777282'); garden.ellipse(x,y+8,4,5,'b97873');
    garden.ellipse(x,y+8,2,4,'e1a27c'); garden.rect(x-3,y+4,7,1,'9c7a71');
    garden.rect(x-2,y+12,5,1,'9e786e'); garden.rect(x,y+13,1,3,'dbaf80');
  }
}
for (const [x,y] of [[21,141],[44,151],[73,149],[92,156],[209,148],[234,164],[269,151],[291,157]]) {
  garden.ellipse(x,y,2,1,'929768'); garden.point(x,y,'f1df8c');
}
await garden.save('garden');

await drawWalker(root, 'robot');

const cave=image(root,320,192);
const mineral=random(6402);
const cavern=['1d2233','232b3d','293448','2c4050','304951','36515b'];
for(let y=0;y<192;y++) {
  const level=Math.min(4.99,y/30),i=Math.floor(level);
  cave.rect(0,y,320,1,gradientRow(cavern[i],cavern[i+1],level-i));
}
// An inner gallery recedes behind the water, with a thin cascade fed by a rock seam.
const recess=[[0,92],[19,70],[40,77],[58,59],[85,68],[104,56],[129,62],[149,49],[181,58],[207,47],[232,58],[259,45],[281,58],[320,50]];
cave.polygon([...recess,[320,143],[0,143]],'374857');
for(let i=0;i<recess.length-1;i++) {
  const [x,y]=recess[i], [a,b]=recess[i+1];
  cave.polygon([[x,y],[a,b],[a-4,b+15],[x+5,y+19],[x-4,y+37]],i%2?'3b4b5a':'334451');
}
cave.polygon([[0,143],[29,105],[53,99],[64,85],[82,78],[109,73],[123,68],[144,72],[161,84],[172,83],[185,89],[195,101],[218,108],[241,129],[258,144]],'293a48');
cave.polygon([[0,146],[44,134],[73,138],[102,131],[131,136],[154,130],[179,137],[206,133],[243,142],[320,137],[320,150],[0,150]],'3c5059');
cave.polygon([[126,81],[130,77],[129,97],[126,115],[125,128],[129,140],[124,141],[122,132],[124,113]],'496977');
cave.line(129,79,125,114,'64818a'); cave.line(124,118,124,134,'5b7c87');
for(let i=0;i<60;i++) {
  const x=Math.floor(mineral()*320), y=76+Math.floor(mineral()*51);
  if(x>82&&x<188) continue;
  cave.line(x,y,x+1+Math.floor(mineral()*4),y-1,'70828b2c');
}
for(const [x,y,h] of [[26,139,15],[44,137,10],[63,140,17],[76,138,11],[144,140,10],[182,138,16],[198,137,24],[222,141,20],[285,137,28]]) {
  cave.polygon([[x-5,y],[x-1,y-h*.65],[x,y-h],[x+2,y-h*.6],[x+5,y]],'394855');
  cave.line(x,y-h+2,x-2,y-4,'50616b');
}
// Recesses step back in three silhouettes; the irregular planes share their ridge vertices.
function stoneWall(top,bottom,base,light,shade) {
  cave.polygon([...top,...bottom.slice().reverse()],base);
  for(let i=0;i<top.length-1;i++) {
    const [x,y]=top[i], [a,b]=top[i+1], [u,v]=bottom[i], [m,n]=bottom[i+1];
    const kink=[(x+a)*.5+2,(y+v)*.5];
    cave.polygon([[x,y],[a,b],kink,[u,v]],light);
    cave.polygon([[a,b],[m,n],kink],shade);
    // Interrupted bands follow the direction of the exposed shale.
    for (let k=0;k<11;k++) {
      const t=(k+.5)/12, f=.17+mineral()*.65;
      const px=(x+(a-x)*t)*(1-f)+(u+(m-u)*t)*f;
      const py=(y+(b-y)*t)*(1-f)+(v+(n-v)*t)*f;
      cave.line(px,py,px+3+mineral()*6,py-1-mineral()*2,'95849320');
    }
  }
}
const ceiling=[[0,0],[39,0],[77,0],[112,0],[142,0],[180,0],[212,0],[245,0],[282,0],[320,0]];
stoneWall(ceiling,[[0,104],[40,60],[68,64],[95,32],[141,51],[182,26],[201,58],[240,77],[282,56],[320,109]],'313448','3b3d52','2b2d41');
stoneWall(ceiling,[[0,68],[29,36],[56,41],[91,20],[140,26],[177,10],[211,31],[241,36],[282,24],[320,64]],'29293a','353345','242636');
for(const [x,y,w,h] of [[8,77,26,42],[39,54,12,30],[74,48,10,27],[103,30,7,19],[198,50,9,31],[232,62,12,33],[281,47,18,39],[307,70,25,42]]) {
  cave.polygon([[x-w,y-14],[x+w,y-16],[x,y+h]],'34374a'); cave.polygon([[x,y-10],[x+w,y-16],[x,y+h]],'454657');
}
const bed=[[0,135],[28,133],[50,141],[81,138],[121,149],[173,142],[218,145],[265,128],[291,130],[320,118]];
cave.polygon([...bed,[320,192],[0,192]],'393c4b');
cave.polygon([[0,160],[40,154],[63,157],[96,153],[131,159],[178,158],[208,163],[237,154],[291,157],[320,151],[320,192],[0,192]],'494951');
cave.ellipse(99,155,67,12,'283a46'); cave.ellipse(98,152,62,11,'386270');
for(let i=0;i<120;i++) {
  const u=mineral()*Math.PI*2,r=Math.sqrt(mineral());
  const x=Math.round(98+58*r*Math.cos(u)),y=Math.round(152+9*r*Math.sin(u));
  cave.rect(x,y,1+Math.floor(mineral()*5),1,i%3?'4e8390':'74a5a2');
}
for(const [x,y,rx,ry,col] of [[35,140,32,16,'72bcbc'],[250,137,39,20,'a68ed1'],[310,154,22,11,'87c8ba']]) {
  for(const radius of [1,.75,.5]) cave.ellipse(x,y,Math.round(rx*radius),Math.round(ry*radius),col+'0b');
}
function boulder(x,y,w,h) {
  cave.polygon([[x-w,y-2],[x-w+2,y-h*.62],[x-3,y-h],[x+w*.74,y-h*.72],[x+w,y-3],[x+w*.6,y+1],[x-w*.6,y+1]],'333441');
  cave.polygon([[x-w+2,y-h*.62],[x-3,y-h],[x+w*.7,y-h*.72],[x+1,y-h*.45]],'65616b');
  cave.polygon([[x-w+2,y-h*.62],[x+1,y-h*.45],[x-2,y-2],[x-w+1,y-3]],'484854');
}
for(const [x,y,w,h] of [[20,139,29,30],[292,133,32,28],[85,140,12,9],[173,143,15,13],[37,174,19,10],[298,166,24,17],[7,185,23,18]]) boulder(x,y,w,h);
function crystal(x,y,h,w,lean,colors) {
  const [shadow,body,facet,glint]=colors, tip=x+lean;
  cave.polygon([[x-w,y-2],[x-w+lean*.65,y-h+5],[tip,y-h],[x+w+lean*.6,y-h+8],[x+w,y],[x,y+2]],shadow);
  cave.polygon([[x-w+1,y-3],[x-w+lean*.65+1,y-h+5],[tip,y-h+1],[tip+1,y-h+7],[x,y]],body);
  cave.polygon([[tip,y-h+1],[x+w+lean*.6-1,y-h+8],[tip+1,y-h+10],[x-w+lean*.65+1,y-h+5]],facet);
  cave.line(tip+1,y-h+8,x,y-4,facet); cave.line(tip,y-h+2,tip-2,y-h+4,glint);
}
const teal=['335e70','4fa1a2','a1d7bc','e0efca'],violet=['535075','8778ad','c8a7d5','f4d5db'];
for(const [x,y,h,w,lean,c] of [[23,149,30,5,-12,teal],[33,150,45,6,-4,teal],[43,150,30,5,9,teal],[54,144,16,4,8,teal],
  [239,146,27,6,-11,violet],[251,146,51,7,3,violet],[263,145,37,6,13,violet],[274,143,19,5,11,violet],
  [10,181,17,4,-4,teal],[17,181,10,3,5,teal],[305,161,24,5,-7,teal],[312,163,33,6,1,teal]]) crystal(x,y,h,w,lean,c);
for(let i=0;i<82;i++) {
  const x=Math.floor(mineral()*320),y=169+Math.floor(mineral()*23);
  cave.rect(x,y,1+Math.floor(mineral()*6),1,i%4?'54505a':'71666a');
}
for(const [x,y] of [[41,114],[58,130],[251,90],[276,104],[233,121]]) {
  cave.line(x-2,y,x+2,y,'afb2c4'); cave.line(x,y-2,x,y+2,'d9dfd0');
}
await cave.save('cave');

const roof=image(root,320,192);
const dusk=random(765);
const sunset=['6d6486','8b6f91','a9798c','bf8387','d98e81','e8a083','f1b186','f3c597'];
for(let y=0;y<106;y++) {
  const level=Math.floor(y/2)*2/15,i=Math.min(6,Math.floor(level));
  roof.rect(0,y,320,1,gradientRow(sunset[i],sunset[i+1],level-i));
}
for(const [x,y,w] of [[-9,24,63],[38,38,55],[93,27,88],[191,55,72],[245,41,64]]) {
  roof.polygon([[x,y+3],[x+w*.25,y+1],[x+w*.4,y-2],[x+w*.57,y],[x+w*.72,y-1],[x+w,y+3]],'ba8c94');
  roof.rect(x+7,y+4,w-11,1,'e4a192');
}
roof.ellipse(248,92,16,16,'f8c18c'); roof.ellipse(248,92,13,13,'ffe1a4');
roof.polygon([[0,90],[29,76],[57,84],[83,78],[106,90],[150,93],[180,101],[0,109]],'bb989d');
roof.rect(0,102,320,35,'888eaa');
for(let i=0;i<230;i++) {
  const x=Math.floor(dusk()*320),y=103+Math.floor(dusk()*24);
  roof.rect(x,y,2+Math.floor(dusk()*6),1,(Math.abs(x-248)<(y-94)*1.3)?'f3c29b':'a4a0ae');
}
for(let x=-6;x<326;x+=13+Math.floor(dusk()*10)) {
  if(x>195&&x<292) continue;
  const w=12+Math.floor(dusk()*14),y=111+Math.floor(dusk()*9);
  roof.rect(x,y,w,15,'948394'); roof.polygon([[x-3,y],[x+w*.4,y-10],[x+w+3,y]],'877889');
  roof.rect(x+3,y+2,3,5,'ad999a'); roof.rect(x+w-6,y+3,2,3,'645f76');
}
function tileRoof(x,y,w,h,scheme) {
  const [ridge,body,shadow,light]=scheme;
  const left=x-15,right=x+w+9;
  roof.polygon([[x,y],[x+w,y],[right,y+h],[left,y+h]],shadow);
  roof.polygon([[x,y+1],[x+w,y+1],[right-2,y+h-3],[left+2,y+h-3]],body);
  for(let dy=4;dy<h-2;dy+=5) {
    const l=Math.ceil(x-13*dy/h),r=Math.floor(x+w+7*dy/h);
    roof.line(l,y+dy,r,y+dy,shadow);
    for(let xx=l+(dy%2)*5+2;xx<r-2;xx+=10) {
      roof.line(xx,y+dy-3,xx-1,y+dy,shadow); roof.line(xx+1,y+dy-3,xx,y+dy-1,light);
    }
  }
  roof.rect(x-1,y,w+2,2,ridge); roof.rect(left,y+h-1,right-left,2,shadow);
}
function chimney(x,y,w,h) {
  roof.rect(x,y,w,h,'654e58'); roof.rect(x+1,y+1,w-4,h-1,'ad786e');
  for(let yy=y+4;yy<y+h-2;yy+=4) {roof.rect(x+1,yy,w-4,1,'935f62'); roof.point(x+3+(yy%3),yy+1,'8d6264');}
  roof.rect(x-2,y-2,w+4,4,'785b64'); roof.rect(x-2,y-2,w+4,1,'d3937b');
}
const brick=['d6987e','b8786c','805761','c78b74'];
const wine=['af7d77','955e67','684a59','a96e6f'];
const slate=['a18a98','786a80','554f66','938098'];
tileRoof(-8,103,106,32,slate); chimney(74,95,7,12);
tileRoof(104,117,80,23,wine);
tileRoof(265,111,58,35,wine); chimney(290,94,10,21);
roof.rect(0,137,320,55,'8a6971');
tileRoof(19,130,113,35,brick); chimney(34,111,14,29);
tileRoof(197,132,99,33,slate);
roof.polygon([[46,192],[84,160],[246,160],[282,192]],'a27d76');
for(let y=163;y<192;y+=7) {
  const l=84-(y-160)*1.15,r=246+(y-160)*1.1;
  roof.line(l,y,r,y,'84666d');
  for(let xx=Math.round(l)+7+(y%2)*8;xx<r-3;xx+=21) roof.line(xx,y+1,xx-2,y+6,'8f7071');
}
roof.rect(85,156,160,4,'866772'); roof.rect(83,155,164,2,'ce9a84');
tileRoof(-22,157,94,38,wine); tileRoof(269,153,75,42,brick);
await roof.save('rooftop');
