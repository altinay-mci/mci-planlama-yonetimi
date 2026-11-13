const {test}=require('node:test');
const assert=require('node:assert/strict');
const {stockGrouping}=require('../dist');
const config={components:[{key:'series',options:[{id:'hc',code:'6'},{id:'sp',code:'7'},{id:'ti',code:'4'}]}]};
test('Müşteri grup kodu aile kısa kodudur; eski baştaki sıfır korunur',()=>{
 assert.equal(stockGrouping(config,{series:'hc'},'standard','0123').customerGroupCode,'0123');
 assert.equal(stockGrouping(config,{series:'hc'},'special',null).customerGroupCode,'');
});
test('Ana grup serinin kodundan gelir; seçenek kimliğine veya rastgele özel ürün koduna bağlı değildir',()=>{
 assert.equal(stockGrouping(config,{series:'hc'},'standard','1234').mainGroupCode,'01.01');
 assert.equal(stockGrouping(config,{series:'sp'},'special',null).mainGroupCode,'01.02');
});
test('Eşlemesi doğrulanmayan seri için ana grup tahmin edilmez',()=>{
 assert.equal(stockGrouping(config,{series:'ti'},'standard','1234').mainGroupCode,null);
 assert.equal(stockGrouping(config,{series:'other'},'standard','1234').mainGroupCode,null);
});
