import {Controller} from '@nestjs/common';
import {defaultSalesView,validSalesView,type SalesViewPreferences} from '@mci/core';
import {ViewPreferencesController} from './view-preferences.controller.js';
@Controller('api/view-preferences/sales-operations')
export class SalesViewPreferencesController extends ViewPreferencesController<SalesViewPreferences>{
 protected upgrade(v:unknown){return v}
 protected defaults(){return defaultSalesView()}
 protected validate(v:unknown):v is SalesViewPreferences{return validSalesView(v)}
 protected file(key:string){return super.file('sales-operations:'+key)}
}
