// Kontakte in lokalen Bauteilkoordinaten, passend zu den Körpern in aufbau.js.
const rails = {
  '20 V':'#ff9635', '+15 V':'#ff5050', '−15 V':'#cb90ff', '12 V':'#ffde47',
  '5 V':'#ff8db7', '3,3 V':'#b4ef63', 'GND':'#d5dee6', 'VREF offen':'#cea379'
};
const signals = {
  'SPI / LDAC':'#47b4ff', 'DAC analog':'#4be2b1', 'XY analog':'#20bb72',
  'Motor / Feedback':'#afacff', 'RGB · GPIO':'#05e8df', 'RGB · TTL':'#fa70ee',
  'USB-C':'#797bff', 'Schutz':'#fcb485'
};
function connections(parts) {
  const nets = [];
  const contact = (id,x,y,z,name,module) => ({part:parts[id],x,y,z,name,module});
  const terminal = (id,x,y,name,z=1) => contact(id,x,y,z,parts[id].name+' · '+name+' *');
  function esp(pin,role=''){
    const side=header.findIndex(pins=>pins.includes(pin));
    const index=header[side].indexOf(pin);
    const name=role?'GPIO'+pin:pin;
    return {...contact(8,...pad(side,index),.15,
      'ESP32 · '+name+' ('+(side?'rechts':'links')+' '+(index+1)+')'),pin,role};
  }
  const chip = (pin,name,rgb=false) => contact(9,pin<=7?.16:.42,
    (rgb?.6:.1)+(pin<=7?pin-1:14-pin)*.045,.2,
    (rgb?'74AHCT125':'MCP4922')+' · '+pin+' '+name,rgb?'rgb':'dac');
  const buffer = (pin,name) => chip(pin,name,true);
  function add(type,group,title,a,b,conditional=false){
    const color=rails[type] || signals[type];
    if(!color)throw Error('Fehlende Leitungsfarbe: '+type);
    nets.push({group,title:conditional ? title+" · prüfen" : title,a,b,type,color,conditional,power:Object.hasOwn(rails,type),id:nets.length});
  }
  const spi='ESP32 → MCP4922';
  add('SPI / LDAC',spi,'Daten · MOSI',esp('11','MOSI'),chip(5,'SDI'));
  add('SPI / LDAC',spi,'Takt · SCK',esp('12','SCK'),chip(4,'SCK'));
  add('SPI / LDAC',spi,'Auswahl · CS',esp('10','CS'),chip(3,'/CS'));
  add('SPI / LDAC',spi,'Übernahme · LDAC',esp('13','LDAC'),chip(8,'/LDAC'));

  for(const [i,axis] of ['X','Y'].entries()){
    const group='Achse '+axis, y=.16+i*.18;
    add('DAC analog',group,'DAC → XY-Stufe',i?chip(10,'VOUTB'):chip(14,'VOUTA'),
      contact(9,.61,y,.35,'XY-Stufe · '+axis+' IN *','xy'));
    add('XY analog',group,'XY-Stufe → Treiber',contact(9,.92,y,.35,'XY-Stufe · '+axis+' OUT *','xy'),
      terminal(10+i,0,.68,'Sollwert',.16));
    add('Motor / Feedback',group,'Motor / Rückmeldung',terminal(10+i,.13,.78,'Kabelsatz',.85),
      terminal(15,i?.72:.25,.15,'Achse '+axis,i?1:.66));
  }
  for(const [i,color] of ['R','G','B'].entries()){
    const group='Farbe '+color;
    add('RGB · GPIO',group,'GPIO'+(4+i)+' → Puffer',esp(String(4+i),color),buffer([2,5,9][i],(1+i)+'A'));
    add('RGB · TTL',group,'Puffer → TTL '+color,buffer([3,6,8][i],(1+i)+'Y'),terminal(14,.56+i*.09,.03,'TTL '+color,.35));
  }
  add('USB-C','USB · nativer Port','USB-C-Kabel',contact(7,.5,.98,.5,'USB-C-Service · Verlängerung'),
    contact(8,0,sockets[1]+.125,.4,'ESP32 · native USB-C-Buchse *'));
  add('Schutz','Schutz','Not-Aus / Schlüssel',terminal(13,.25,.12,'Kontakte',.5),terminal(12,.25,.88,'Überwachung'));
  add('Schutz','Schutz','Anzeige',terminal(12,.8,.88,'Status'),terminal(13,.8,.24,'Anzeige',.66));

  // Paare mit getrennten Hin- und Rückleitern. Die Klemmen sind Entwurfspositionen.
  function pair(group,title,volts,from,to) {
    for(const i of [0,1]) {
      const rail=i?'GND':volts;
      add(rail,group,title+' · '+rail,from(i,rail),to(i,rail));
    }
  }
  pair('Einspeisung','PD → Hauptschalter','20 V',
    (i,v)=>terminal(0,.92,.3+i*.4,v,.15),(i,v)=>terminal(1,.1,.3+i*.4,'IN '+v));
  for(const [j,label] of ['5 V','12 V','X','Y'].entries()){
    pair('Verteilung','Zweig '+label,'20 V',
      (i,v)=>terminal(1,.33+j*.18,.22+i*.48,label+' / '+v),
      (i,v)=>terminal(2+j,.06,.08+i*.82,'IN '+v,.15));
  }
  const buckOut=(id,i,v)=>terminal(id,.91,.08+i*.82,'OUT '+v,.15);
  pair('Logik','ESP32','5 V',(i,v)=>buckOut(2,i,v),i=>esp(i?'GND':'5V'));
  pair('Logik','RGB-Puffer','5 V',(i,v)=>buckOut(2,i,v),i=>i?buffer(7,'GND'):buffer(14,'VCC'));
  pair('Logik','DAC','3,3 V',i=>i?esp('GND'):esp('3V3'),i=>i?chip(12,'VSS / GND'):chip(1,'VDD'));
  for(const [i,ch] of ['A','B'].entries())
    add('VREF offen','Logik','Referenz '+ch,contact(9,.63,.63+i*.2,.35,'Referenz · Spannung offen *','ref'),chip(i?11:13,'VREF'+ch));
  for(const i of [0,1])for(const [j,v] of ['+15 V','GND','−15 V'].entries())
    add(v,'Treiber '+(i?'Y':'X'),v,terminal(4+i,.52+j*.19,.9,v,.15),terminal(10+i,0,.15+j*.15,v,.16));
  pair('Laser','Zur Abschaltung','12 V',(i,v)=>buckOut(3,i,v),(i,v)=>terminal(12,.35+i*.22,.15,'IN '+v));
  pair('Laser','Zum Modul','12 V',(i,v)=>terminal(12,.11,.4+i*.3,'OUT '+v),(i,v)=>terminal(14,.25+i*.12,.03,v,.35));

  // Bezugspotentiale auf der Signalplatine. Kein zusätzlicher Lastpfad über GPIO-Kabel.
  const vss=chip(12,'VSS / GND');
  add('GND','Signalplatine','GND · Referenz',contact(9,.70,.74,.35,'Referenz · GND *','ref'),vss);
  add('GND','Signalplatine','GND · XY-Stufe',vss,contact(9,.61,.25,.35,'XY-Stufe · Signal-GND *','xy'));
  // Nur bei bestätigten massebezogenen Eingängen, nie an einen negativen Signaleingang.
  for(const [i,axis] of ['X','Y'].entries())
    add('GND','Signalbezug','GND · Achse '+axis,
      contact(9,.92,.23+i*.17,.35,'XY-Stufe · GND '+axis+' *','xy'),
      terminal(10+i,0,.81,'Signal-GND',.16),true);
  add('GND','Signalbezug','GND · TTL',buffer(7,'GND'),terminal(14,.83,.03,'TTL-GND',.35),true);
  add('GND','Signalbezug','GND · Anzeige',terminal(12,.68,.88,'Anzeige-GND'),terminal(13,.68,.24,'Anzeige-GND',.5),true);
  return nets;
}

function createWiring(parts,draw){
  const nets=connections(parts);
  const plan=URL.createObjectURL(new Blob([schematic(nets)],{type:'image/svg+xml'}));
  document.querySelector('.plan img').src=byId('openPlan').href=plan;
  const pins=new Map();
  for(const n of nets)for(const end of [n.a,n.b])
    if(end.pin)pins.set(end.pin,{...end,color:n.color});
  header.forEach((row,side)=>row.forEach((pin,index)=>{
    const y=64+index*24,x=side?380:50, entry=pins.get(pin);
    const label=entry?.role ? entry.role+' '+pin : pin;
    byId('headerPins').insertAdjacentHTML('beforeend',`
      <rect x="${x-45}" y="${y-10}" width="90" height="21" rx="5" fill="${entry?.color || '#eef1ec'}"/>
      <text x="${x}" y="${y+6}" fill="#101615">${label}</text>
      <circle cx="${side?311:119}" cy="${y}" r="6" fill="#101615" stroke="#e4bf79" stroke-width="3"/>`);
  }));
  const list=byId('nets'), ends=byId('ends');
  const ground=byId('ground');
  const visible=n=>ground.getAttribute('aria-pressed')==='true' ? n.type==='GND'
    : byId(n.power?'power':'signal').checked;
  let active=nets[0];
  function choose(id){
    active=nets[id];
    for(const button of list.querySelectorAll('button'))
      button.setAttribute('aria-pressed',button.value===String(id));
    ends.innerHTML=active ? (active.conditional?'<strong>Nur nach Prüfung der Schnittstelle</strong>':'')+'<span><b>A</b>'+active.a.name+'</span><span><b>B</b>'+active.b.name+'</span>'
      : nets.some(visible)?'Leitung im Modell oder in der Liste auswählen':'Strom oder Signal einschalten';
    if(active) {
      const current=list.querySelector('[aria-pressed=true]');
      if(current.offsetTop<list.scrollTop || current.offsetTop+current.offsetHeight>list.scrollTop+list.clientHeight)
        list.scrollTop=current.offsetTop-40;
    }
    draw();
  }
  function refresh(){
    let group='';
    list.replaceChildren();
    byId('legend').replaceChildren();
    for(const [type,color] of Object.entries({...signals,...rails})){
      if(!nets.some(n=>visible(n) && n.type===type))continue;
      const key=document.createElement('span');
      key.style.setProperty('--wire',color);
      key.textContent=type;
      byId('legend').append(key);
    }
    for(const n of nets.filter(visible)){
      if(n.group!==group){
        group=n.group;
        const heading=document.createElement('strong');
        heading.textContent=group;
        list.append(heading);
      }
      const button=document.createElement('button');
      button.value=n.id;
      button.textContent=n.title;
      button.title=n.a.name+' ↔ '+n.b.name;
      button.style.setProperty('--wire',n.color);
      button.onclick=()=>choose(n.id);
      list.append(button);
    }
    if(!group)list.textContent='Beide Ebenen ausgeblendet';
  }
  ground.onclick=()=>{
    const enabled=ground.getAttribute('aria-pressed')!=='true';
    ground.setAttribute('aria-pressed',enabled);
    if(enabled){
      byId('power').checked=true;
      byId('signal').checked=false;
    }
    refresh();
    choose(null);
  };
  for(const id of ['signal','power'])byId(id).onchange=()=>{
    ground.setAttribute('aria-pressed',false);
    refresh();
    choose(null);
  };
  byId('all').onclick=()=>{
    ground.setAttribute('aria-pressed',false);
    refresh();
    choose(null);
  };
  refresh();
  for(const n of nets){
    const row=byId('connections').insertRow();
    for(const value of [n.group+' · '+n.title,n.a.name,n.b.name])
      row.insertCell().textContent=value;
    row.style.setProperty('--wire',n.color);
    if(!n.title.includes(n.type))row.cells[0].prepend(n.type+' · ');
  }

  function render(scene,project,lift){
    function position({part:p,x,y,z}){
      return [p.x+x*p.w,p.y+y*p.d,lift(p)+z*p.h];
    }
    function route(n){
      const a=position(n.a), b=position(n.b);
      const h=Math.max(a[2],b[2])+9+(n.id%5)*3;
      return [a,[a[0],a[1],h],[b[0],b[1],h],b].map(p=>project(...p));
    }
    let width=1000, x=500, y=300;
    if(active){
      const points=route(active);
      const bounds=i=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))];
      const [left,right]=bounds(0),[top,bottom]=bounds(1);
      width=Math.max(150,(right-left)*1.45,(bottom-top)*2.5);
      x=(left+right)/2;
      y=(top+bottom)/2;
    }
    scene.setAttribute('viewBox',[x-width/2,y-width*.3,width,width*.6].join(' '));
    const k=width/1000;
    let svg='';
    for(const n of active?[active]:nets.filter(visible)){
      const points=route(n), color=n.color;
      const path='M'+points.join(' L');
      const dash=n.conditional?' stroke-dasharray="'+12*k+' '+8*k+'"':'';
      svg+='<g data-wire="'+n.id+'" stroke-linejoin="round" fill="none"><title>'+n.a.name+' ↔ '+n.b.name+'</title>';
      svg+='<path d="'+path+'" stroke="#0a2830" stroke-width="'+k*(active?10:6)+'"/>';
      svg+='<path d="'+path+'" stroke="'+color+'"'+dash+' stroke-width="'+k*(active?6:3)+'"/>';
      svg+='<path d="'+path+'" stroke="transparent" stroke-width="'+k*16+'"/>';
      for(const i of [0,3]){
        const [px,py]=points[i];
        svg+='<g transform="translate('+px+' '+py+') scale('+k+')">';
        svg+='<circle r="'+(active?10:5)+'" fill="'+color+'" stroke="#08272b" stroke-width="3"/>';
        if(active){
          const dx=px<x?-44:44,dy=py<y?-44:44;
          svg+='<path d="M0 0 L'+dx+' '+dy+'" stroke="white" stroke-width="3"/>';
          svg+='<circle cx="'+dx+'" cy="'+dy+'" r="26" fill="#102e2a" stroke="white" stroke-width="3"/>';
          svg+='<text x="'+dx+'" y="'+(dy+10)+'" text-anchor="middle" fill="white" font-size="30" font-weight="bold">'+(i?'B':'A')+'</text>';
        }
        svg+='</g>';
      }
      svg+='</g>';
    }
    return svg;
  }
  const inFocus=p=>!active || active.a.part===p || active.b.part===p;
  return {render,choose,inFocus};
}
