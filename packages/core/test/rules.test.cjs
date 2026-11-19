const {test}=require('node:test');
const assert=require('node:assert/strict');
const {seeds,resolveCandidate,expandGroups,suffix,validateConfig,missingTechnical}=require('../dist');
const scheme=(index=0)=>({id:`scheme-${index}`,groupId:`group-${index}`,version:1,active:true,name:seeds[index].name,config:structuredClone(seeds[index]),createdAt:''});
const features={series:'6',flute:'6',coating:'0',form:'2',blank:'1',tolerance:'04',diameter:'M12',cooling:'EXTERNAL',direction:'RIGHT'};
test('PDM M MF Mak. Klv!A2/F2/AH2 örneği birebir eşleşir',()=>{
  const p=resolveCandidate(scheme(),'standard',features);
  assert.equal(p.baseCode,'180667021040012');assert.equal(p.articleCode,'66702104');assert.equal(p.diameterCode,'12.000');
  assert.equal(p.nameTr,'Makine Kılavuzu HSS-E-PM / Açık Delik / M12 / 4HX / Sağ Diş / DIN 376 /  Form B');
  assert.equal(p.nameEn,'Machine Taps HSS-E-PM / Through / M12 / 4HX / Right-Hand / DIN 376 /  Form B');
});
test('M standart hatve 00; MF hatve ve çap gösterimi ayrı eşlemelerden gelir',()=>{
  assert.equal(resolveCandidate(scheme(),'standard',features).baseCode.slice(11,13),'00');
  const fine=resolveCandidate(scheme(1),'standard',{...features,series:'7',flute:'6',form:'2',blank:'3',tolerance:'08',pitch:'03',diameter:'M08'});
  assert.equal(fine.baseCode,'180768023080308');assert.equal(fine.size,'M08x1.00');assert.equal(fine.diameterCode,'8.005');
});

test('MF M14 üç hatve için ayrı kod, ad, sipariş çapı ve teknik kimlik üretir',()=>{
  const group={schemeId:'scheme-1',kind:'standard',selections:{series:['6'],flute:['6'],coating:['0'],form:['2'],blank:['3'],tolerance:['08'],pitch:['03','04','05']},diameters:['M14'],cooling:'EXTERNAL',direction:'RIGHT'};
  const items=expandGroups([group],[scheme(1)]);assert.equal(items.length,3);
  assert.deepEqual(items.map(p=>p.size),['M14x1.00','M14x1.25','M14x1.50']);
  assert.deepEqual(items.map(p=>p.baseCode.slice(11,13)),['03','04','05']);
  assert.deepEqual(items.map(p=>p.diameterCode),['14.005','14.006','14.007']);
  assert.equal(new Set(items.map(p=>p.baseCode)).size,3);assert.equal(new Set(items.map(p=>p.technicalKey)).size,3);
  assert.equal(new Set(items.map(p=>p.articleCode)).size,1);
  assert.equal(expandGroups([{...group,diameters:['M12','M14']}],[scheme(1)]).length,6);
});

test('MF eşleşme tablosu çap ve hatveleri birbirine çaprazlamaz',()=>{
  const diameterPitches=[{diameter:'M06',pitch:'01'},{diameter:'M06',pitch:'02'},{diameter:'M14',pitch:'03'},{diameter:'M14',pitch:'05'}];
  const group={schemeId:'scheme-1',kind:'standard',selections:{series:['7'],flute:['6'],coating:['0'],form:['2'],blank:['3'],tolerance:['08'],pitch:['01','02','03','05']},diameters:['M06','M14'],diameterPitches,cooling:'EXTERNAL',direction:'RIGHT'};
  const items=expandGroups([group],[scheme(1)]);assert.equal(items.length,4);
  assert.deepEqual(items.map(p=>p.size),['M06x0.50','M06x0.75','M14x1.00','M14x1.50']);
  assert.equal(expandGroups([{...group,selections:{...group.selections,tolerance:['08','18']}}],[scheme(1)]).length,8);
  assert.throws(()=>expandGroups([{...group,diameterPitches:[]}],[scheme(1)]),/en az bir|En az bir/);
  assert.throws(()=>expandGroups([{...group,diameterPitches:[diameterPitches[0],diameterPitches[0]]}],[scheme(1)]),/iki kez/);
  assert.throws(()=>expandGroups([{...group,schemeId:'scheme-0'}],[scheme()]),/yalnız MF/);
});
test('PDM UNF!A2 örneği çapın tanımlı hatve kodunu kullanır',()=>{
  const p=resolveCandidate(scheme(3),'standard',{...features,series:'7',flute:'4',form:'3',blank:'3',tolerance:'23',diameter:'10-32'});
  assert.equal(p.baseCode,'180746033235301');assert.equal(p.diameterCode,'4.826');
  assert.equal(p.nameTr,'Makine Kılavuzu HSS-E / Kör Delik / 10-32 UNF / 2B / Sağ Diş / DIN 374 / Form C');
});
test('PDM Ovalama Kılavuz!A2/F2 örneği doğru ad dizilimini korur',()=>{
  const p=resolveCandidate(scheme(),'standard',{...features,flute:'8',form:'3',tolerance:'16',diameter:'M08'});
  assert.equal(p.baseCode,'180687031160008');
  assert.equal(p.nameTr,'Yağ Kanallı Ovalama Kılavuz HSS-E-PM / Açık-Kör Delik / M08 / ISO 3X (6GX) / Sağ Diş / DIN 376 /  Form C');
});
test('M2,5 ve M35/M60 sipariş çap gösterimleri',()=>{
  for (const [diameter,order] of [['M2.5','2.500'],['M35','35.000'],['M60','60.000']]) assert.equal(resolveCandidate(scheme(),'standard',{...features,diameter}).diameterCode,order);
});
test('özel ürün article/sipariş kodu üretmez; soğutma iki türde de eklenir',()=>{
  const special=resolveCandidate(scheme(),'special',{...features,cooling:'ICAR'});
  assert.equal(special.baseCode,'');assert.equal(special.articleCode,null);assert.equal(special.diameterCode,null);
  assert.equal(suffix('1234567890','ICAR'),'1234567890-ICAR');assert.equal(suffix('180667021040012','ICR'),'180667021040012-ICR');
  assert.notEqual(special.technicalKey,resolveCandidate(scheme(),'standard',{...features,cooling:'ICAR'}).technicalKey);
});
test('aynı özellikler yeni algoritma sürümüyle mükerrerlikten kaçamaz',()=>{
  const s=scheme();const old=resolveCandidate(s,'standard',features);s.version=2;s.id='new-version';s.config.name='Yeni ad';
  // Seçeneğin kod gösterimi değişse de kararlı id aynı fiziksel seçimi temsil eder.
  s.config.components.find(c=>c.key==='coating').options.find(o=>o.id==='0').code='9';
  const next=resolveCandidate(s,'standard',features);assert.equal(next.technicalKey,old.technicalKey);assert.notEqual(next.baseCode,old.baseCode);
});
test('iki kanal × iki kaplama × seçili iki çap: 8 ürün; DIN ayrı ailelerdir',()=>{
  const selections={series:['4'],flute:['4','5'],coating:['0','1'],form:['3'],blank:['2'],tolerance:['08']};
  const a={schemeId:'scheme-0',kind:'standard',selections,diameters:['M03','M10'],cooling:'EXTERNAL',direction:'RIGHT'};
  const items=expandGroups([a],[scheme()]);assert.equal(items.length,8);assert.equal(new Set(items.map(p=>p.articleCode)).size,4);
  assert.equal(items.find(p=>p.features.diameter==='M03').articleCode,items.find(p=>p.features.diameter==='M10').articleCode);
  const b={...a,selections:{...selections,blank:['1']},diameters:['M12','M24']};
  assert.equal(new Set(expandGroups([a,b],[scheme()]).map(p=>p.articleCode)).size,8);
});
test('aynı ürünün iki kez seçildiği toplu iş reddedilir',()=>{
  const a={schemeId:'scheme-0',kind:'standard',selections:Object.fromEntries(Object.entries(features).filter(([k])=>!['diameter','cooling','direction'].includes(k)).map(([k,v])=>[k,[v]])),diameters:['M12'],cooling:'EXTERNAL',direction:'RIGHT'};
  assert.throws(()=>expandGroups([a,a],[scheme()]),/birden fazla/);
});
test('adı, ad şablonunu ve Ar-Ge ölçülerini kimlik yerine kullanmaz',()=>{
  const p=resolveCandidate(scheme(),'standard',features);assert.equal(p.technicalKey,resolveCandidate(scheme(),'standard',{...features,L1:'100'}).technicalKey);
  assert.equal(p.technicalKey,resolveCandidate(scheme(),'standard',{...features,L1:'110'}).technicalKey);
  assert.equal(missingTechnical({L1:100}).length,6);assert.equal(missingTechnical({}).length,7);assert.deepEqual(missingTechnical({L1:1,L2:1,L3:1,P:1,DK:1,D2:1,SW:1}),[]);
});
test('eksik/bozuk kurallar ve geçersiz yön reddedilir',()=>{
  const s=scheme();s.config.nameTemplateTr='{doesNotExist}';assert.throws(()=>validateConfig(s.config),/bilinmeyen/);
  assert.throws(()=>resolveCandidate(scheme(),'standard',{...features,coating:'999'}),/Kaplama/);
  assert.throws(()=>resolveCandidate(scheme(),'standard',{...features,direction:'INVALID'}),/kesme yönü/);
});

test('sol diş soğutmadan sonra -L alır ve ürün adları sol yönü gösterir',()=>{
  const left=resolveCandidate(scheme(),'standard',{...features,direction:'LEFT'});
  assert.equal(suffix(left.baseCode,'EXTERNAL','LEFT'),'180667021040012-L');
  for(const cooling of ['ICA','ICAR','ICR'])assert.equal(suffix('1234567890',cooling,'LEFT'),`1234567890-${cooling}-L`);
  assert.match(left.nameTr,/Sol Diş/);assert.match(left.nameEn,/Left-Hand/);
  assert.notEqual(left.technicalKey,resolveCandidate(scheme(),'standard',features).technicalKey);
});

test('özel üründe müşteri zorunlu, kırpılarak saklanır ve teknik kimliği değiştirmez',()=>{
  const group={schemeId:'scheme-0',kind:'special',selections:{customLength:['100'],material:['HSS-E-PM'],flute:['6'],coating:['0'],form:['2'],blank:['1'],tolerance:['04']},diameters:['M12'],cooling:'ICAR',direction:'LEFT'};
  assert.throws(()=>expandGroups([group],[scheme()]),/müşteri adı/);
  assert.throws(()=>expandGroups([{...group,customerName:'  '}],[scheme()]),/müşteri adı/);
  const a=expandGroups([{...group,customerName:'  Örnek Müşteri  '}],[scheme()])[0];assert.equal(a.customerName,'Örnek Müşteri');
  const b=expandGroups([{...group,customerName:'Diğer Müşteri'}],[scheme()])[0];assert.equal(a.technicalKey,b.technicalKey);
});

test('çoklu kanal/form/tolerans yalnız 7 geçerli kanal-form eşleşmesini genişletir',()=>{
  const g={schemeId:'scheme-0',kind:'standard',selections:{series:['6'],flute:['4','5','6','7','8'],coating:['0','1'],form:['2','3','5'],blank:['1'],tolerance:['04','08']},diameters:['M12','M14'],cooling:'EXTERNAL',direction:'RIGHT'};
  const items=expandGroups([g],[scheme()]);assert.equal(items.length,56);
  assert.equal(new Set(items.map(p=>p.articleCode)).size,28);
  const allowed={'4':['3','5'],'5':['3','5'],'6':['2'],'7':['3'],'8':['3']};
  for(const p of items)assert.ok(allowed[p.features.flute].includes(p.features.form));
  assert.equal(items.filter(p=>p.features.flute==='6').length,8);
  assert.equal(new Set(items.map(p=>p.technicalKey)).size,56);
});

test('uyumsuz form doğrudan ürün çözümlemesinde ve boş toplu seçimde reddedilir',()=>{
  for(const [flute,form] of [['4','2'],['5','2'],['6','3'],['7','5'],['8','5']])assert.throws(()=>resolveCandidate(scheme(),'standard',{...features,flute,form}),/kullanılamaz/);
  const g={schemeId:'scheme-0',kind:'standard',selections:{series:['6'],flute:['4'],coating:['0'],form:['2'],blank:['1'],tolerance:['04']},diameters:['M12'],cooling:'EXTERNAL',direction:'RIGHT'};
  assert.throws(()=>expandGroups([g],[scheme()]),/uyumlu kombinasyon yok/);
  const s=scheme();s.config.formCompatibility['7']=['unknown'];assert.throws(()=>validateConfig(s.config),/form eşleyin/);
});
