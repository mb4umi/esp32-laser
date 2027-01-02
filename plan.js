// Nur Layoutdaten. Gleiche Leiterarten zwischen zwei Modulen werden gebündelt.
function schematic(nets) {
  const modules = [
    [0,30,145,'USB-PD · Netzteil'],[1,315,145,'Schalter · Sicherungen'],
    [7,600,145,'PC · Verlängerung'],['ref',900,145,'Spannung offen'],
    [2,110,290,'LM2596S'],[8,390,290,'Kamera abgesteckt'],
    ['dac',670,290,'Dual-DAC'],['xy',950,290,'Versorgung offen'],
    [4,110,450,'DD39AJPA'],[5,110,575,'DD39AJPA'],
    [10,670,450,'Pufferelkos optional'],[11,670,575,'Pufferelkos optional'],
    [15,950,510,'X und Y'],[3,110,725,'LM2596S'],[12,390,725,'Abschaltung'],
    ['rgb',670,725,'RGB-Puffer'],[14,950,725,'TTL · 200 mW'],
    [13,390,870,'Not-Aus · Anzeige'],[6,950,870,'Spannung offen']
  ];
  const paths = {
    '0:1':'M240 180H315','7:8':'M705 215V250H490V290','ref:dac':'M1005 215V260H800V290',
    '2:8':'M320 325H390','8:dac':'M600 325H670','dac:xy':'M880 325H950',
    'xy:10':'M1010 360V395H805V450','xy:11':'M1100 360V410H910V550H805V575',
    '4:10':'M320 485H670','5:11':'M320 610H670',
    '10:15':'M880 485H930V530H950','11:15':'M880 610H930V560H950',
    '8:rgb':'M530 360V390H620V685H720V725','rgb:14':'M880 760H950',
    '2:rgb':'M265 360V410H635V670H810V725',
    '3:12':'M320 760H390','12:14':'M560 795V833H1050V795',
    '13:12':'M450 870V795','12:13':'M540 795V870'
  };
  const branches=[2,4,5,3];
  const tapX=id=>75-branches.indexOf(id)*15;
  branches.forEach((id,i)=>paths['1:'+id]='M420 215V240H'+tapX(id)+'V'+[325,485,610,760][i]+'H110');
  const groups=new Map(), names=new Map();
  function moduleId(end){
    if(end.part.position!==10)return end.part.position-1;
    return end.module;
  }
  for(const n of nets){
    const key=moduleId(n.a)+':'+moduleId(n.b);
    if(!groups.has(key))groups.set(key,new Map());
    const types=groups.get(key);
    if(!types.has(n.type))types.set(n.type,[]);
    types.get(n.type).push(n);
    for(const end of [n.a,n.b])names.set(moduleId(end),end.module?end.name.split(' · ')[0]:end.part.name);
  }
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 970" role="img" aria-label="Gesamtplan ESP32-S3"><rect width="100%" height="100%" fill="#102e2a"/><g font-family="system-ui,sans-serif" font-size="16" fill="white">';
  Object.entries({...rails,...signals}).forEach(([type,color],i)=>{
    const x=30+(i%6)*195,y=28+Math.floor(i/6)*34;
    svg+='<rect x="'+x+'" y="'+(y-10)+'" width="24" height="6" rx="3" fill="'+color+'"/><text x="'+(x+32)+'" y="'+y+'">'+type+'</text>';
  });
  for(const [key,types] of groups){
    if(!paths[key])throw Error('Layout für Verbindung '+key+' fehlt');
    let offset=-5*(types.size-1);
    for(const [type,lines] of types){
      const title=lines.map(n=>n.a.name+' ↔ '+n.b.name).join(' / ');
      const color=lines[0].color;
      const dash=lines[0].conditional?' stroke-dasharray="6 7"':'';
      // Versatz auf beiden Achsen für abgewinkelte Leiter. Enden liegen unter den Modulen.
      svg+='<path d="'+paths[key]+'" transform="translate('+offset+' '+offset+')" fill="none" stroke="'+color+'" stroke-width="4"'+dash+' stroke-linecap="round" stroke-linejoin="round"><title>'+type+' · '+title+'</title></path>';
      offset+=10;
    }
  }
  // Anschlusspunkte nur an den Abzweigen der beiden Versorgungsschienen.
  for(const id of branches.slice(0,-1)){
    const types=groups.get('1:'+id);
    if(!types)continue;
    let offset=-5*(types.size-1);
    for(const lines of types.values()){
      svg+='<circle cx="'+(tapX(id)+offset)+'" cy="'+(240+offset)+'" r="5" fill="'+lines[0].color+'"/>';
      offset+=10;
    }
  }
  for(const [id,x,y,sub] of modules){
    svg+='<g transform="translate('+x+' '+y+')" text-anchor="middle"><rect x="-7" y="-7" width="224" height="84" rx="12" fill="#193e38" stroke="#799e95"/><text x="105" y="30" font-size="19" font-weight="bold">'+(names.get(id)||wiringParts[id].name)+'</text><text x="105" y="55" fill="#c4ddd6">'+sub+'</text></g>';
  }
  svg+='<text x="30" y="888">GND · Rückleiter je Zweig</text><text x="30" y="916">Gestrichelt · Anschluss prüfen</text>';
  return svg+'</g></svg>';
}
