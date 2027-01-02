const buck = '<a href="https://www.ebay.de/itm/147448619049">LM2596S laut Händler</a>, ohne zusätzlichen Kühlkörper.';
const bipolar = 'Reserve für DD39AJPA. Platinenmaß und Bauhöhe der Elkos offen.';
const driver = 'Hochkant an der rechten Wand. Reserve 78 × 62 × 28 mm gedreht, Metallfläche außen. Kontaktfläche und Klemmen am gelieferten Treiber prüfen.';
const plate = {width:320, depth:240, height:120};
const parts = [];
function add(position, name, x, y, w, d, h, kind, note) {
  parts.push({position,name,x,y,w,d,h,kind,note,initial:[w,d,h],id:parts.length});
}
// Koordinaten ab der hinteren linken Plattenecke, in mm.
add(1, 'PD-Trigger',69,0,30,30,12,'power','Reserve. Vergleich <a href="https://www.adafruit.com/product/5807">HUSB238</a> mit 24,5 × 20,2 × 4,9.');
add(2, 'DC-Verteilung',32,64,72,48,30,'fuse','Reserve für Hauptschalter, Klemmen und abgesicherte Abgänge.');
add(3, 'Step-down 5 V',112,64,43,21,14,'power',buck);
add(4, 'Step-down 12 V',112,92,43,21,14,'power',buck);
add(5, '±15 V · X',4,3,60,55,30,'power',bipolar);
add(6, '±15 V · Y',104,3,60,55,30,'power',bipolar);
add(7, 'Lüfter',0,61,25,60,60,'fan','60 mm laut Bestand. Dicke nach <a href="https://noctua.at/en/nf-a6x25-flx/specification">Noctua NF-A6x25</a> als Vergleich. Gitter zusätzlich.');
add(8, 'USB-C-Service',246,0,18,28,14,'usb','Reserve für Buchse und Halter. Stecker und Biegeradius nachmessen.');
add(9, 'ESP32-S3 CAM',173,77,62,30,16,'esp','Reserve für das <a href="https://www.ebay.de/itm/306603697557">N16R8-Board</a>. Nur das <a href="https://www.espressif.com/sites/default/files/documentation/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf">WROOM-1-Funkmodul</a> misst 18 × 25,5 × 3,1.');
add(10, 'DAC · XY · RGB',171,5,65,56,20,'logic','Reserve für eigene Platine mit <a href="https://ww1.microchip.com/downloads/en/DeviceDoc/22250A.pdf">MCP4922-SL</a> (SOIC-14), Referenz, Analogstufe und <a href="https://www.ti.com/lit/ds/symlink/sn74ahct125.pdf">74AHCT125D</a> (max. 8,75 × 6,2 × 1,75).');
add(11, 'Treiber X',plate.width-28,3,28,62,78,'driver',driver);
add(12, 'Treiber Y',plate.width-28,71,28,62,78,'driver',driver);
add(15, 'RGB-Laser',5,125,170,110,90,'laser','Reserve nach Verpackungsmaß (17 × 11 × 9 cm) laut Angebot. Modul, Kühlkörper und Austrittshöhe separat messen.');
add(16, 'XY-Galvo',185,140,130,80,90,'galvo','Scanner laut neuer Angebotsangabe. Bezug auf Block oder Set noch prüfen. Je Spiegel 12 × 7 × 0,9 laut <a href="hardware.html#galvo">Angebotstext</a>.');


// Deckelreservierungen werden nur für die Kabelansicht eingeblendet.
// Die Positionsnummer bleibt unabhängig von der Reihenfolge der Plattenteile.
const lids=[
  {position:13,name:'Sicherheitskette',x:30,y:8,w:85,d:62,h:34,kind:'fuse'},
  {position:14,name:'Bedienfeld',x:122,y:15,w:85,d:45,h:46,kind:'control'}
];
const wiringParts=[...parts,...lids].sort((a,b)=>a.position-b.position);

// Draufsicht mit Antenne oben. Im 3D-Modell zeigt die Antenne nach rechts.
const header = [
  '3V3 EN 4 5 6 7 15 16 17 18 8 3 46 9 10 11 12 13 14 5V'.split(' '),
  'TX RX 1 2 42 41 40 39 38 37 36 35 0 45 48 47 21 20 19 GND'.split(' ')
];
const pad = (side,index) => [.94-index*.046,side ? .08 : .92];
const sockets = [.18,.57];
