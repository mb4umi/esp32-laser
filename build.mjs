// Die gleichen klassischen Skripte wie in der Offline-Ansicht verwenden.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=file=>readFileSync(file,'utf8');
const scripts=['modell.js','plan.js','verkabelung.js'];
const svg=runInNewContext(scripts.map(read).join('\n')+'\nschematic(connections(wiringParts))');
const output=process.argv[2] || 'public';
mkdirSync(output+'/verkabelung',{recursive:true});
for(const file of [...scripts,'aufbau.js','projekt.css','verkabelung/index.html','index.html','software.html','hardware.html','aufbau.html','verkabelung.html'])
  copyFileSync(file,output+'/'+file);
writeFileSync(output+'/gesamtplan.svg',svg);
const usb=read('software.html').match(/<section id="usb">[\s\S]*?(?=<\/main>)/)[0];
const mobile=read('verkabelung.html')
  .replace(/<nav>.*?<\/nav>/,'')
  .replace('software.html#usb','#usb')
  .replace('</main>',()=>usb+'</main>')
  .replace('<link rel="stylesheet" href="projekt.css">',()=>'<style>'+read('projekt.css')+'</style>')
  .replaceAll('gesamtplan.svg','data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
  .replace(/<script src="([\w.]+)"><\/script>/g,(_,file)=>'<script>'+read(file)+'</script>');
writeFileSync(output+'/ESP32-3D.html',mobile);
