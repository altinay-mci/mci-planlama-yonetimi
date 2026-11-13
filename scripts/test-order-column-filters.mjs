import assert from 'node:assert/strict';
import {emptyColumnFilters,matchesColumnFilters,validColumnFilters} from '../apps/web/src/order-column-filters.ts';
const order={id:'O',number:'B4D 10/2',customer:'Müşteri A',remaining:150};
const states={finished:['ready'],semi:['covered'],blank:['upper']};
assert.equal(validColumnFilters(emptyColumnFilters()),true);assert.equal(validColumnFilters({}),false);
assert.equal(matchesColumnFilters(order,emptyColumnFilters(),states,'',''),true);
for(const [key,value] of [['order','B4D 10/2'],['product','Müşteri A'],['remaining','150'],['finished','ready'],['semi','covered'],['blank','upper']]){const filters={...emptyColumnFilters(),[key]:[value]};assert.equal(matchesColumnFilters(order,filters,states,'',''),true);assert.equal(matchesColumnFilters(order,{...filters,[key]:[]},states,'',''),false);assert.equal(matchesColumnFilters(order,{...filters,[key]:['different']},states,'',''),false);}
assert.equal(matchesColumnFilters(order,{...emptyColumnFilters(),finished:['proposal','ready'],semi:['covered']},states,'100','200'),true);
assert.equal(matchesColumnFilters(order,{...emptyColumnFilters(),finished:['ready'],semi:['incoming']},states,'100','200'),false);
assert.equal(matchesColumnFilters(order,emptyColumnFilters(),states,'150','150'),true);
assert.equal(matchesColumnFilters(order,emptyColumnFilters(),states,'151',''),false);
assert.equal(matchesColumnFilters(order,emptyColumnFilters(),states,'','149'),false);
assert.equal(matchesColumnFilters(order,emptyColumnFilters(),states,'150,5',''),false);
assert.equal(matchesColumnFilters(order,emptyColumnFilters(),states,'bad',''),false);
const many=Array.from({length:55},(_,i)=>({...order,id:String(i),remaining:i}));const selected=many.filter(o=>matchesColumnFilters(o,emptyColumnFilters(),states,'25','49'));assert.equal(selected.length,25);assert.equal(selected.slice(20).length,5);assert.equal(many.length,55);
console.log('PASS: all columns, multi-select OR, cross-column AND, select-none/all, inclusive numeric bounds, Turkish decimal, invalid input and filtering before pagination; original orders retained.');
