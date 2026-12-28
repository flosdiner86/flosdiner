/* ============================================================
   FLO'S DINER, LES BONUS
   1. La musique de fond : une trance techno originale, calculée
      par le navigateur (aucun fichier audio, aucun droit à payer).
   2. Le jeu caché : 3 clics sur l'étoile de l'accueil,
      ou taper « hotdog » au clavier.
   Pour tout retirer : supprimer la ligne bonus.js en bas d'index.html.
   ============================================================ */
(()=>{
'use strict';

/* ---------- Réglages ---------- */
const VOLUME=0.5;            // volume général, de 0 à 1
const DEMARRAGE_AUTO=false;  // true : la musique démarre au premier clic du visiteur
const BPM=134;
const CLICS_ETOILE=3;
const MOT_SECRET='hotdog';

const NOIRE=60/BPM, DOUBLE=NOIRE/4;
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ============================================================
   1. LA MUSIQUE
   ============================================================ */
const hz=n=>440*2**((n-69)/12);
// Une boucle de 32 mesures (environ 57 secondes)
const RACINES=[38,38,34,36];                       // ré, ré, si bémol, do
const ACCORDS=[[0,3,7,12],[0,3,7,12],[0,4,7,12],[0,4,7,12]];
const ARPEGE=[0,2,3,1,2,3,0,2,3,1,3,2,0,3,2,1];
const ACIDE=[0,-1,0,12,-1,0,3,-1,0,-1,10,0,-1,12,7,-1];

function moteur(ctx,sortie){
  const gain=(v,vers)=>{const g=ctx.createGain();g.gain.value=v;g.connect(vers);return g};
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.release.value=.12;comp.connect(sortie);
  const bus=gain(.62,comp), pompe=gain(1,bus);     // « pompe » se creuse à chaque coup de grosse caisse
  const bruit=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),b=bruit.getChannelData(0);
  for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1;
  const ir=ctx.createBuffer(2,ctx.sampleRate*2.2,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**3}
  const salle=ctx.createConvolver();salle.buffer=ir;salle.connect(gain(.5,pompe));
  const echo=ctx.createDelay(1);echo.delayTime.value=DOUBLE*3;echo.connect(gain(.38,echo));echo.connect(gain(.4,pompe));echo.connect(gain(.25,salle));
  const grave=ctx.createBiquadFilter();grave.type='lowpass';grave.frequency.value=110;grave.connect(gain(1.1,pompe));
  const gronde=gain(.9,salle);salle.connect(grave);

  const env=(t,v,duree,vers,attaque=.003)=>{const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+attaque);g.gain.exponentialRampToValueAtTime(.0001,t+duree);g.connect(vers);return g};
  const osc=(type,f,t,duree,vers,det=0)=>{const o=ctx.createOscillator();o.type=type;o.frequency.value=f;o.detune.value=det;o.connect(vers);o.start(t);o.stop(t+duree+.02);return o};
  const filtre=(type,f,q,vers)=>{const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(vers);return n};
  const souffle=(t,duree,vers)=>{const s=ctx.createBufferSource();s.buffer=bruit;s.loop=true;s.connect(vers);s.start(t,Math.random()*.9);s.stop(t+duree+.02)};

  const caisse=t=>{
    const e=env(t,1,.34,bus,.001),o=osc('sine',50,t,.34,e);
    o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(48,t+.09);
    e.connect(gronde);souffle(t,.012,env(t,.25,.014,bus,.001));
    pompe.gain.cancelScheduledValues(t);pompe.gain.setValueAtTime(.22,t);pompe.gain.linearRampToValueAtTime(1,t+NOIRE*.8);
  };
  const charley=(t,ouvert)=>souffle(t,ouvert?.17:.04,filtre('highpass',ouvert?7200:9000,.8,env(t,ouvert?.24:.12,ouvert?.17:.04,bus,.001)));
  const clap=(t,v=.34)=>{const f=filtre('bandpass',1700,1.1,env(t,v,.16,bus,.001));souffle(t,.16,f);souffle(t,.1,filtre('bandpass',1900,1,env(t,v*.5,.1,salle,.001)))};
  const basse=(t,n)=>{const e=env(t,.42,DOUBLE*.95,pompe),f=filtre('lowpass',420,5,e);f.frequency.setValueAtTime(650,t);f.frequency.exponentialRampToValueAtTime(160,t+DOUBLE);osc('sawtooth',hz(n),t,DOUBLE,f);osc('sine',hz(n),t,DOUBLE,e)};
  const pince=(t,n,ouverture)=>{const e=env(t,.13,.2,pompe),f=filtre('lowpass',ouverture,3,e);e.connect(echo);f.frequency.setValueAtTime(ouverture,t);f.frequency.exponentialRampToValueAtTime(ouverture*.35,t+.18);osc('sawtooth',hz(n),t,.2,f,-9);osc('sawtooth',hz(n),t,.2,f,9)};
  const acide=(t,n,ouverture)=>{const e=env(t,.11,DOUBLE*1.1,pompe),f=filtre('lowpass',ouverture,14,e);e.connect(echo);f.frequency.setValueAtTime(ouverture*2.2,t);f.frequency.exponentialRampToValueAtTime(ouverture*.5,t+DOUBLE);osc('sawtooth',hz(n),t,DOUBLE*1.1,f)};
  const nappe=(t,notes,duree,ouverture)=>{const g=ctx.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+.5);g.gain.setValueAtTime(.05,t+duree-.3);g.gain.linearRampToValueAtTime(0,t+duree+.2);g.connect(pompe);g.connect(salle);
    const f=filtre('lowpass',ouverture,.8,g);f.frequency.setValueAtTime(ouverture,t);f.frequency.linearRampToValueAtTime(ouverture*1.5,t+duree);
    for(const n of notes)for(const d of[-11,10])osc('sawtooth',hz(n),t,duree+.25,f,d)};
  const montee=(t,duree)=>{const g=ctx.createGain();g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.2,t+duree);g.connect(bus);const f=filtre('bandpass',400,2,g);f.frequency.setValueAtTime(400,t);f.frequency.exponentialRampToValueAtTime(7000,t+duree);souffle(t,duree,f)};

  // Joue la double croche numéro n à l'instant t
  return(n,t)=>{
    const p=n%16,m=(n>>4)%32,k=(m>>1)%4,r=RACINES[k],ac=ACCORDS[k],pause=m>=16&&m<24;
    if(!pause&&p%4===0)caisse(t);
    if(!pause||m>=20){if(p%4===2)charley(t,true);else if(m>=4)charley(t,false)}
    if(!pause&&p%8===4)clap(t);
    if(!pause&&m>=2&&p%4)basse(t,r);
    if(m>=4){const o=m<16?700+(m-4)*190:m<24?600+(m-16)*380:3600;pince(t,r+24+ac[ARPEGE[p]],o);if(m>=24&&p%4===0)pince(t,r+36+ac[ARPEGE[p]],o)}
    if((m>=12&&m<16||m>=24)&&ACIDE[p]>=0)acide(t,r+12+(k>1&&ACIDE[p]===3?4:ACIDE[p]),500+450*(1+Math.sin(n/21)));
    if(m>=16&&p===0&&m%2===0)nappe(t,ac.map(a=>r+24+a),NOIRE*8,pause?500+(m-16)*170:1900);
    if(m===20&&p===0)montee(t,NOIRE*16);
    if(m===22&&p%2===0||m===23)clap(t,.08+(m-22)*.1+p*.008);
  };
}

const son={
  ctx:null,maitre:null,pas:null,n:0,t0:0,minuteur:0,actif:false,muet:false,
  lancer(){
    if(!this.ctx){
      const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
      this.ctx=new C();this.maitre=this.ctx.createGain();this.maitre.gain.value=VOLUME;this.maitre.connect(this.ctx.destination);
      this.pas=moteur(this.ctx,this.maitre);this.t0=this.ctx.currentTime+.1;this.n=0;
    }
    this.actif=true;this.ctx.resume();clearInterval(this.minuteur);
    this.minuteur=setInterval(()=>this.prevoir(),25);this.prevoir();maj();
  },
  prevoir(){const c=this.ctx;if(c.state!=='running')return;let t;while((t=this.t0+this.n*DOUBLE)<c.currentTime+.15){if(t>=c.currentTime-.02)this.pas(this.n,Math.max(t,c.currentTime));this.n++}},
  arreter(){this.actif=false;clearInterval(this.minuteur);this.ctx?.suspend();maj()},
  couper(m){this.muet=m;this.maitre?.gain.setTargetAtTime(m?0:VOLUME,this.ctx.currentTime,.02)},
  temps(){return this.actif&&this.ctx?.state==='running'?(this.ctx.currentTime-this.t0)/NOIRE:null}
};
document.addEventListener('visibilitychange',()=>{if(son.actif)document.hidden?son.ctx.suspend():son.ctx.resume()});

/* ============================================================
   INTERFACE
   ============================================================ */
document.head.insertAdjacentHTML('beforeend',`<style>
@font-face{font-family:Pixel;src:url(fonts/pixel.woff2) format("woff2");font-display:swap}
#musique{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:16px;z-index:8;display:flex;align-items:center;gap:10px;min-height:48px;padding:0 18px;border:3px solid var(--encre);border-radius:99px;background:var(--jaune);color:var(--encre);font:700 16px Jost,sans-serif;cursor:pointer;box-shadow:0 3px 0 var(--encre)}
#musique i{display:flex;align-items:flex-end;gap:3px;height:16px}
#musique i b{width:4px;height:4px;background:var(--encre)}
#musique[aria-pressed=true]{background:var(--clair)}
#musique[aria-pressed=true] b{animation:eq ${NOIRE}s steps(4) infinite alternate}
#musique b:nth-child(2){animation-delay:-.2s!important}#musique b:nth-child(3){animation-delay:-.35s!important}
@keyframes eq{to{height:16px}}
.scene svg{cursor:pointer;-webkit-tap-highlight-color:transparent}
#jeu{width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#0b0716;color:#fdf1db;overflow:hidden;font:12px/1.7 Pixel,monospace}
#jeu::backdrop{background:#0b0716}
#jeu .cadre{position:relative;width:min(100vw,75vh);width:min(100vw,75dvh);aspect-ratio:3/4;margin:auto;top:50%;transform:translateY(-50%)}
#jeu canvas{width:100%;height:100%;display:block;image-rendering:pixelated;touch-action:none;user-select:none;-webkit-user-select:none}
#jeu .ecran{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:min(18px,2.2vh);padding:9% 16px 60px;text-align:center;background:linear-gradient(#0b0716e0 62%,#0b071600 74%);overflow:auto}
#jeu .ecran[hidden]{display:none}
#jeu h2{font:clamp(18px,min(4.4vh,5.6vw),34px)/1.35 Pixel,monospace;color:#ffcb2e;text-shadow:3px 3px 0 #e3173f}
#jeu p{max-width:34em}
#jeu button{min-height:46px;padding:6px 16px;border:3px solid #fdf1db;background:#e3173f;color:#fff;font:12px/1.4 Pixel,monospace;cursor:pointer}
#jeu button:hover{background:#b80f30}
#jeu .barre{position:absolute;right:8px;bottom:8px;z-index:2;display:flex;gap:8px}
#jeu .barre button{background:#0b0716;font-size:10px;min-height:44px;padding:4px 10px;border-width:2px}
</style>`);
document.body.insertAdjacentHTML('beforeend',`<button id="musique" type="button" aria-pressed="false"><i aria-hidden="true"><b></b><b></b><b></b></i>Musique</button>
<dialog id="jeu" aria-labelledby="jeu-titre"><div class="cadre">
<canvas width="180" height="240" aria-label="Zone de jeu"></canvas>
<div class="ecran"><h2 id="jeu-titre">Il pleut des saucisses</h2><p id="jeu-texte"></p><button type="button" id="jeu-go">Danser</button></div>
<div class="barre"><button type="button" id="jeu-son" aria-pressed="true">Son : oui</button><button type="button" id="jeu-fin">Quitter</button></div>
</div></dialog>`);
const $=i=>document.getElementById(i);
const maj=()=>$('musique').setAttribute('aria-pressed',son.actif);
$('musique').onclick=()=>son.actif?son.arreter():son.lancer();
if(DEMARRAGE_AUTO)addEventListener('click',e=>{if(!son.actif&&!e.target.closest('#musique'))son.lancer()},{once:true});

/* ============================================================
   2. LE JEU
   ============================================================ */
const boite=$('jeu'),toile=boite.querySelector('canvas'),g=toile.getContext('2d'),ecran=boite.querySelector('.ecran');
const L=180,H=240,SOL=212;
const px=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
const toileDe=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return c};
const hasard=(a,b)=>a+Math.random()*(b-a);

// Dessine une gélule en vrais pixels : contour, ombre, couleur, reflet
function gelule(c,x1,y1,x2,y2,r,t){
  const X=x2-x1,Y=y2-y1,q=X*X+Y*Y||1,w=c.canvas.width,h=c.canvas.height;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=Math.max(0,Math.min(1,((x-x1)*X+(y-y1)*Y)/q)),dx=x-x1-k*X,dy=y-y1-k*Y,d=Math.hypot(dx,dy);
    if(d>r)continue;
    const l=dx+dy;
    c.fillStyle=d>r-1.1?t[0]:l>r*.45?t[1]:l<-r*.5&&d<r-1.6?t[3]:t[2];c.fillRect(x,y,1,1);
  }
}
const SAUCISSES=Array.from({length:8},(_,i)=>{
  const a=i*Math.PI/8,ux=Math.cos(a)*7,uy=Math.sin(a)*7;
  return{ux,uy,img:toileDe(27,27,c=>{
    gelule(c,13-ux,13-uy,13+ux,13+uy,5,['#4a0f12','#97291a','#cf4a26','#ffa067']);
    c.fillStyle='#ffcb2e';for(let k=-6;k<=6;k++){const z=[0,1,1,0,-1,-1][(k+6)%6];c.fillRect(Math.round(13+ux/7*k-uy/7*z),Math.round(13+uy/7*k+ux/7*z),1,1)}
  })};
});
const MOUTARDE=toileDe(9,17,c=>{const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};r(4,0,1,3,'#fdf1db');r(3,3,3,2,'#e3173f');r(1,5,7,12,'#5c3a00');r(2,6,5,10,'#ffcb2e');r(2,9,5,4,'#fdf1db');r(6,6,1,10,'#d99a12')});

// Le danseur : un cornichon à lunettes noires et baskets rouges
const VERT=['#143d16','#2c7a2b','#54ad3b','#a9e070'];
const CORPS=[13,9,5].map(l=>toileDe(17,27,c=>{ // de face, de trois quarts, de profil
  const r=l/2;gelule(c,8,r+.5,8,26-r,r,VERT);
  c.fillStyle='#143d16';for(const[x,y]of[[6,13],[10,16],[6,19],[9,22]])if(Math.abs(x-8)<r-1)c.fillRect(x,y,1,1);
}));
/* Pose : [décalage x, hauteur, inclinaison, main gauche, main droite, pied gauche, pied droit, corps, dos]
   Mains et pieds sont donnés par rapport au centre des hanches. */
const P={
  pasG:[-2,0,-.08,[-13,-14],[10,-6],[-7,0],[4,0],0],
  pasD:[2,0,.08,[-10,-6],[13,-14],[-4,0],[7,0],0],
  haut:[0,-1,0,[-9,-26],[11,-8],[-5,0],[5,0],0],
  jambe:[-1,-1,-.12,[-12,-10],[9,-18],[-3,0],[12,-8],0],
  jambe2:[1,-1,.12,[-9,-18],[12,-10],[-12,-8],[3,0],0],
  pointes:[0,-4,-.1,[-10,-20],[10,-20],[-3,-1],[3,-1],0],
  tour1:[0,-2,0,[-8,-14],[8,-14],[-3,0],[2,0],1],
  tour2:[0,-2,0,[-3,-15],[3,-15],[-1,0],[1,0],2],
  tour3:[0,-2,0,[-8,-14],[8,-14],[-3,0],[2,0],0,1],
  bras:[0,0,.06,[-14,-17],[14,-17],[-6,0],[6,0],0],
  genoux:[0,3,0,[-9,-9],[9,-9],[-8,0],[8,0],0],
  glisse1:[0,0,.16,[-9,-7],[9,-12],[-7,0],[4,-2],1],
  glisse2:[0,0,.16,[-7,-12],[10,-7],[-2,-2],[7,0],1]
};
const DANSE='pasG pasD pasG pasD jambe genoux jambe2 genoux tour1 tour2 tour3 tour2 pointes pointes haut bras'.split(' ');

function trait(x1,y1,x2,y2,c){const n=Math.max(Math.abs(x2-x1),Math.abs(y2-y1),1);for(let i=0;i<=n;i++)px(x1+(x2-x1)*i/n,y1+(y2-y1)*i/n,2,2,c)}
function danseur(x,sens,pose,fantome){
  const[dx,dy,inc,mg,md,pg,pd,vue,dos]=P[pose],X=x+dx*sens,hanche=SOL-8+dy,c=CORPS[vue];
  if(fantome)g.globalAlpha=.35;
  const pied=(f,avant)=>{const fx=X+f[0]*sens,fy=SOL+f[1],hx=X+Math.sign(f[0]||1)*2*sens;trait(hx-1,hanche-2,(hx+fx)/2,(hanche+fy)/2-1,VERT[0]);trait((hx+fx)/2,(hanche+fy)/2-1,fx-1,fy-4,VERT[0]);
    px(fx-(sens>0?2:4),fy-4,6,3,avant?'#ff4d6d':'#e3173f');px(fx-(sens>0?2:4),fy-1,6,1,'#fdf1db')};
  const main=m=>{const s=Math.sign(m[0])*sens,ex=X+s*(vue===2?1:vue?3:5)+inc*14*sens,ey=hanche-13,mx=X+m[0]*sens,my=hanche+m[1]+2;
    trait(ex-1,ey,(ex+mx)/2+s*2,(ey+my)/2+2,VERT[0]);trait((ex+mx)/2+s*2,(ey+my)/2+2,mx-1,my,VERT[0]);px(mx-2,my-2,4,4,'#fdf1db');px(mx-2,my+1,4,1,'#c9b48a')};
  pied(pg);main(mg);pied(pd,1);
  const haut=hanche-25;
  for(let y=0;y<27;y++){const d=Math.round((26-y)*inc*sens);g.drawImage(c,0,y,17,1,Math.round(X)-8+d,Math.round(haut)+y,17,1)}
  const d=y=>Math.round(X)+Math.round((26-y)*inc*sens);
  if(!dos&&vue<2){const l=vue?4:5,o=vue?sens:0;
    px(d(8)-l+o,haut+7,l*2+1,1,'#0b0716');px(d(8)-l+o,haut+8,l,3,'#0b0716');px(d(8)+1+o,haut+8,l,3,'#0b0716');px(d(8)-l+1+o,haut+8,1,1,'#8fd8d0');px(d(8)+2+o,haut+8,1,1,'#8fd8d0');
    px(d(14)-2+o,haut+14,5,1,'#fdf1db');px(d(14)-1+o,haut+15,3,1,'#e3173f')}
  px(d(4)-(vue===2?2:vue?4:5),haut+4,vue===2?5:vue?9:11,2,'#ffcb2e');
  main(md);g.globalAlpha=1;
}

// Le décor fixe : un club installé dans un diner, Berlin par la fenêtre
const DECOR=toileDe(L,H,c=>{
  const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
  r(0,0,L,H,'#1a1033');for(let y=0;y<150;y+=8)for(let x=(y/8%2)*8-8;x<L;x+=16){r(x,y,15,7,'#211541')}
  r(22,48,136,72,'#0b0716');r(25,51,130,66,'#2a1a5e');r(25,82,130,35,'#4b2378');r(25,100,130,17,'#8a2c7c');
  for(let i=0;i<22;i++)r(28+i*37%124,54+i*23%28,1,1,'#fdf1db');
  const n='#120a26';r(88,60,1,14,n);r(87,68,3,8,n);r(84,76,9,7,n);r(85,75,7,9,n);r(87,84,3,33,n);r(86,96,5,21,n);r(88,59,1,1,'#ff4d6d');
  for(const[x,h,w]of[[25,18,12],[38,26,10],[49,14,14],[64,22,9],[74,12,10],[96,16,11],[108,28,9],[118,20,13],[132,31,8],[141,17,14]]){r(x,117-h,w,h,n);for(let y=119-h;y<115;y+=4)for(let k=x+2;k<x+w-1;k+=3)if((k*7+y*3)%5<2)r(k,y,1,2,'#ffcb2e')}
  for(let i=0;i<30;i++)for(let j=0;j<2;j++)r(i*6,150+j*6,6,6,(i+j)%2?'#fdf1db':'#171513');
});

let s=null,record=0,image=0,avant=0;
try{record=+localStorage.getItem('flo-record')||0}catch{}
const touches=new Set();let doigt=null;

function decor(t){
  g.drawImage(DECOR,0,0);
  const b=Math.floor(t),f=t-b,coup=calme?0:Math.max(0,1-f*2.2);
  // Enseigne
  g.font='16px Pixel,monospace';g.textAlign='center';g.textBaseline='top';
  g.fillStyle='#e3173f';g.fillText("FLO'S",L/2+1,27);g.fillStyle=coup>.4?'#fff':'#ffb3c1';g.fillText("FLO'S",L/2,26);
  // Rayons
  if(!calme)for(let i=0;i<4;i++){const a=Math.sin(t*.4+i*1.7)*70;g.fillStyle=['#e3173f22','#8fd8d022','#ffcb2e1c','#b44dff22'][i];g.beginPath();g.moveTo(L/2,20);g.lineTo(L/2+a-14,SOL);g.lineTo(L/2+a+14,SOL);g.fill()}
  // Enceintes
  for(const x of[2,L-26]){px(x,122,24,40,'#0b0716');px(x+1,123,22,38,'#2b2440');for(const[y,r]of[[132,5],[149,8]]){const q=r+Math.round(coup*1.6);px(x+12-q,y-q+2,q*2,q*2-4,'#0b0716');px(x+12-q+2,y-q,q*2-4,q*2,'#0b0716');px(x+12-q+3,y-q+3,q*2-6,q*2-6,'#4a4168');px(x+11,y-1,2,2,'#8fd8d0')}}
  // Piste
  const T=['#e3173f','#0b7d7a','#ffcb2e','#6b2fb3'];
  for(let j=0;j<5;j++)for(let i=0;i<9;i++){const k=(i*3+j*5+(calme?0:b))%7;px(i*20,162+j*16,20,16,'#120a26');px(i*20+1,163+j*16,18,14,k<4?T[k]:'#241748');if(k<4)px(i*20+1,163+j*16,18,14,'#0b071655');}
}

function jouer(){
  s={x:L/2,sens:1,vies:3,points:0,saucisses:[],bonus:[],eclats:[],depart:null,horloge:0,demi:-1,sauf:0,bouge:0};
  ecran.hidden=true;
}
function perdu(){
  const pts=s.points,neuf=pts>record;if(neuf){record=pts;try{localStorage.setItem('flo-record',pts)}catch{}}
  s=null;$('jeu-titre').textContent=neuf?'Nouveau record !':'Touché !';
  $('jeu-texte').textContent=`Score : ${pts}. Record : ${record}. ${pts<30?'Les saucisses ont gagné cette manche.':pts<90?'Vous avez le rythme dans le bocal.':'La piste est à vous.'}`;
  $('jeu-go').textContent='Rejouer';ecran.hidden=false;$('jeu-go').focus();
}

function avancer(dt,t){
  if(s.depart===null)s.depart=t;
  const T=t-s.depart,niveau=Math.min(1,T/130);
  let d=(touches.has('d')?1:0)-(touches.has('g')?1:0);
  if(doigt!==null&&Math.abs(doigt-s.x)>3)d=Math.sign(doigt-s.x);
  s.x=Math.max(12,Math.min(L-12,s.x+d*118*dt));s.bouge=d;if(d)s.sens=-d; // il glisse à reculons
  s.sauf=Math.max(0,s.sauf-dt);
  const demi=Math.floor(T*2);
  if(demi!==s.demi){s.demi=demi;
    if(demi%2===0&&demi>0)s.points++;
    if(demi>=6){const tempsFort=demi%2===0;
      if(tempsFort||Math.random()<.15+niveau*.6)tomber(Math.random()<.3?s.x+hasard(-6,6):hasard(10,L-10),niveau);
      if(tempsFort&&Math.random()<niveau*.55)tomber(hasard(10,L-10),niveau);
      if(demi%24===12)s.bonus.push({x:hasard(16,L-16),y:-16});}
  }
  for(const a of s.saucisses){a.y+=a.v*dt;a.r+=a.vr*dt}
  for(const m of s.bonus)m.y+=52*dt;
  s.saucisses=s.saucisses.filter(a=>{
    const o=SAUCISSES[(Math.floor(a.r)%8+8)%8];
    if(!s.sauf)for(const k of[-1,0,1])if(Math.abs(a.x+o.ux*k-s.x)<8.5&&a.y+o.uy*k>SOL-33&&a.y+o.uy*k<SOL){
      s.vies--;s.sauf=1.6;eclat(a.x,a.y,'#cf4a26');return false}
    if(a.y>SOL-2){eclat(a.x,SOL-2,'#ffa067',5);return false}
    return true});
  s.bonus=s.bonus.filter(m=>{if(Math.abs(m.x-s.x)<14&&m.y>SOL-40){s.points+=10;eclat(m.x,m.y,'#ffcb2e');return false}return m.y<SOL-6});
  for(const e of s.eclats){e.x+=e.vx*dt;e.y+=e.vy*dt;e.vy+=260*dt;e.t-=dt}
  s.eclats=s.eclats.filter(e=>e.t>0);
}
const tomber=(x,n)=>s.saucisses.push({x:Math.max(10,Math.min(L-10,x)),y:-14,v:hasard(62,80)+n*85,r:hasard(0,8),vr:hasard(-7,7)});
const eclat=(x,y,c,n=14)=>{for(let i=0;i<n;i++)s.eclats.push({x,y,c,vx:hasard(-60,60),vy:hasard(-90,-10),t:hasard(.2,.55)})};

function dessiner(t){
  decor(t);
  const pas=((Math.floor(t*2)%16)+16)%16;
  if(!s){danseur(L/2,1,DANSE[pas]);return}
  // Ombres au sol : elles annoncent où tombent les saucisses
  for(const a of s.saucisses){const w=Math.round(4+10*Math.max(0,a.y/SOL));px(a.x-w/2,SOL+1,w,2,'#0b0716')}
  px(s.x-9,SOL,18,2,'#0b0716');
  if(!s.sauf||Math.floor(s.sauf*8)%2===0||calme){
    if(s.bouge){const p=Math.floor(t*4)%2?'glisse1':'glisse2';danseur(s.x-s.bouge*7,s.sens,p,1);danseur(s.x,s.sens,p)}
    else danseur(s.x,s.sens,DANSE[pas]);
  }
  for(const m of s.bonus)g.drawImage(MOUTARDE,Math.round(m.x)-4,Math.round(m.y)-8);
  for(const a of s.saucisses)g.drawImage(SAUCISSES[(Math.floor(a.r)%8+8)%8].img,Math.round(a.x)-13,Math.round(a.y)-13);
  for(const e of s.eclats)px(e.x,e.y,2,2,e.c);
  g.font='8px Pixel,monospace';g.textBaseline='top';g.textAlign='left';
  px(0,0,L,14,'#0b0716');g.fillStyle='#fdf1db';g.fillText('SCORE '+s.points,5,4);
  for(let i=0;i<3;i++){const x=L-15-i*14,c=i<s.vies?'#ff4d6d':'#3a2c5c';px(x+1,3,3,1,c);px(x+6,3,3,1,c);px(x,4,10,3,c);px(x+1,7,8,1,c);px(x+2,8,6,1,c);px(x+3,9,4,1,c);px(x+4,10,2,1,c)}
}

let libre=0; // horloge de secours si le son est indisponible
function boucle(ms){
  image=requestAnimationFrame(boucle);
  const dt=Math.min(.05,(ms-avant)/1000||0);avant=ms;
  const reel=son.temps();libre=reel===null?libre+dt/NOIRE:Math.max(0,reel);
  if(s){avancer(dt,libre);if(s.vies<=0){dessiner(libre);perdu();return}}
  dessiner(libre);
}

/* ---------- Ouverture, fermeture, commandes ---------- */
let sonAvant=false;
function ouvrir(){
  if(boite.open)return;
  sonAvant=son.actif;son.lancer();
  $('jeu-titre').textContent='Il pleut des saucisses';
  $('jeu-texte').textContent='Vous êtes le cornichon. Esquivez les saucisses, attrapez la moutarde et gardez le rythme. Flèches du clavier, ou doigt sur l\'écran.';
  $('jeu-go').textContent='Danser';ecran.hidden=false;
  boite.showModal();$('jeu-go').focus();avant=performance.now();cancelAnimationFrame(image);image=requestAnimationFrame(boucle);
}
boite.addEventListener('close',()=>{cancelAnimationFrame(image);s=null;touches.clear();doigt=null;if(son.muet)basculer();if(!sonAvant)son.arreter()});
const basculer=()=>{son.couper(!son.muet);$('jeu-son').textContent=son.muet?'Son : non':'Son : oui';$('jeu-son').setAttribute('aria-pressed',!son.muet)};
$('jeu-son').onclick=e=>{basculer();if(s)e.currentTarget.blur()};
$('jeu-fin').onclick=()=>boite.close();
$('jeu-go').onclick=jouer;

const sensDe=k=>({ArrowLeft:'g',q:'g',a:'g',ArrowRight:'d',d:'d'})[k.length>1?k:k.toLowerCase()];
let frappe='';
addEventListener('keydown',e=>{
  if(boite.open){const c=sensDe(e.key);if(c&&s){touches.add(c);e.preventDefault()}return}
  if(e.key.length===1){frappe=(frappe+e.key.toLowerCase()).slice(-MOT_SECRET.length);if(frappe===MOT_SECRET){frappe='';ouvrir()}}
});
addEventListener('keyup',e=>touches.delete(sensDe(e.key)));
addEventListener('blur',()=>{touches.clear();doigt=null});
const viser=e=>{const r=toile.getBoundingClientRect();doigt=(e.clientX-r.left)/r.width*L};
toile.onpointerdown=e=>{toile.setPointerCapture(e.pointerId);viser(e)};
toile.onpointermove=e=>doigt!==null&&viser(e);
toile.onpointerup=toile.onpointercancel=()=>doigt=null;

const etoile=document.querySelector('.scene svg');let clics=0,repos=0;
etoile?.addEventListener('click',()=>{
  clearTimeout(repos);repos=setTimeout(()=>clics=0,1500);
  if(!calme)etoile.animate([{transform:'rotate(0) scale(1)'},{transform:'rotate(45deg) scale(1.25)'},{transform:'rotate(90deg) scale(1)'}],{duration:260});
  if(++clics>=CLICS_ETOILE){clics=0;ouvrir()}
});
/*FIN*/
})();
