import {useEffect,useLayoutEffect,useRef,useState,type Dispatch,type SetStateAction} from 'react';
import {useAccess} from './access';
import {readViewState} from './view-state-storage';
export function useViewState<T>(name:string,initial:T,valid?:(value:unknown)=>boolean):[T,Dispatch<SetStateAction<T>>]{
 const access=useAccess();const key='mci:view:v1:'+ (access.username??'local')+':'+name;
 const [value,setValue]=useState<T>(()=>{try{return readViewState(sessionStorage,key,initial,valid)}catch{return initial}});
 useEffect(()=>{try{sessionStorage.setItem(key,JSON.stringify(value))}catch{}},[key,value]);
 return [value,setValue];
}
export function useViewScroll(name:string,ready:boolean){
 const access=useAccess();const ref=useRef<HTMLElement>(null);const key='mci:scroll:v1:'+(access.username??'local')+':'+name;
 useLayoutEffect(()=>{if(!ready||!ref.current)return;const root=ref.current;let active=false;let frame=0;let scrollTimer:ReturnType<typeof setTimeout>|undefined;
 const boxes=()=>Array.from(root.querySelectorAll<HTMLElement>('.planning-table,.matrix-scroll,.workbench-table-scroll'));
 const save=()=>{if(!active)return;try{sessionStorage.setItem(key,JSON.stringify({x:window.scrollX,y:window.scrollY,boxes:boxes().map(el=>({x:el.scrollLeft,y:el.scrollTop}))}))}catch{}};
 frame=requestAnimationFrame(()=>{let saved:any;try{saved=JSON.parse(sessionStorage.getItem(key)??'null')}catch{}if(saved&&Number.isFinite(saved.y)){window.scrollTo(Number(saved.x)||0,saved.y);boxes().forEach((el,i)=>{const b=saved.boxes?.[i];if(b){el.scrollTop=Number(b.y)||0;el.scrollLeft=Number(b.x)||0}})}active=true});
 const scheduleSave=()=>{if(scrollTimer)return;scrollTimer=setTimeout(()=>{scrollTimer=undefined;save()},150)};
 window.addEventListener('scroll',scheduleSave,{passive:true});root.addEventListener('scroll',scheduleSave,true);window.addEventListener('pagehide',save);
 return()=>{if(scrollTimer)clearTimeout(scrollTimer);save();cancelAnimationFrame(frame);window.removeEventListener('scroll',scheduleSave);root.removeEventListener('scroll',scheduleSave,true);window.removeEventListener('pagehide',save)};
 },[key,ready]);return ref;
}
