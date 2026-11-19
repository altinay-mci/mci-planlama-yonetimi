import type {Component} from './index';
export function dinOptions(options:NonNullable<Component['options']>){
 return options.some(o=>(o.id??o.code)==='0')?options:[...options,{id:'0',code:'0',label:'DIN normsuz',en:'Without DIN standard'}];
}
