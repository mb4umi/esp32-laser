const byId = id => document.getElementById(id);
const scene = byId('scene');
const select = byId('part');
const fields = ['width','depth','height'].map(byId);
const buck = '<a href="https://www.ebay.de/itm/147448619049">LM2596S laut Händler</a>, ohne zusätzlichen Kühlkörper.';
const bipolar = 'Reserve für DD39AJPA. Platinenmaß und Bauhöhe der Elkos offen.';
const driver = 'Reserve inklusive Klemmen und optionaler Pufferelkos. Ausführung des Sets offen.';
const parts = [];
function add(name, x, y, w, d, h, kind, note) {
  parts.push({name,x,y,w,d,h,kind,note,initial:[w,d,h],id:parts.length});
}
// Koordinaten ab der hinteren linken Plattenecke, in mm.
add('PD-Trigger',10,0,30,30,12,'power','Reserve. Vergleich <a href="https://www.adafruit.com/product/5807">HUSB238</a> mit 24,5 × 20,2 × 4,9.');
add('DC-Verteilung',50,5,72,48,30,'fuse','Reserve für Hauptschalter, Klemmen und abgesicherte Abgänge.');
add('Step-down 5 V',135,6,43,21,14,'power',buck);
add('Step-down 12 V',135,38,43,21,14,'power',buck);
add('±15 V · X',190,7,60,55,30,'power',bipolar);
add('±15 V · Y',260,7,60,55,30,'power',bipolar);
add('Lüfter',415,8,25,60,60,'fan','60 mm laut Bestand. Dicke nach <a href="https://noctua.at/en/nf-a6x25-flx/specification">Noctua NF-A6x25</a> als Vergleich. Gitter zusätzlich.');
add('USB-C-Service',0,95,28,18,14,'usb','Reserve für Buchse und Halter. Stecker und Biegeradius nachmessen.');
add('ESP32-S3 CAM',38,81,62,30,16,'esp','Reserve für das <a href="https://www.ebay.de/itm/306603697557">N16R8-Board</a>. Nur das <a href="https://www.espressif.com/sites/default/files/documentation/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf">WROOM-1-Funkmodul</a> misst 18 × 25,5 × 3,1.');
add('DAC · XY · RGB',110,80,65,56,20,'logic','Reserve für eigene Platine mit <a href="https://ww1.microchip.com/downloads/en/DeviceDoc/22250A.pdf">MCP4922-SL</a> (SOIC-14), Referenz, Analogstufe und <a href="https://www.ti.com/lit/ds/symlink/sn74ahct125.pdf">74AHCT125D</a> (max. 8,75 × 6,2 × 1,75).');
add('Treiber X',187,80,78,62,28,'driver',driver);
add('Treiber Y',275,80,78,62,28,'driver',driver);
add('Sicherheitskette',345,155,85,62,34,'fuse','Reserve für Hardwareabschaltung, Überwachung und Deckelkontakt.');
add('Bedienfeld',345,232,85,45,46,'control','Reserve für Not-Aus, Schlüsselschalter und Emissionsanzeige.');
add('RGB-Laser',12,162,170,110,90,'laser','Reserve nach Verpackungsmaß (17 × 11 × 9 cm) laut Angebot. Modul, Kühlkörper und Austrittshöhe separat messen.');
add('XY-Galvo',200,177,130,80,90,'galvo','Scanner laut neuer Angebotsangabe. Bezug auf Block oder Set noch prüfen. Je Spiegel 12 × 7 × 0,9 laut <a href="hardware.html#galvo">Angebotstext</a>.');
add('Strahlfang',180,317,165,17,68,'trap','Reserve. Die Schutzwirkung lässt sich aus dem Platzmodell nicht ableiten.');

const number = p => String(p.id+1).padStart(2,'0');
const label = p => number(p)+' · '+p.name;
const size = p => [p.w,p.d,p.h].join(' × ').replaceAll('.',',');
const changed = p => [p.w,p.d,p.h].some((v,i)=>v!==p.initial[i]);
for (const p of parts) {
  select.add(new Option(label(p),p.id));
  const row = byId('rows').insertRow();
  row.innerHTML = '<td><button>'+label(p)+'</button></td><td></td><td>'+p.note+'</td>';
  row.querySelector('button').onclick = () => {
    choose(p.id);
    byId('editor').scrollIntoView({block:'center'});
  };
}
let angle = -0.31, tilt = 0.57, exploded = false;
let selected, conflicts;
function choose(id) {
  selected = parts[id];
  select.value = id;
  fields.forEach((f,i)=>f.value=[selected.w,selected.d,selected.h][i]);
  update();
}
function update() {
  const issues = [];
  conflicts = new Set();
  for (const p of parts) {
    const row = byId('rows').rows[p.id];
    row.classList.toggle('selected',p===selected);
    row.cells[1].textContent = size(p)+(changed(p)?' *':'');
    if (p.x+p.w>440 || p.y+p.d>350 || p.h>120) {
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
  byId('result').textContent = issues.join(' · ') || 'Alle 17 Bauräume passen ohne Überschneidung auf die Platte.';
  byId('result').style.color = issues.length?'#ab3212':'';
  draw();
}

// Orthografische Projektion. Sichtbare Seiten vor der Deckfläche zeichnen.
function draw() {
  const c=Math.cos(angle), s=Math.sin(angle), t=Math.cos(tilt), u=Math.sin(tilt);
  const height = exploded ? 210 : 120;
  const scale = Math.min(912/(440*Math.abs(c)+350*Math.abs(s)),
    548/((440*Math.abs(s)+350*Math.abs(c))*t+height*u));
  function project(x,y,z) {
    x-=220; y-=175;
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
  box(0,0,-6,440,350,6,'#a8bdb5');
  for(let x=20;x<440;x+=20)line([x,0,0],[x,350,0],'#8ba69e');
  for(let y=20;y<350;y+=20)line([0,y,0],[440,y,0],'#8ba69e');
  const lift = p => exploded ? 20+Math.floor(p.y/75)*19 : 0;
  const distance = p => (p.x+p.w/2)*s+(p.y+p.d/2)*c;
  const order = [...parts].sort((a,b)=>distance(a)-distance(b));
  const pins=[];
  for(const p of order) {
    const {x,y,w,d,h,kind,id}=p, z=lift(p);
    const accent=conflicts.has(p)?'#ff755d':p===selected?'#c5fc65':'#f1f8f3';
    html+='<g data-id="'+id+'"><title>'+label(p)+' · '+size(p)+' mm</title>';
    if(z)line([x,y,0],[x,y,z],'#f4fff8','4 3');
    const piece=(a,b,k,W,D,H,color)=>box(x+a*w,y+b*d,z+k*h,W*w,D*d,H*h,color);
    const metal='#dae5e7', dark='#33434a', gold='#ffc265';
    if(['power','logic','driver','esp'].includes(kind)) {
      piece(0,0,0,1,1,.15,kind==='power'?'#3089a7':'#178267');
      for(const b of [.05,.87])for(let i=0;i<10;i++)piece(.035+i*.095,b,.15,.046,.065,0,gold);
      piece(.34,.26,.15,.36,.48,.42,kind==='esp'?metal:dark);
      piece(.04,.22,.15,.19,.56,.85,kind==='driver'?gold:metal);
      piece(.77,.21,.15,.17,.58,.67,kind==='esp'?dark:'#a0c9d6');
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
    const [a,b]=project(x+w/2,y+d/2,z+h);
    pins.push('<g data-id="'+id+'" transform="translate('+a+' '+b+')"><title>'+label(p)+'</title><circle r="16" fill="'+accent+'" stroke="#123732" stroke-width="2"/><text text-anchor="middle" y="5" font-family="monospace" font-size="15" font-weight="bold" fill="#102e2a">'+number(p)+'</text></g>');
  }
  scene.innerHTML=html+pins.join('');
}
select.onchange=()=>choose(select.value);
for(const field of fields)field.oninput=()=>{
  if(fields.every(f=>f.value && f.validity.valid)){
    [selected.w,selected.d,selected.h]=fields.map(f=>f.valueAsNumber);
    update();
  }
};
byId('reset').onclick=()=>{
  for(const p of parts)[p.w,p.d,p.h]=p.initial;
  choose(selected.id);
};
byId('home').onclick=()=>{angle=-.31;tilt=.57;draw()};
byId('top').onclick=()=>{angle=tilt=0;draw()};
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
  drag={x:e.clientX,y:e.clientY,id:e.target.closest('[data-id]')?.dataset.id};
  scene.setPointerCapture(e.pointerId);
};
scene.onpointermove=e=>{
  if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dx)+Math.abs(dy)<3)return;
  rotate(dx*.009,dy*.007);
  drag={x:e.clientX,y:e.clientY};
};
scene.onpointerup=()=>{if(drag?.id!=null)choose(drag.id);drag=null};
scene.onpointercancel=()=>drag=null;
scene.onkeydown=e=>{
  const delta={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];
  if(delta){e.preventDefault();rotate(...delta)}
};
choose(14);
