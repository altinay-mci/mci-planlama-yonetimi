export const portalEnabled=import.meta.env.BASE_URL==='/planning/';
export function portalPath(path:string){return portalEnabled?'/planning'+path:path;}
let csrf:Promise<string>|undefined;
export async function portalFetch(path:string,options:RequestInit={}){
 const headers=new Headers(options.headers);
 if(portalEnabled&&!['GET','HEAD'].includes((options.method??'GET').toUpperCase())){
  csrf??=fetch('/api/auth/csrf').then(async r=>{if(!r.ok)throw Error('Oturum doğrulanamadı.');return (await r.json()).token as string}).catch(error=>{csrf=undefined;throw error});
  headers.set('X-CSRF-TOKEN',await csrf);
 }
 const response=await fetch(portalPath(path),{...options,headers,credentials:'same-origin'});
 if(portalEnabled&&response.status===401)window.parent.postMessage({type:'mci-session-expired'},window.location.origin);
 if(portalEnabled&&response.status===403){const data=await response.clone().json().catch(()=>({}));if(data.code==='password_change_required')window.parent.postMessage({type:'mci-session-expired'},window.location.origin);}
 return response;
}
