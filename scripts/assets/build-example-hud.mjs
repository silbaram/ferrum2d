#!/usr/bin/env node
// Art for the example site's "HUD·다국어·접근성" example: a weather station on a mountain top at night.
// World 640 × 384, every picture shown at 2×. Texture coordinates below.
// station.png 320 × 192: the station's roof at night, mountains and stars behind. The left part (0–165 across, 0–150
// down) stays dark and plain, since the HUD panel covers it. Four instruments stand on the right, their tops where the
// example floats a status icon: a radio antenna at (172, 100), a battery box at (200, 155), an anemometer mast at
// (250, 82), a thermometer screen box at (292, 145). Nothing the player must see sits left of x 170.
// icons.png six 12 × 12 cells (72 × 12), bright line icons: 0 signal bars, 1 battery, 2 warning triangle, 3 check mark,
// 4 wind (three curved lines), 5 thermometer. Each icon is centred in its cell.
import {rm} from 'node:fs/promises';
import {exampleFolder, image, random} from './site-art-kit.mjs';

const root = await exampleFolder('hud');
for (const old of ['radar.png']) await rm(`${root}${old}`, {force: true});

const station=image(root,320,192);
const next=random(32081);
const night=['192337','1c283e','202e46','25334e','2a3c54','34475d','405464'];
for(let y=0;y<155;y++) {
  const level=Math.min(5.99,Math.floor(y/2)*2/19),band=Math.floor(level);
  const color=[0,2,4].map(i=>{
    const a=parseInt(night[band].slice(i,i+2),16),b=parseInt(night[band+1].slice(i,i+2),16);
    return Math.round(a+(b-a)*(level-band));
  }).concat(255);
  station.rect(0,y,320,1,color);
}
for(let i=0;i<125;i++) {
  const x=Math.floor(next()*320),y=5+Math.floor(next()*79);
  station.point(x,y,x<165?'444f65':['536780','778aa2','98abb4'][i%3]);
}
for(const [x,y] of [[181,32],[228,18],[304,40]]) {
  station.rect(x-1,y,3,1,'8092ab'); station.rect(x,y-1,1,3,'8092ab'); station.point(x,y,'ccdbd9');
}
function ridge(points,color) {
  station.polygon([...points,[320,155],[0,155]],color);
}
ridge([[0,113],[31,103],[54,107],[93,85],[119,101],[155,80],[188,97],[217,63],[238,77],[247,72],[285,96],[310,78],[320,84]],'46566a');
for(const [x,y,w,h] of [[93,85,14,13],[155,80,15,15],[217,63,20,17],[248,72,13,12],[310,78,15,15]]) {
  station.polygon([[x-w,y+h],[x,y],[x+5,y+4],[x-2,y+5],[x+1,y+6],[x-8,y+h-4]],x<165?'536071':'74808a');
  station.polygon([[x,y],[x+w,y+h],[x+8,y+h-6],[x+5,y+h-5]],'39475e');
}
ridge([[0,130],[40,111],[85,129],[122,102],[165,121],[199,99],[220,105],[252,87],[279,109],[305,101],[320,106]],'324459');
ridge([[0,140],[54,127],[92,137],[139,119],[164,131],[203,118],[234,125],[268,114],[305,122],[320,115]],'293c4c');
for(let x=0;x<320;x+=3+Math.floor(next()*3)) {
  const y=Math.round(137+4*Math.sin(x/17)), h=4+Math.floor(next()*5);
  station.polygon([[x-3,y],[x,y-h],[x+4,y]],'233845');
}
station.rect(0,140,320,11,'354351'); station.rect(0,139,320,2,'566578');
station.rect(0,149,320,2,'293947'); station.rect(0,151,320,41,'46525d');
for(let y=155;y<192;y+=9) {
  station.rect(0,y,320,1,'3a4754');
  for(let x=(y%2)*16;x<320;x+=39) {station.line(x,y+1,x-2,y+8,'3d4955'); station.rect(x+3,y+2,6,1,'515c65');}
}
// Ground strap, signal receiver and lattice radio mast.
station.line(170,157,185,168,'28353e'); station.line(185,168,198,167,'28353e');
station.rect(158,155,32,3,'2b3846');
station.line(172,104,161,155,'64727c'); station.line(172,104,183,155,'8c999d');
for(let y=116;y<154;y+=7) {
  const half=Math.round((y-100)*.21);
  station.line(173-half,y,171+half,y,'9da6a4');
  station.line(173-half,y,172+half+1,y+6,'667782');
}
station.rect(171,100,3,45,'74838d'); station.rect(171,100,2,2,'e99885');
station.rect(164,111,17,2,'a1adae'); station.rect(167,107,11,2,'b3beb9');
station.rect(168,143,8,12,'475967'); station.rect(170,144,5,2,'91a09e');
for(const x of [160,180]) station.rect(x,154,5,3,'a6a499');
// The top plane of the field battery case begins at the icon's anchor.
station.ellipse(201,173,16,3,'2d3c49');
station.polygon([[185,159],[190,155],[212,155],[216,158],[212,162],[185,162]],'8d9a8e');
station.rect(185,159,28,13,'5d726f'); station.rect(210,159,5,13,'435a5d');
station.rect(186,160,23,1,'b7b8a2'); station.rect(189,163,12,5,'374b53');
for(let x=190;x<199;x+=3) station.rect(x,164,2,2,'a5bc88');
station.rect(204,162,3,4,'b8af88'); station.rect(187,170,25,2,'344b51');
// A cup rotor is viewed slightly from above, with a slim tripod clear of the ridge.
station.ellipse(250,160,15,2,'34434e');
for(const dx of [-12,12]) {station.line(250,139,250+dx,159,'a5b0ad'); station.rect(248+dx,159,5,2,'768785');}
station.rect(249,84,3,75,'657780'); station.rect(249,87,1,73,'abb9b9');
for(let y=109;y<142;y+=12) station.rect(249,y,3,3,'b57a76');
station.line(238,86,250,83,'abb8b7'); station.line(250,83,264,86,'b5c2bf'); station.line(250,83,249,90,'c0cac4');
for(const [x,y] of [[238,86],[264,86],[249,90]]) {
  station.ellipse(x,y,4,2,'455d6d'); station.rect(x-3,y-1,6,1,'b6c6c3'); station.rect(x-2,y,5,1,'879da3');
}
station.rect(249,82,3,3,'c6cebf');
// The slatted thermometer shelter is mounted on four short legs.
station.ellipse(292,171,15,2,'34434e');
for(const x of [281,286,297,302]) station.rect(x,161,2,10,'7c8585');
station.rect(281,149,23,15,'789197');
station.rect(282,149,15,15,'b6c4bf');
for(let y=151;y<163;y+=3) {
  station.rect(283,y,12,1,'687d87'); station.rect(298,y,5,1,'58727c');
}
station.polygon([[277,149],[282,145],[302,145],[307,149],[303,151],[278,151]],'a7b7b6');
station.line(282,145,301,145,'d1d4c6'); station.rect(280,164,24,2,'596d74');
await station.save('station');

const icons=image(root,72,12);
const outline='283946', pale='cbede2', aqua='97d4db';
for(const [x,h] of [[1,3],[4,5],[7,8],[10,10]]) {
  icons.rect(x-1,11-h,3,h+1,outline); icons.rect(x,10-h,2,h,aqua); icons.point(x,10-h,'e1eee2');
}
icons.rect(12,3,11,7,outline); icons.rect(13,3,9,6,pale); icons.rect(14,4,7,4,outline);
icons.rect(22,5,2,2,'bad2c1'); icons.rect(15,5,4,2,'a3cf96');
icons.polygon([[30,0],[36,11],[24,11]],'ad5258');
icons.polygon([[30,1],[35,10],[25,10]],'ffca6b'); icons.rect(29,4,2,3,'843f47'); icons.rect(29,8,2,1,'843f47');
icons.line(37,6,41,10,outline); icons.line(41,10,47,2,outline);
for(const dy of [0,1]) {icons.line(37,5+dy,41,9+dy,'b0e7a8'); icons.line(41,9+dy,46,2+dy,'b0e7a8');}
for(const [y,len] of [[3,8],[6,10],[9,6]]) {
  icons.line(48,y,48+len-2,y,aqua); icons.line(48+len-2,y,48+len,y-2,pale);
  icons.point(48+len-1,y-3,pale);
}
icons.rect(64,0,4,8,outline); icons.rect(65,1,2,7,'e4e0c8');
icons.ellipse(66,8,3,3,'e2e1ca'); icons.ellipse(66,8,2,2,'db8f77'); icons.rect(65,4,2,5,'e2947b');
for(let y=2;y<8;y+=2) icons.rect(69,y,2,1,'a8c6cc');
await icons.save('icons');
