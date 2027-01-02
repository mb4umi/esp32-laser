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


// Draufsicht mit Antenne oben. Im 3D-Modell zeigt die Antenne nach rechts.
const header = [
  '3V3 EN 4 5 6 7 15 16 17 18 8 3 46 9 10 11 12 13 14 5V'.split(' '),
  'TX RX 1 2 42 41 40 39 38 37 36 35 0 45 48 47 21 20 19 GND'.split(' ')
];
const pad = (side,index) => [.94-index*.046,side ? .08 : .92];
const sockets = [.18,.57];
