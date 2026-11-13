import {stockGrouping,type SchemeConfig} from '@mci/core';
import {stockCardReferences} from './stock-card-references.js';
export function automaticStockFields(details:any,config:SchemeConfig,kind:string){
 if(details.mikroImport)return {customerGroupCode:details.customerGroupCode??'',stockCard:details.stockCard};
 const automatic=stockGrouping(config,details.features??{},kind,details.shortCode);
 const code=automatic.mainGroupCode??'';
 return {customerGroupCode:automatic.customerGroupCode,stockCard:{unit1Name:details.stockCard?.unit1Name??'ADET',mainGroupCode:code,mainGroupName:stockCardReferences.groups.find(g=>g.code===code)?.name??'',sendToWeb:details.stockCard?.sendToWeb??false}};
}

