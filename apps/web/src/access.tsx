import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import type {Role} from '@mci/core';
type Access={lan:boolean;username?:string;roles:Role[];csrf?:string};
const local:Access={lan:false,roles:['planlama','arge']};const Context=createContext<Access>(local);
export const useAccess=()=>useContext(Context);
export function AccessGate({children}:{children:ReactNode}){
 const [access,setAccess]=useState<Access|null>(null);
 useEffect(()=>{let live=true;fetch('/__lan/session').then(async r=>{if(r.status===401){window.location.assign('/__lan/login');return null;}if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))return local;const value=await r.json();if(value.lan&&Array.isArray(value.roles)&&value.roles.length&&value.roles.every((r:string)=>['planlama','arge'].includes(r)))return value as Access;return local;}).then(value=>{if(live&&value)setAccess(value)}).catch(()=>{if(live)setAccess(local)});return()=>{live=false}},[]);
 return access?<Context.Provider value={access}>{children}</Context.Provider>:<div className="loading">Oturum kontrol ediliyor…</div>;
}
