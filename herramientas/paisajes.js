// Paisajes de bloques para los fondos de la app: mundo, luz por bloques y rayos, todo generado aquí con texturas propias de 16x16.
const fs=require('fs');const esc=process.argv[2],W=+(process.argv[3]||360),H=Math.round(W*+(process.env.R||2.19)),SS=+(process.argv[4]||1);
const h=(x,y=0,z=0)=>{let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,1274126177);n=Math.imul(n^n>>>13,1103515245);return((n^n>>>16)>>>0)/4294967296};
const sm=t=>t*t*(3-2*t),mix=(a,b,k)=>a+(b-a)*k;
const n2=(x,y,s=0)=>{const i=Math.floor(x),j=Math.floor(y),f=sm(x-i),g=sm(y-j);return mix(mix(h(i,j,s),h(i+1,j,s),f),mix(h(i,j+1,s),h(i+1,j+1,s),f),g)};
const n3=(x,y,z,s=0)=>{const k=Math.floor(z),f=sm(z-k);return mix(n2(x+k*17.3,y+k*31.7,s),n2(x+(k+1)*17.3,y+(k+1)*31.7,s),f)};
const fb=(x,y,s)=>n2(x,y,s)*.55+n2(x*2.1,y*2.1,s+1)*.28+n2(x*4.3,y*4.3,s+2)*.17;
const X=176,Y=112,Z=240,B=new Uint8Array(X*Y*Z),ix=(x,y,z)=>x+X*(z+Z*y),dentro=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z;
const get=(x,y,z)=>dentro(x,y,z)?B[ix(x,y,z)]:0,put=(x,y,z,b)=>{x|=0;y|=0;z|=0;if(dentro(x,y,z))B[ix(x,y,z)]=b};
const hex=s=>[1,3,5].map(i=>Math.pow(parseInt(s.slice(i,i+2),16)/255,2.2));
const P=(...c)=>c.map(hex);
const hit={};
// --- bloques ---
const T={};let nid=1;const def=(n,o)=>{o.id=nid++;o.n=n;T[n]=o;T[o.id]=o};
const ruido=(pal,s,k=1)=>(u,v,x,y,z)=>pal[Math.min(pal.length-1,Math.floor(Math.pow(h(u+16*(s*7),v,s),k)*pal.length))];
const pasto=ruido(P('#5d9c35','#69ab3c','#74b844','#559130','#7cc24b'),1),tierra=ruido(P('#79553a','#866043','#94694a','#6b4a31','#8a6a50'),2),piedra=(u,v)=>{const p=P('#7f7f7f','#8a8a8a','#747474','#929292');const k=h((u/3)|0,v,5)*.6+h(u,v,6)*.4;return p[Math.min(3,Math.floor(k*4))]};
const mena=(cs)=>(u,v)=>{const pts=[[3,3],[10,2],[6,8],[12,9],[3,12],[9,13]];for(const[a,b]of pts){const dx=u-a,dy=v-b;if(dx>=0&&dx<3&&dy>=0&&dy<3&&!(dx==2&&dy==2)&&!(dx==0&&dy==0&&a%2))return cs[dx+dy==0?2:dx+dy>2?0:1]}return piedra(u,v)};
const ladr=(cs,ju,aw=8,al=4)=>(u,v)=>{const f=(v/al)|0,q=(u+(f%2)*(aw/2))%aw;return v%al==al-1||q==aw-1?ju:cs[Math.floor(h(((u+(f%2)*(aw/2))/aw)|0,f,3+(h(u,v,9)>.7?1:0))*cs.length)]};
def('pasto',{c:(u,v,x,y,z,f)=>f==2?pasto(u,v):f==3?tierra(u,v):v<3+h(u,1,3)*2.2?pasto(u,v):tierra(u,v)});
def('tierra',{c:tierra});def('piedra',{c:piedra});
const bald=(u,v)=>{const g=[[0,0,5,4],[6,0,5,5],[12,0,4,4],[0,5,4,5],[5,6,6,4],[12,5,4,5],[0,11,6,5],[7,11,4,5],[12,11,4,5]],p=P('#5b5b5b','#7b7b7b','#8b8b8b','#9b9b9b');for(const[a,b,w,l]of g)if(u>=a&&u<a+w&&v>=b&&v<b+l)return p[v==b||u==a?3:v==b+l-1?1:1+Math.floor(h(u,v,7)*2)];return p[0]};
def('adoquin',{c:bald});
const cort=P('#5b4526','#6d5431','#4c391f','#7a6039');
def('tronco',{c:(u,v,x,y,z,f)=>f>1&&f<4?P('#b18f55','#8f7040','#5b4526')[u<1||v<1||u>14||v>14?2:(Math.max(Math.abs(u-7.5),Math.abs(v-7.5))|0)%2]:cort[Math.floor(h(u,(v/5)|0,8)*4)]});
def('hojas',{c:(u,v)=>P('#2f6b1e','#3b7f26','#4a962f','#1f4d14','#57a838')[Math.floor(h(u,v,10)*5)],trans:1});
def('hojas2',{c:(u,v)=>P('#d987b4','#ec9fc8','#f7bcdb','#b9679a','#ffd3ea')[Math.floor(h(u,v,10)*5)],trans:1});
def('tabla',{c:(u,v)=>v%4==3?hex('#6e5432'):P('#a8854f','#b8945a','#9c7a46')[Math.floor(h((u/3)|0,(v/4|0)*3+(h(u,v)>.8?1:0),11)*3)]});
def('tabla2',{c:(u,v)=>v%4==3?hex('#2f2012'):P('#5a4024','#654a2b','#50381f')[Math.floor(h((u/3)|0,(v/4|0)*3,12)*3)]});
def('vidrio',{c:(u,v)=>u<1||v<1||u>14||v>14||u==8||v==8?hex('#7a5a35'):hex('#ffcf73'),em:[1,.62,.25],lz:9,gl:(u,v)=>u<1||v<1||u>14||v>14||u==8||v==8?0:1.5});
def('farol',{c:(u,v)=>u<2||v<2||u>13||v>13?hex('#4a3a2a'):P('#ffe9a8','#ffd37a','#fff6d8')[Math.floor(h(u,v,13)*3)],em:[1,.66,.3],lz:15,gl:(u,v)=>u<2||v<2||u>13||v>13?.15:1.9});
def('arena',{c:ruido(P('#dccf9f','#e6dbb0','#d1c390','#eee4bf'),14)});
def('agua',{c:()=>hex('#2f5fd0'),agua:1});
def('lava',{c:(u,v,x,y,z)=>P('#a82c05','#cf4708','#e8650f','#f78f1e','#ffc044')[Math.min(4,Math.floor((n2((u+x*16)/11,(v+z*16+y*16)/9,15)*.86+h((u/2)|0,(v/2)|0,16)*.14)*5))],em:[1,.42,.1],lz:15,gl:()=>1.0});
def('diamante',{c:mena(P('#1fb5b0','#4de8e2','#c9fffb')),gl:(u,v)=>mena([0,0,0].map(()=>1))(u,v)===1?.75:0});def('oro',{c:mena(P('#d49a1c','#fcdc4a','#fff7b0'))});def('hierro',{c:mena(P('#af8e77','#d8af93','#f3d8c6'))});def('rojo',{c:mena(P('#8c0b0b','#e01b1b','#ff6b5e')),gl:()=>.12});def('esmeralda',{c:mena(P('#0f9a45','#2fe07a','#b0ffd0'))});def('carbon',{c:mena(P('#1d1d1d','#2e2e2e','#4a4a4a'))});
const infr=ruido(P('#6b2a2a','#7c3434','#5b2020','#8a4040','#4b1818'),17);def('infierno',{c:infr});
def('ladrillo',{c:ladr(P('#3a1a20','#43202a','#31151a'),hex('#1c0a0e'))});
def('luz',{c:(u,v)=>P('#ffd98a','#fff2c0','#c98f3e','#a8702a','#ffe7a0')[Math.floor(h((u/2)|0,(v/2)|0,18)*5)],em:[1,.75,.4],lz:15,gl:()=>1.3});
def('almas',{c:ruido(P('#4a372c','#574236','#3b2b22','#634d40'),19)});
def('fin',{c:(u,v)=>P('#dcdc9f','#e8e8b4','#cfcf90','#c0c080')[Math.floor((h((u/2)|0,v,20)*.7+h(u,v,21)*.3)*4)]});
def('obsidiana',{c:(u,v)=>P('#0f0a18','#1a1128','#2b1c44','#130c20')[Math.floor(h((u/2)|0,(v/2)|0,22)*4)]});
def('purpura',{c:ladr(P('#a87ba8','#b58ab5','#9d6f9d'),hex('#7d527d'),8,8)});
def('cristal',{c:(u,v)=>P('#ff8bf0','#ffd0fb','#e05cd8')[(u+v>>2)%3],em:[1,.4,.95],lz:15,gl:()=>1.8});
def('vara',{c:()=>hex('#fff4e0'),em:[1,.85,.9],lz:14,gl:()=>1.6});
def('coral',{c:(u,v)=>P('#6b4a78','#7d5a8a','#5a3c66')[Math.floor(h(u,v,23)*3)]});def('florfin',{c:(u,v)=>P('#e8d8f0','#c9a8dc','#a57fbf')[Math.floor(h(u,v,24)*3)],gl:()=>.1});
def('portal',{c:(u,v,x,y)=>P('#7a2be0','#9a4cff','#5a16b0','#c08bff')[Math.floor(n2((u+x*16)/3,(v+y*16)/3,25)*4)],em:[.6,.25,1],lz:12,gl:()=>1.2});
def('nieve',{c:ruido(P('#f2fbfb','#ffffff','#e4f0f2'),26)});
def('musgo',{c:(u,v)=>h(u>>1,v>>1,27)>.5?pasto(u,v):bald(u,v)});
// plantas en cruz: dibujo de 16 de ancho
const cruz=(n,fn,o={})=>def(n,{cruz:fn,...o});
cruz('hierba',(u,v)=>{const a=h(u,1,30)*11+2;return v>=a&&(u%2||h(u,2,30)>.35)?P('#4d8c2b','#64a83a','#7cc24b')[Math.floor(h(u,v,31)*3)]:null});
const flor=(n,c1,c2)=>cruz(n,(u,v)=>{const dx=Math.abs(u-7.5),dy=Math.abs(v-5.5);if(dx<1&&dy<1)return hex(c2);if(dx+dy<3.6&&v>2)return hex(c1);if((u==7||u==8)&&v>8)return hex('#3f7d24');if(v>10&&v<13&&dx<3)return hex('#4d8c2b');return null});
flor('amapola','#e0302a','#3a1010');flor('diente','#ffd92e','#e8a010');flor('azul','#5a8cff','#fff3a0');flor('blanca','#f5f5f5','#ffd92e');
cruz('antorcha',(u,v)=>{if((u==7||u==8)&&v>6)return hex(v<8?'#ffe9a0':u==7?'#8a6a3e':'#6b4f2c');if(u>5&&u<10&&v>4&&v<8)return hex('#ffb52e');return null},{em:[1,.6,.25],lz:14,gl:(u,v)=>v<8?2.2:.4});
cruz('fuego',(u,v)=>{const a=n2(u/2.5,3,33)*12;return v>a?P('#ff7a1a','#ffb52e','#ffe27a')[Math.floor(h(u,v,34)*2.99)]:null},{em:[1,.5,.15],lz:15,gl:()=>2});
// --- piezas ---
const arbol=(x,y,z,a=5,hj='hojas')=>{for(let i=0;i<a;i++)put(x,y+i,z,T.tronco.id);for(let j=-2;j<=1;j++)for(let i=-2;i<=2;i++)for(let k=-2;k<=2;k++){const r=j<0?2:1;if(Math.abs(i)>r||Math.abs(k)>r)continue;if(Math.abs(i)==r&&Math.abs(k)==r&&(j==1||h(x+i,j,z+k)>.5))continue;if(!get(x+i,y+a+j,z+k))put(x+i,y+a+j,z+k,T[hj].id)}};
const caja=(x,y,z,a,b,c,t)=>{for(let i=0;i<a;i++)for(let j=0;j<b;j++)for(let k=0;k<c;k++)put(x+i,y+j,z+k,t?T[t].id:0)};
const casa=(x,y,z,a,c)=>{for(let j=1;j<8;j++)caja(x,y-j,z,a,1,c,'adoquin');caja(x,y,z,a,4,c,'tabla');caja(x+1,y,z+1,a-2,4,c-2,0);for(const[i,k]of[[0,0],[a-1,0],[0,c-1],[a-1,c-1]])caja(x+i,y,z+k,1,4,1,'tronco');const m=a>>1;caja(x+m,y,z,1,2,1,0);for(const i of[1,2,a-3,a-2])if(i!=m)put(x+i,y+1,z,T.vidrio.id),put(x+i,y+2,z,T.vidrio.id);for(let k=2;k<c-2;k++)for(const i of[0,a-1])put(x+i,y+1,z+k,T.vidrio.id),put(x+i,y+2,z+k,T.vidrio.id);
 for(let j=0;j<=m+1;j++){for(let k=-1;k<=c;k++){put(x-1+j,y+4+j-(j?1:1),z+k,T.tabla2.id);put(x+a-j,y+3+j,z+k,T.tabla2.id)}for(let i=j;i<a-j;i++)for(const k of[0,c-1])if(j<=m&&i>=j&&i<a-j)put(x+i,y+3+j,z+k,T.tabla.id)}put(x+m,y+4,z,T.vidrio.id)};
const alt=new Int16Array(X*Z);
function terreno(f,cap='pasto'){for(let x=0;x<X;x++)for(let z=0;z<Z;z++){const a=Math.max(1,Math.round(f(x,z)));alt[x+X*z]=a;for(let y=0;y<=a;y++)put(x,y,z,y==a?T[cap].id:y>a-3?T.tierra.id:T.piedra.id)}}
const A=(x,z)=>alt[(x|0)+X*(z|0)];
const nivel=(n,arena=1)=>{for(let x=0;x<X;x++)for(let z=0;z<Z;z++){const a=A(x,z);if(arena&&a<=n+0&&a>n-6)put(x,a,z,T.arena.id);for(let y=a+1;y<=n;y++)put(x,y,z,T.agua.id)}};
// --- escenas ---
const E={cam:[88,50,8],mira:[88,44,90],fov:62,sol:null,amb:[0,0,0],niebla:[0,0,0],nd:300,cielo:()=>[0,0,0],exp:1,nubes:0};
const plantas=(p)=>{for(let x=0;x<X;x++)for(let z=0;z<Z;z++){const a=A(x,z);if(get(x,a,z)!=T.pasto.id||get(x,a+1,z))continue;const r=h(x,z,40);if(r<.17)put(x,a+1,z,T.hierba.id);else if(r<.17+p&&n2(x/7,z/7,41)>.45)put(x,a+1,z,T[['amapola','diente','azul','blanca'][Math.floor(n2(x/9,z/9,42)*3.99)]].id)}};
const grad=(d,arr)=>{const t=d[1];for(let i=1;i<arr.length;i++)if(t<arr[i][0]){const k=Math.max(0,(t-arr[i-1][0])/(arr[i][0]-arr[i-1][0]));return arr[i-1][1].map((c,j)=>mix(c,arr[i][1][j],k))}return arr[arr.length-1][1].slice()};
const cuadro=(d,s,t)=>{ // disco cuadrado en la direccion s; devuelve coords -1..1
  const nx=[s[2],0,-s[0]],l=Math.hypot(...nx);nx[0]/=l;nx[2]/=l;const ny=[s[1]*nx[2]-s[2]*nx[1],s[2]*nx[0]-s[0]*nx[2],s[0]*nx[1]-s[1]*nx[0]],c=d[0]*s[0]+d[1]*s[1]+d[2]*s[2];if(c<=0)return[9,9];return[(d[0]*nx[0]+d[2]*nx[2])/c/t,(d[0]*ny[0]+d[1]*ny[1]+d[2]*ny[2])/c/t]};
const norm=v=>{const l=Math.hypot(...v);return v.map(c=>c/l)};
const estrellas=(d,c,dens=.985)=>{const a=Math.floor(Math.atan2(d[0],d[2])*90),b=Math.floor(d[1]*90);const r=h(a,b,50);if(r>dens&&d[1]>.02){const k=(r-dens)/(1-dens)*1.1;c[0]+=k;c[1]+=k;c[2]+=k*1.1}};
const valle=(x,z)=>{const c=88+Math.sin(z/26)*13,d=Math.abs(x-c);const base=31+fb(x/30,z/30,2)*12+Math.pow(Math.max(0,d-9)/60,1.25)*46+Math.max(0,z-120)*.14*fb(x/26,z/26,8)*2;return d<8?mix(25,base,sm(d/8)):base};
function pradera(noche){
  terreno(valle);nivel(29);
  for(let i=0;i<620;i++){const x=6+h(i,1,60)*(X-12)|0,z=26+h(i,2,60)*(Z-34)|0,a=A(x,z);if(a<31||get(x,a,z)!=T.pasto.id||Math.abs(x-88)<9&&z<60||n2(x/16,z/16,61)<.42)continue;arbol(x,a+1,z,4+h(i,3,60)*3|0,!noche&&n2(x/22,z/22,62)>.64?'hojas2':'hojas')}
  // cumbres de piedra y nieve
  for(let x=0;x<X;x++)for(let z=0;z<Z;z++){const a=A(x,z);if(a>62)for(let y=a;y>54;y--)put(x,y,z,y==a&&a>70?T.nieve.id:T.piedra.id)}
  const pone=(x,z,a,c)=>{let m=0;for(let i=0;i<a;i++)for(let k=0;k<c;k++)m=Math.max(m,A(x+i,z+k));for(let i=-2;i<a+2;i++)for(let k=-3;k<c+2;k++)for(let y=m+1;y<m+14;y++)put(x+i,y,z+k,0);casa(x,m+1,z,a,c);return m+1};
  if(noche){for(const[x,z,a,c]of[[62,50,7,8],[105,56,9,8],[58,76,9,8],[108,84,7,7],[62,104,9,8],[112,110,7,8]])pone(x,z,a,c);
    for(let i=0;i<30;i++){const z=26+i*5,x=(88+Math.sin(z/26)*13+(i%2?12:-12))|0,a=A(x,z);if(get(x,a+1,z)&&!T[get(x,a+1,z)].cruz)continue;caja(x,a+1,z,1,3,1,'tronco');put(x,a+4,z,T.farol.id)}}
  else pone(106,66,9,8);
  // puente
  const pz=noche?66:92;for(let x=66;x<112;x++){const a=33;if(get(x,a,pz)&&get(x,a,pz)!=T.agua.id&&get(x,a+1,pz))continue;for(let k=0;k<4;k++){put(x,a,pz+k,T.tabla.id)}if(x%6==0){put(x,a+1,pz,T.tronco.id);put(x,a+2,pz,noche?T.farol.id:T.tronco.id);for(let y=a-1;y>20;y--)if(!get(x,y,pz)||get(x,y,pz)==T.agua.id)put(x,y,pz,T.tronco.id)}else put(x,a+1,pz,T.tabla2.id)}
  plantas(.2);E.cam=[90,45,4];E.mira=[92,41,80];E.fov=68;E.agua=1;
  if(!noche){const s=norm([-.42,.5,.55]);E.sol=s;E.sc=[2.5,2.2,1.7];E.amb=[.5,.66,.95];E.niebla=hex('#a9d2f2');E.nd=430;E.nubes=1;E.exp=.86;const vs=norm([-.13,.42,.84]);
    E.cielo=(d)=>{const c=grad(d,[[-.1,hex('#cfe8f7')],[.05,hex('#c3e2f7')],[.3,hex('#7db8f0')],[.8,hex('#4a90e2')]]);const[a,b]=cuadro(d,vs,.056);const m=Math.max(Math.abs(a),Math.abs(b));if(m<1)return m<.72?[4,3.9,3.2]:[3.2,2.8,1.6];const r=Math.hypot(a,b);const g=.55*Math.exp(-r*.22);c[0]+=g;c[1]+=g*.9;c[2]+=g*.6;return c}}
  else{const s=norm([.35,.62,.5]);E.sol=s;E.sc=[.16,.22,.42];E.amb=[.045,.07,.16];E.niebla=hex('#16204a');E.nd=210;E.nubes=.12;E.exp=1.25;const vs=norm([.12,.42,.83]);
    E.cielo=(d)=>{const c=grad(d,[[-.1,hex('#2a2f6a')],[.08,hex('#27306e')],[.35,hex('#111a45')],[.9,hex('#070b24')]]);const[a,b]=cuadro(d,vs,.052),m=Math.max(Math.abs(a),Math.abs(b));if(m<1){const u=(a+1)*4|0,v=(b+1)*4|0;const k=[[2,2],[5,1],[5,2],[3,5],[4,5],[6,5]].some(q=>q[0]==u&&q[1]==v)?.62:1;return[1.5*k,1.6*k,1.9*k]}estrellas(d,c);const g=.16*Math.exp(-Math.hypot(a,b)*.3);c[0]+=g*.7;c[1]+=g*.8;c[2]+=g*1.3;return c}}
}
function mina(){
  for(let x=0;x<X;x++)for(let y=0;y<Y;y++)for(let z=0;z<150;z++){const cx=88+Math.sin(z/20)*7,cy=46+Math.sin(z/33)*4,dx=(x-cx)/(20+n2(z/14,1,3)*12),dy=(y-cy)/(24+n2(z/17,5,3)*12),r=Math.hypot(dx,dy)+(n3(x/9,y/9,z/9,4)-.5)*.75+(n3(x/3.5,y/3.5,z/3.5,6)-.5)*.16;if(r>1||z>142)put(x,y,z,T.piedra.id)}
  for(let x=0;x<X;x++)for(let z=0;z<150;z++)for(let y=0;y<27;y++)if(!get(x,y,z))put(x,y,z,Math.abs(x-88-Math.sin(z/20)*7)<9+n2(x/6,z/6,9)*5&&z>34?T.lava.id:T.piedra.id);
  const veta=(t,n,s,g)=>{for(let i=0;i<n;i++){let x=40+h(i,1,s)*96|0,y=20+h(i,2,s)*60|0,z=10+h(i,3,s)*125|0;for(let j=0;j<g;j++){if(get(x,y,z)==T.piedra.id)put(x,y,z,T[t].id);x+=Math.round(h(i,j,s+1)*2-1);y+=Math.round(h(i,j,s+2)*2-1);z+=Math.round(h(i,j,s+3)*2-1)}}};
  veta('carbon',420,70,9);veta('hierro',330,74,7);veta('oro',500,78,7);veta('rojo',420,82,7);veta('diamante',1100,86,8);veta('esmeralda',90,90,3);
  // andamios, puente y antorchas
  for(const z of[58,92]){for(let x=48;x<130;x++)for(let k=0;k<3;k++)if(!get(x,38,z+k))put(x,38,z+k,T.tabla.id);for(let x=50;x<128;x+=8){for(let y=37;y>20;y--)if(!get(x,y,z+1)||get(x,y,z+1)==T.lava.id)put(x,y,z+1,T.tronco.id);if(!get(x,39,z)){put(x,39,z,T.tronco.id);put(x,40,z,T.antorcha.id)}}}
  // cascada de lava
  for(let y=26;y<74;y++)for(let i=0;i<3;i++)for(let k=0;k<2;k++)if(!get(76+i,y,116+k))put(76+i,y,116+k,T.lava.id);
  let n=0;for(let i=0;i<5000&&n<95;i++){const x=50+h(i,1,95)*78|0,y=28+h(i,2,95)*38|0,z=14+h(i,3,95)*118|0;if(!get(x,y,z)&&get(x,y-1,z)==T.piedra.id){put(x,y,z,T.antorcha.id);n++}}
  E.cam=[88,47,6];E.mira=[90,42.5,80];E.fov=70;E.niebla=[.035,.018,.03];E.nd=210;E.amb=[.13,.14,.2];E.exp=1.35;E.min=1;E.cielo=()=>[.02,.012,.02]}
function nether(){
  for(let x=0;x<X;x++)for(let z=0;z<Z;z++){const c=88+Math.sin(z/30)*8,d=Math.abs(x-c),s=18+fb(x/20,z/20,3)*20+Math.pow(Math.max(0,d-24)/36,1.4)*46-(d<22?10:0),t=100-fb(x/16,z/16,7)*30-Math.pow(Math.max(0,d-20)/50,1.5)*30;for(let y=0;y<Y;y++){if(y<s||y>t)put(x,y,z,y<s&&y>s-2&&n2(x/9,z/9,8)>.6?T.almas.id:T.infierno.id);else if(y<27)put(x,y,z,T.lava.id)}
    if(h(x,z,9)>.9985||n2(x/4,z/4,10)>.93){const y=Math.floor(t);for(let j=0;j<1+h(x,z,11)*5;j++)put(x,y-j,z,T.luz.id)}}
  // fortaleza: puente con arcos y torres
  const z0=96;for(let x=20;x<158;x++){for(let k=0;k<8;k++){put(x,52,z0+k,T.ladrillo.id);put(x,51,z0+k,T.ladrillo.id)}for(const k of[0,7]){put(x,53,z0+k,T.ladrillo.id);if(x%3)put(x,54,z0+k,T.ladrillo.id)}const m=((x-20)%22);for(let k=1;k<7;k++){if(m<5)caja(x,16,z0+k,1,35,1,'ladrillo');else{const q=Math.abs(m-13.5),arc=50-Math.round(Math.max(0,q-3)*Math.max(0,q-3)*.32);for(let y=arc;y<51;y++)put(x,y,z0+k,T.ladrillo.id)}}}
  for(const[x,al]of[[60,30],[112,22]]){caja(x,52,z0-2,12,al,12,'ladrillo');caja(x+2,53,z0,8,al-3,8,0);for(let i=0;i<12;i+=2)for(const k of[0,11])caja(x+i,52+al,z0-2+k,1,2,1,'ladrillo');for(let y=60;y<52+al-3;y+=8)for(const i of[3,8]){caja(x+i,y,z0-2,1,3,1,0);put(x+i,y+1,z0-1,T.luz.id)}caja(x+4,53,z0-2,4,6,1,0);put(x+3,56,z0-3,T.luz.id);put(x+8,56,z0-3,T.luz.id)}
  // portal
  const px=74,pz=40;let py=30;while(get(px+2,py,pz)&&py<60)py++;py=Math.max(py,31);caja(px-2,py-2,pz-2,9,2,6,'infierno');caja(px-2,20,pz-2,9,py-21,6,'infierno');caja(px,py,pz,5,7,1,'obsidiana');caja(px+1,py+1,pz,3,5,1,'portal');
  for(const[x,z,t]of[[104,70,3],[52,84,2],[128,120,4]]){for(let i=0;i<t;i++)for(let y=27;y<98;y++)if(!get(x+i,y,z))put(x+i,y,z,T.lava.id)}
  let n=0;for(let i=0;i<4000&&n<26;i++){const x=40+h(i,1,96)*96|0,z=20+h(i,2,96)*70|0;for(let y=28;y<50;y++)if(!get(x,y,z)&&get(x,y-1,z)==T.infierno.id){put(x,y,z,T.fuego.id);n++;break}}
  E.cam=[88,53,4];E.mira=[86,49,80];E.fov=70;E.niebla=hex('#5a1712');E.nd=190;E.amb=[.2,.07,.06];E.exp=1.05;E.min=1;E.cielo=()=>hex('#4a100e')}
function fin(){
  const isla=(cx,cy,cz,r,al)=>{for(let x=cx-r;x<=cx+r;x++)for(let z=cz-r;z<=cz+r;z++){const d=Math.hypot(x-cx,z-cz)/r+(n2(x/6,z/6,3)-.5)*.35;if(d>1)continue;const t=Math.round(cy+(1-d)*3+n2(x/8,z/8,5)*3),b=Math.round(cy-(1-d*d)*al*(.6+n2(x/4,z/4,6)*.7));for(let y=b;y<=t;y++)put(x,y,z,T.fin.id);if(x>=0&&z>=0&&x<X&&z<Z)alt[x+X*z]=t}};
  isla(88,38,30,24,18);isla(88,36,125,52,26);isla(30,52,90,15,12);isla(146,58,104,17,14);isla(52,26,60,9,8);isla(128,30,62,11,9);isla(118,74,150,9,8);isla(56,80,170,12,9);
  for(const[x,z,a,r]of[[66,112,40,3],[108,106,52,3],[88,142,62,4],[48,132,34,3],[126,134,44,3],[96,160,50,3]]){const y=A(x,z)||38;for(let i=-r;i<=r;i++)for(let k=-r;k<=r;k++)if(i*i+k*k<=r*r+1)for(let j=y-4;j<y+a;j++)put(x+i,j,z+k,T.obsidiana.id);put(x,y+a,z,T.obsidiana.id);caja(x-1,y+a+2,z-1,2,2,2,'cristal');for(const[i,k]of[[-2,-2],[2,-2],[-2,2],[2,2]])put(x+i,y+a,z+k,T.vara.id)}
  const cor=(x,y,z,n)=>{for(let i=0;i<n;i++)put(x,y+i,z,T.coral.id);let t=y+n;for(const[i,k]of[[1,0],[-1,0],[0,1]])if(h(x+i,y,z+k)>.3){const l=2+h(x,i,k)*3|0,b=y+(n*.5|0)+(i+1);put(x+i,b,z+k,T.coral.id);for(let j=0;j<l;j++)put(x+i*2,b+j,z+k*2,T.coral.id);put(x+i*2,b+l,z+k*2,T.florfin.id)}put(x,t,z,T.florfin.id)};
  for(const[x,z,n]of[[72,34,8],[104,32,10],[78,48,6],[112,40,6],[66,22,5],[30,88,7],[146,100,8],[36,94,5],[62,100,7],[104,122,6],[74,130,8],[118,118,7]])cor(x,A(x,z)+1,z,n);
  // ciudad flotante
  const cx=146,cz=104,y=A(cx,cz);caja(cx-3,y,cz-3,7,18,7,'purpura');caja(cx-5,y+18,cz-5,11,2,11,'purpura');caja(cx-4,y+20,cz-4,9,7,9,'purpura');caja(cx-5,y+27,cz-5,11,1,11,'purpura');for(const j of[5,11,22])for(const i of[-1,1])put(cx+i,y+j,cz-(j>18?5:4)+(j>18?1:1),T.vara.id);
  E.cam=[88,49,3];E.mira=[89,47.5,80];E.fov=68;E.niebla=hex('#1a1030');E.nd=330;E.amb=[.27,.22,.38];E.sol=norm([-.4,.75,-.35]);E.sc=[.4,.34,.5];E.exp=1.05;
  E.cielo=d=>{const c=grad(d,[[-.5,hex('#0b0616')],[0,hex('#2a1648')],[.35,hex('#1a0e30')],[.9,hex('#0d0718')]]);const a=Math.floor(Math.atan2(d[0],d[2])*46),b=Math.floor(d[1]*46);const n=n2(a/5,b/5,52)*.5+h(a,b,53)*.5;const k=n>.62?(n-.62)*.32:0;c[0]+=k*.8;c[1]+=k*.45;c[2]+=k*1.2;estrellas(d,c,.993);const v=Math.exp(-Math.pow((d[1]-.35-d[0]*.4)*4,2))*.05*n2(d[0]*6,d[1]*6,54);c[0]+=v*2;c[1]+=v*.6;c[2]+=v*2.6;return c}}
({pradera:()=>pradera(0),aldea:()=>pradera(1),mina,nether,fin})[esc]();
const cz=norm([0,1,2].map(i=>E.mira[i]-E.cam[i])),cx=norm([cz[2],0,-cz[0]]),cy=[cz[1]*cx[2]-cz[2]*cx[1],cz[2]*cx[0]-cz[0]*cx[2],cz[0]*cx[1]-cz[1]*cx[0]],tn=Math.tan(E.fov*Math.PI/360);
const mirar=(u,v)=>{u=(u*2-1)*tn*W/H;v=(1-v*2)*tn;return norm([cz[0]+cx[0]*u+cy[0]*v,cz[1]+cx[1]*u+cy[1]*v,cz[2]+cx[2]*u+cy[2]*v]).map(q=>Math.abs(q)<1e-7?1e-7:q)};
if(esc=='mina')for(const[u,v,t,g]of[[.06,.3,'diamante',7],[.93,.44,'diamante',8],[.12,.62,'diamante',5],[.8,.2,'diamante',7],[.3,.15,'oro',8],[.9,.3,'rojo',7],[.05,.47,'oro',6],[.62,.1,'esmeralda',4],[.2,.8,'rojo',5],[.96,.6,'hierro',6],[.45,.22,'diamante',5],[.1,.13,'carbon',7],[.35,.92,'diamante',4]]){if(!rayo(E.cam,mirar(u,v),200,true))continue;let q=[hit.x,hit.y,hit.z];const cen=q;for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)for(let k=-2;k<3;k++)if(i*i+j*j+k*k<4.2&&get(cen[0]+i,cen[1]+j,cen[2]+k)==T.piedra.id&&h(cen[0]+i,cen[1]+j,cen[2]+k)<g/13)put(cen[0]+i,cen[1]+j,cen[2]+k,T[t].id)}
// --- luz por bloques ---
const op=new Uint8Array(256);for(let i=1;i<nid;i++)op[i]=T[i].cruz?0:T[i].agua?0:1;
const sky=new Float32Array(B.length),L=[0,1,2].map(()=>new Float32Array(B.length));
{let q=[];if(!E.min){for(let x=0;x<X;x++)for(let z=0;z<Z;z++){let l=1;for(let y=Y-1;y>=0;y--){const b=B[ix(x,y,z)];if(op[b]){if(T[b].trans)l*=.0;else l=0}if(l<=0)break;sky[ix(x,y,z)]=l}}
  let cur=[];for(let i=0;i<B.length;i++)if(sky[i]==1)cur.push(i);const V=[1,-1,X,-X,X*Z,-X*Z];for(let p=0;p<12;p++){const nx=[];for(const i of cur){const l=sky[i]*.82;for(const d of V){const j=i+d;if(j<0||j>=B.length||op[B[j]]||sky[j]>=l)continue;sky[j]=l;nx.push(j)}}cur=nx}}
 const V=[1,-1,X,-X,X*Z,-X*Z];const gr={};for(let i=0;i<B.length;i++){const t=T[B[i]];if(t&&t.em){const k=t.em.join()+','+t.lz;(gr[k]=gr[k]||[]).push(i)}}
 for(const k in gr){const[r,g,b,lz]=k.split(',').map(Number),m=new Uint8Array(B.length);let cur=gr[k];for(const i of cur)m[i]=lz;for(let l=lz-1;l>0;l--){const nx=[];for(const i of cur)for(const d of V){const j=i+d;if(j<0||j>=B.length||m[j]||op[B[j]])continue;m[j]=l;nx.push(j)}cur=nx}
  for(let i=0;i<m.length;i++)if(m[i]){const v=Math.pow(m[i]/15,2.1);L[0][i]+=v*r;L[1][i]+=v*g;L[2][i]+=v*b}}}
// --- rayos ---

function rayo(o,d,max,sombra){let x=Math.floor(o[0]),y=Math.floor(o[1]),z=Math.floor(o[2]);const sx=d[0]>0?1:-1,sy=d[1]>0?1:-1,sz=d[2]>0?1:-1,dx=Math.abs(1/d[0]),dy=Math.abs(1/d[1]),dz=Math.abs(1/d[2]);let tx=(d[0]>0?x+1-o[0]:o[0]-x)*dx,ty=(d[1]>0?y+1-o[1]:o[1]-y)*dy,tz=(d[2]>0?z+1-o[2]:o[2]-z)*dz,t=0,f=0;
 for(let i=0;i<620;i++){if(tx<ty&&tx<tz){t=tx;tx+=dx;x+=sx;f=sx>0?0:1}else if(ty<tz){t=ty;ty+=dy;y+=sy;f=sy>0?3:2}else{t=tz;tz+=dz;z+=sz;f=sz>0?4:5}if(t>max)return false;if(y<0&&sy<0||y>=Y&&sy>0||x<0&&sx<0||x>=X&&sx>0||z>=Z&&sz>0||z<0&&sz<0)return false;const b=get(x,y,z);if(!b)continue;const q=T[b];
  if(q.cruz){if(sombra)continue;let me=null;for(const s of[1,-1]){const a=d[0]-s*d[2];if(Math.abs(a)<1e-6)continue;const cz=s>0?0:1;const k=((x+cz*1)-o[0]+s*(o[2]-z)-(s>0?0:0))/a;const px=o[0]+d[0]*k-x,py=o[1]+d[1]*k-y;if(k<=0||px<0||px>=1||py<0||py>=1)continue;if(me&&me.k<k)continue;const u=px*16|0,v=15-(py*16|0),c=q.cruz(u,v);if(c)me={k,u,v,c}}if(me&&me.k<max){hit.t=me.k;hit.b=b;hit.x=x;hit.y=y;hit.z=z;hit.f=6;hit.u=me.u;hit.v=me.v;hit.c=me.c;return true}continue}
  if(q.agua){if(sombra)continue;if(hit.sinagua)continue;if(f!=2)continue;hit.t=t;hit.b=b;hit.x=x;hit.y=y;hit.z=z;hit.f=f;return true}
  hit.t=t;hit.b=b;hit.x=x;hit.y=y;hit.z=z;hit.f=f;return true}return false}
const N=[[-1,0,0],[1,0,0],[0,1,0],[0,-1,0],[0,0,-1],[0,0,1]];
function luzEn(x,y,z,f,p,out){ // luz suave: cuatro celdas vecinas delante de la cara
 const n=N[f],a=x+n[0],b=y+n[1],c=z+n[2];let e1,e2,fu,fv;const fx=p[0]-x,fy=p[1]-y,fz=p[2]-z;if(f<2){e1=[0,1,0];e2=[0,0,1];fu=fy;fv=fz}else if(f<4){e1=[1,0,0];e2=[0,0,1];fu=fx;fv=fz}else{e1=[1,0,0];e2=[0,1,0];fu=fx;fv=fy}
 const s1=fu>.5?1:-1,s2=fv>.5?1:-1,k1=Math.abs(fu-.5),k2=Math.abs(fv-.5);let S=0,R=0,G=0,Bl=0,O=0;
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){const w=(i?k1:1-k1)*(j?k2:1-k2),X1=a+e1[0]*s1*i+e2[0]*s2*j,Y1=b+e1[1]*s1*i+e2[1]*s2*j,Z1=c+e1[2]*s1*i+e2[2]*s2*j;if(!dentro(X1,Y1,Z1)){S+=w;O+=w;continue}const q=ix(X1,Y1,Z1);if(op[B[q]]&&!T[B[q]].em)continue;O+=w;S+=w*sky[q];R+=w*L[0][q];G+=w*L[1][q];Bl+=w*L[2][q]}
 out[0]=S;out[1]=R;out[2]=G;out[3]=Bl;out[4]=O}
const lu=[0,0,0,0,0];
function color(o,d,prof){
 let t=1e9,c;hit.sinagua=prof>1;const cho=rayo(o,d,520,false);
 if(cho){const{x,y,z,f,b}=hit;t=hit.t;const q=T[b],p=[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t];
  if(q.agua&&f==2){const u=Math.floor(p[0]*16),v=Math.floor(p[2]*16),on=(n2(u/7,v/3,55)-.5)*.035;const r=norm([d[0]+on,-d[1]+Math.abs(on)*.3,d[2]]);const rf=color([p[0],p[1]+.002,p[2]],r,2);const F=.12+.88*Math.pow(1-Math.abs(d[1]),3.2);const bs=E.nubes>.5?hex('#2c6fd6'):hex('#122a66');const s=sky[ix(x,Math.min(Y-1,y+1),z)]*.8+.2;const lb=[0,1,2].map(i=>L[i][ix(x,Math.min(Y-1,y+1),z)]);c=[0,1,2].map(i=>mix(bs[i]*s*(E.nubes>.5?1:.6)+bs[i]*lb[i]*2,rf[i],F));if(E.nubes>.5&&n2(u/6,v/2.2,56)>.8)for(let i=0;i<3;i++)c[i]+=.09}
  else{let u,v,al;if(f==6){al=hit.c;u=hit.u;v=hit.v;const k=ix(x,y,z);lu[0]=sky[k];lu[1]=L[0][k];lu[2]=L[1][k];lu[3]=L[2][k]}else{const fx=p[0]-x,fy=p[1]-y,fz=p[2]-z;if(f<2){u=fz;v=1-fy}else if(f<4){u=fx;v=fz}else{u=fx;v=1-fy}u=Math.max(0,Math.min(15,u*16|0));v=Math.max(0,Math.min(15,v*16|0));const vr=.94+h(x,y,z)*.1;al=q.c(u,v,x,y,z,f).map(c=>c*vr);luzEn(x,y,z,f,p,lu)}
   const cara=f==6?.92:[.72,.72,1,.52,.84,.84][f];let g=q.gl?q.gl(u,v):0;let sol=0;if(E.sol&&lu[0]>.02){const n=f==6?[0,1,0]:N[f];const k=f==6?.8:n[0]*E.sol[0]+n[1]*E.sol[1]+n[2]*E.sol[2];if(k>0){const m={...hit};if(!rayo([p[0]+(f==6?0:n[0])*.003,p[1]+(f==6?.02:n[1]*.003),p[2]+(f==6?0:n[2])*.003],E.sol,260,true))sol=k;Object.assign(hit,m)}}
   const ao=E.min?lu[4]:1;c=[0,1,2].map(i=>al[i]*((E.min?ao:lu[0])*E.amb[i]*cara+(E.sol?sol*E.sc[i]:0)+lu[1+i]*1.9*cara+g+.006))}}
 // nubes de bloques
 if(E.nubes&&d[1]>.02&&prof<3){const yc=104;const tt=(yc-o[1])/d[1];if(tt>0&&tt<Math.min(t,900)){for(let s=0;s<4;s++){const k=(yc+s-o[1])/d[1],cx=Math.floor((o[0]+d[0]*k)/9),cz=Math.floor((o[2]+d[2]*k)/9);if(k<t&&n2(cx/3.1,cz/2.6,57)>.63){const f=Math.exp(-k/520),b=s?.86:.95,cl=E.nubes>.5?[1.25*b,1.28*b,1.32*b]:[.1,.12,.24];const base=E.cielo(d);const q=[0,1,2].map(i=>mix(base[i],cl[i],.86*f));return q}}}}
 if(!cho)return E.cielo(d);
 const f=1-Math.exp(-Math.pow(t/E.nd,1.7));const nb=E.niebla;return[0,1,2].map(i=>mix(c[i],nb[i],f))}
const buf=Buffer.alloc(W*H*3);const tono=v=>{v*=E.exp;v=v*(2.51*v+.03)/(v*(2.43*v+.59)+.14);return Math.max(0,Math.min(255,Math.pow(Math.min(1,v),1/2.2)*255))};
for(let j=0;j<H;j++)for(let i=0;i<W;i++){let r=0,g=0,b=0;for(let s=0;s<SS*SS;s++){const u=((i+(s%SS+.5)/SS)/W*2-1)*tn*W/H,v=(1-(j+((s/SS|0)+.5)/SS)/H*2)*tn;const d=norm([cz[0]+cx[0]*u+cy[0]*v,cz[1]+cx[1]*u+cy[1]*v,cz[2]+cx[2]*u+cy[2]*v]).map(q=>Math.abs(q)<1e-7?1e-7:q);const c=color(E.cam,d,0);r+=tono(c[0]);g+=tono(c[1]);b+=tono(c[2])}const k=(j*W+i)*3,n=SS*SS;buf[k]=r/n;buf[k+1]=g/n;buf[k+2]=b/n}
fs.writeFileSync(`${process.env.SALIDA||"."}/${esc}.ppm`,Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`),buf]));
