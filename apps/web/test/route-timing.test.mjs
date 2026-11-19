import {test} from 'node:test';import assert from 'node:assert/strict';
import {durationText,missingBlankGrinding,routeTiming} from '../src/route-timing.ts';
const step=(operationCode,setupSeconds,runSeconds)=>({operationCode,description:'',workCenterType:'center',workCenterCode:'test',setupSeconds,runSeconds});
test('M08 50 adet mamul: hazırlık bir kez; 1500 + 50×50 = 4000 saniye',()=>{
 const rows=[step('M',300,40),step('Pc',1200,10)],copy=structuredClone(rows);
 const value=routeTiming('finished',rows,50);assert.equal(value.setupSeconds,1500);assert.equal(value.runSecondsPerPiece,50);assert.equal(value.processingSeconds,2500);assert.equal(value.totalSeconds,4000);assert.equal(value.complete,true);assert.deepEqual(rows,copy);
 assert.equal(routeTiming('finished',rows,1).totalSeconds,1550);
});
test('M08 yarı mamul: 600 adet gerçek kayıtla aynı 332100 sn toplam',()=>{
 const value=routeTiming('semi',[step('FG',5400,120),step('TG',7200,90),step('KO',3600,75),step('WS',1200,55),step('Db',1800,90),step('P',900,90)],600);
 assert.equal(value.setupSeconds,20100);assert.equal(value.runSecondsPerPiece,520);assert.equal(value.totalSeconds,332100);assert.equal(value.complete,true);
});
test('M08 Blank CG sıfırsa 36200 sn ara toplam tam süre sayılmaz',()=>{
 const rows=[step('K',7200,100),step('HT',3600,27),step('CG',0,0)];const value=routeTiming('blank',rows,200);
 assert.equal(value.totalSeconds,36200);assert.equal(value.complete,false);assert.equal(value.missingGrinding,true);
 const completed=routeTiming('blank',[...rows.slice(0,2),step('CG',0,15)],200);assert.equal(completed.totalSeconds,39200);assert.equal(completed.complete,true);
});
test('CG eksik/boş veya büyük küçük harf farklıyken eksik işaretlenir',()=>{
 assert.equal(missingBlankGrinding('blank',[]),false);assert.equal(missingBlankGrinding('blank',[step(' cg ',0,0)]),true);
 assert.equal(missingBlankGrinding('blank',[step('CG',0,NaN)]),true);assert.equal(missingBlankGrinding('blank',[step('CG',0,1)]),false);
 assert.equal(missingBlankGrinding('semi',[step('CG',0,0)]),false);
});
test('hazırlık sıfır olabilir; boş süre/miktar veya taşma geçerli hesap değildir',()=>{
 assert.equal(routeTiming('semi',[step('FG',0,10)],1).complete,true);
 for(const qty of [0,-1,0.5,NaN,1000001])assert.equal(routeTiming('semi',[step('FG',10,20)],qty).totalSeconds,null);
 assert.equal(routeTiming('semi',[step('FG',NaN,20)],1).valid,false);
 assert.equal(routeTiming('semi',[],1).complete,false);
 assert.equal(routeTiming('semi',[step('',0,0)],1).complete,false);
 const extreme=Array.from({length:100},()=>step('FG',2147483647,2147483647));assert.equal(routeTiming('semi',extreme,1000000).totalSeconds,null);
});
test('süre formatı saniye kaybetmez',()=>{assert.equal(durationText(4000),'1 sa 6 dk 40 sn');assert.equal(durationText(0),'0 sn');assert.equal(durationText(2300),'38 dk 20 sn');});
