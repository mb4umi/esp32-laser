const byId = id => document.getElementById(id);
const scene = byId('scene');
const select = byId('part');
const fields = ['width','depth','height'].map(byId);
const number = p => String(p.position).padStart(2,'0');
const label = p => number(p)+' · '+p.name;
const size = p => [p.w,p.d,p.h].join(' × ').replaceAll('.',',');
const changed = p => [p.w,p.d,p.h].some((v,i)=>v!==p.initial[i]);
const dimensionsKey='esp32-laser.dimensions.v2';
function loadDimensions(){
  try {
    const saved=JSON.parse(localStorage.getItem(dimensionsKey)) || {};
    for(const p of parts){
      const size=saved[p.name];
      [p.w,p.d,p.h]=Array.isArray(size) && size.length===3 &&
        size.every(v=>Number.isFinite(v) && v>=1 && v<=500) ? size : p.initial;
    }
  } catch { /* Lokale Dateien können ohne Browser-Speicher laufen. */ }
}
function saveDimensions(){
  try {
    const sizes=parts.filter(changed).map(p=>[p.name,[p.w,p.d,p.h]]);
    localStorage.setItem(dimensionsKey,JSON.stringify(Object.fromEntries(sizes)));
  } catch { byId('storageNote').textContent='Speicherung blockiert. Maße gelten nur auf dieser Seite.'; }
}
loadDimensions();
window.addEventListener('storage',e=>{
  if(e.key && e.key!==dimensionsKey)return;
  loadDimensions();
  if(select)choose(selected.id); else draw();
});
if (select) for (const p of parts) {
  select.add(new Option(label(p),p.id));
  const row = byId('rows').insertRow();
  row.innerHTML = '<td><button>'+label(p)+'</button></td><td></td><td>'+p.note+'</td>';
  row.querySelector('button').onclick = () => {
    choose(p.id);
    byId('editor').scrollIntoView({block:'center'});
  };
}
let angle = -0.18, tilt = 0.39, exploded = false;
let selected, conflicts = new Set();
const wiring = select ? null : createWiring(wiringParts,draw);
function choose(id) {
  selected = parts[id];
  select.value = id;
  fields.forEach((f,i)=>f.value=[selected.w,selected.d,selected.h][i]);
  update();
}
function update() {
  // Auch bei geänderter Dicke liegt die Metallseite bündig an der Wand.
  for (const p of parts) {
    if (p.kind==='driver') p.x = plate.width-p.w;
  }
  const issues = [];
  conflicts = new Set();
  for (const p of parts) {
    const row = byId('rows').rows[p.id];
    row.classList.toggle('selected',p===selected);
    row.cells[1].textContent = size(p)+(changed(p)?' *':'');
    if (p.x<0 || p.x+p.w>plate.width+1e-8 || p.y+p.d>plate.depth || p.h>plate.height) {
      issues.push(p.name+' ragt aus dem Bauraum');
      conflicts.add(p);
    }
    for (const q of parts.slice(0,p.id)) {
      if (p.x<q.x+q.w && q.x<p.x+p.w && p.y<q.y+q.d && q.y<p.y+p.d) {
        issues.push(q.name+' überlappt '+p.name);
        conflicts.add(p);
        conflicts.add(q);
      }
    }
  }
  byId('source').innerHTML = selected.note+' Ausgangsmaß '+selected.initial.join(' × ')+' mm. * Eigene Eingabe.';
  byId('result').textContent = issues.join(' · ') || `Alle ${parts.length} Bauräume passen ohne Überschneidung auf die Platte.`;
  byId('result').style.color = issues.length?'#ab3212':'';
  draw();
}

// Orthografische Projektion. Sichtbare Seiten vor der Deckfläche zeichnen.
function draw() {
  const c=Math.cos(angle), s=Math.sin(angle), t=Math.cos(tilt), u=Math.sin(tilt);
  const {width,depth} = plate;
  if(wiring)for(const p of parts)if(p.kind==='driver')p.x=width-p.w;
  const height = plate.height + (exploded ? 60 : 0);
  const scale = Math.min(912/(width*Math.abs(c)+depth*Math.abs(s)),
    548/((width*Math.abs(s)+depth*Math.abs(c))*t+height*u));
  function project(x,y,z) {
    x-=width/2; y-=depth/2;
    return [500+scale*(x*c-y*s),300+scale*((x*s+y*c)*t-(z-height/2)*u)];
  }
  let html='';
  function polygon(points,color,line='#102e2a') {
    html+='<polygon points="'+points.map(a=>project(...a)).join(' ')+'" fill="'+color+'" stroke="'+line+'" stroke-width=".9"/>';
  }
  function line(a,b,color,dash='') {
    html+='<path d="M'+project(...a)+' L'+project(...b)+'" stroke="'+color+'" stroke-dasharray="'+dash+'"/>';
  }
  function box(x,y,z,w,d,h,color) {
    const X=x+w,Y=y+d,Z=z+h,side=s>0?X:x,front=c>0?Y:y;
    const top=[[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]];
    if(h) {
      for(const face of [
        [[side,y,z],[side,Y,z],[side,Y,Z],[side,y,Z]],
        [[x,front,z],[X,front,z],[X,front,Z],[x,front,Z]]
      ]) {
        polygon(face,color);
        polygon(face,face[0][0]===face[1][0]?'#00172488':'#00172448');
      }
    }
    polygon(top,color);
  }
  box(0,0,-6,width,depth,6,'#a8bdb5');
  for(let x=20;x<width;x+=20)line([x,0,0],[x,depth,0],'#8ba69e');
  for(let y=20;y<depth;y+=20)line([0,y,0],[width,y,0],'#8ba69e');
  // Die Kontur fasst den PD-Eingang, die Verteilung und vier Wandler zusammen.
  polygon([[1,0,0],[166,0,0],[166,119,0],[29,119,0],[29,61,0],[1,61,0]],'#ffca6444','#a16b20');
  const lift = p => lids.includes(p) ? plate.height-p.h+(exploded?60:0)
    : exploded ? 20+Math.floor(p.y/70)*19 : 0;
  const distance = p => (p.x+p.w/2)*s+(p.y+p.d/2)*c;
  const order = [...(wiring ? wiringParts : parts)].sort((a,b)=>distance(a)-distance(b));
  // Ausschnitt der rechten Gehäusewand hinter den Metallflächen.
  const wall = () => polygon([[width,0,0],[width,136,0],[width,136,88],[width,0,88]],'#b2e3ff66','#80d7ff');
  if(s<=0) wall();
  const pins=[];
  for(const p of order) {
    if(lids.includes(p) && !wiring.inFocus(p))continue;
    const {x,y,w,d,h,kind,id}=p, z=lift(p);
    const accent=conflicts.has(p)?'#ff755d':p===selected?'#c5fc65':'#f1f8f3';
    html+='<g opacity="'+(wiring && !wiring.inFocus(p) ? .18 : 1)+'" data-id="'+id+'"><title>'+label(p)+' · '+size(p)+' mm</title>';
    if(z)line([x,y,0],[x,y,z],'#f4fff8','4 3');
    const piece=(a,b,k,W,D,H,color)=>box(x+a*w,y+b*d,z+k*h,W*w,D*d,H*h,color);
    const metal='#dae5e7', dark='#33434a', gold='#ffc265';
    if(kind==='driver') {
      const layers = [
        [.88,0,0,.12,1,1,metal],
        [.76,.03,.03,.12,.94,.94,'#178267'],
        [.28,.24,.31,.48,.52,.38,dark],
        [0,.08,.08,.76,.84,.16,gold],
        [.13,.08,.78,.63,.84,.15,metal]
      ];
      if(s>0) layers.reverse();
      for(const layer of layers) piece(...layer);
    } else if(kind==='esp') {
      piece(0,0,0,1,1,.15,dark);
      piece(.6,.15,.15,.37,.7,.5,'#122226');
      piece(.6,.16,.65,.27,.68,.25,metal);
      for(const b of sockets)piece(0,b,.15,.13,.25,.5,metal);
      piece(.4,.2,.15,.04,.6,.18,metal);
      header.forEach((pins,side)=>pins.forEach((_,index)=>{
        const [px,py]=pad(side,index);
        piece(px-.014,py-.033,.15,.028,.066,0,gold);
      }));
    } else if(kind==='logic') {
      piece(0,0,0,1,1,.15,'#116a55');
      for(const b of [.1,.6]){
        for(let i=0;i<7;i++)for(const a of [.16,.42])
          piece(a-.035,b+i*.045-.013,.15,.07,.026,.05,metal);
        piece(.19,b-.025,.15,.2,.32,.19,'#19252c');
        piece(.21,b,.34,.025,.025,0,metal);
      }
      piece(.61,.08,.15,.31,.34,.2,dark);
      piece(.56,.58,.15,.14,.33,.2,metal);
    } else if(kind==='power') {
      piece(0,0,0,1,1,.15,'#3089a7');
      for(const b of [.05,.87])for(let i=0;i<10;i++)piece(.035+i*.095,b,.15,.046,.065,0,gold);
      piece(.34,.26,.15,.36,.48,.42,dark);
      piece(.04,.22,.15,.19,.56,.85,metal);
      piece(.77,.21,.15,.17,.58,.67,'#a0c9d6');
    } else if(kind==='laser') {
      piece(0,0,0,1,1,.35,dark);
      piece(.05,.06,.35,.82,.88,.65,metal);
      for(let i=0;i<9;i++)piece(.09+i*.084,.09,1,.038,.82,0,dark);
      piece(.87,.35,.43,.13,.3,.36,gold);
    } else if(kind==='galvo') {
      piece(0,0,0,1,1,.16,metal);
      piece(.5,.05,.16,.44,.74,.84,dark);
      piece(.08,.06,.16,.36,.5,.5,'#72878d');
      piece(.24,.57,.16,.19,.14,.56,'#9ee8ff');
    } else if(kind==='control') {
      piece(0,0,0,1,1,.5,dark);
      ['#f35751',metal,'#bdff7b'].forEach((col,i)=>piece(.06+i*.32,.24,.5,.23,.5,.5-i*.17,col));
    } else if(kind==='fuse') {
      piece(0,0,0,1,1,.55,dark);
      for(let i=0;i<4;i++)piece(.05+i*.24,.12,.55,.18,.76,.45,gold);
    } else {
      piece(0,0,0,1,1,1,kind==='usb'?metal:dark);
      if(kind==='fan') for(let i=0;i<6;i++)piece(.1,.06+i*.15,1,.8,.075,0,'#879a9e');
    }
    if(p===selected||conflicts.has(p)) {
      const corners=[[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]];
      polygon(corners,accent+'42',accent);
    }
    html+='</g>';
    if(s>.98 && tilt>1.2 && kind!=="driver") continue;
    const [a,b]=project(x+w/2,y+d/2,z+h);
    pins.push('<g data-id="'+id+'" transform="translate('+a+' '+b+')"><title>'+label(p)+'</title><circle r="16" fill="'+accent+'" stroke="#123732" stroke-width="2"/><text text-anchor="middle" y="5" font-family="monospace" font-size="15" font-weight="bold" fill="#102e2a">'+number(p)+'</text></g>');
  }
  if(s>0) wall();
  scene.innerHTML=html+(wiring ? wiring.render(scene,project,lift) : pins.join(''));
}
if(select){
select.onchange=()=>choose(select.value);
for(const field of fields)field.oninput=()=>{
  if(fields.every(f=>f.value && f.validity.valid)){
    [selected.w,selected.d,selected.h]=fields.map(f=>f.valueAsNumber);
    saveDimensions();
    update();
  }
};
byId('reset').onclick=()=>{
  for(const p of parts)[p.w,p.d,p.h]=p.initial;
  saveDimensions();
  choose(selected.id);
};
}
byId('home').onclick=()=>{angle=-.18;tilt=.39;draw()};
byId('top').onclick=()=>{angle=tilt=0;draw()};
byId('side').onclick=()=>{
  angle=Math.PI/2;
  tilt=1.28;
  exploded=false;
  byId('split').setAttribute('aria-pressed',false);
  draw();
};
byId('split').onclick=e=>{
  exploded=!exploded;
  e.currentTarget.setAttribute('aria-pressed',exploded);
  draw();
};
function rotate(dx,dy) {
  angle+=dx;
  tilt=Math.min(1.35,Math.max(0,tilt+dy));
  draw();
}
let drag;
scene.onpointerdown=e=>{
  drag={x:e.clientX,y:e.clientY,id:wiring ? e.target.closest('[data-wire]')?.dataset.wire : e.target.closest('[data-id]')?.dataset.id};
  scene.setPointerCapture(e.pointerId);
};
scene.onpointermove=e=>{
  if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dx)+Math.abs(dy)<3)return;
  rotate(dx*.009,dy*.007);
  drag={x:e.clientX,y:e.clientY};
};
scene.onpointerup=()=>{if(drag?.id!=null)(wiring ? wiring.choose : choose)(drag.id);drag=null};
scene.onpointercancel=()=>drag=null;
scene.onkeydown=e=>{
  const delta={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];
  if(delta){e.preventDefault();rotate(...delta)}
};
if(wiring) wiring.choose(0); else choose(parts.find(p=>p.position===11).id);
