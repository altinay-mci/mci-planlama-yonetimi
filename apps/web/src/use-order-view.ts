import {defaultOrderView,validOrderView,upgradeOrderView} from '../../../packages/core/src/order-view-preferences';
import {useColumnView} from './use-column-view';
const config={namespace:'order-columns',endpoint:'/view-preferences/order-planning',defaults:defaultOrderView,valid:validOrderView,upgrade:upgradeOrderView};
export function useOrderView(api:(p:string,o?:RequestInit)=>Promise<any>){return useColumnView(api,config)}
