const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'../public');
test('all previous local image paths remain visible and fallback exists',()=>{
 const context=vm.createContext({URL,document:{addEventListener(){}}});
 vm.runInContext(fs.readFileSync(path.join(root,'api.js'),'utf8'),context);
 const safe=vm.runInContext('safeImage',context);
 for(const category of ['destinations','tour','flight','hotel','car']){
  const files=fs.readdirSync(path.join(root,'images',category)).filter(f=>f.endsWith('.svg'));
  assert.equal(files.length,30);
  for(const file of files){const url='/images/'+category+'/'+file;assert.equal(safe(url),url);}
 }
 assert.equal(safe('/images/destinations/hunza-valley.jpg'),'/images/destinations/hunza-valley.jpg');
 assert.equal(safe('javascript:alert(1)'),'/images/scenery.svg');
 assert.ok(fs.existsSync(path.join(root,'images/scenery.svg')));
 assert.match(fs.readFileSync(path.join(root,'style.css'),'utf8'),/url\('\/images\/destinations\/hunza-valley\.svg'\)/);
});
