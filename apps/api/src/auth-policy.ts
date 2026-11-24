export type Department='planlama'|'satis'|'arge'|'yonetim';
export const departmentNames:Record<Department,string>={planlama:'Planlama',satis:'Satış Operasyon',arge:'Ar-Ge',yonetim:'Yönetici'};
export const departmentRoles=(department:Department):('planlama'|'arge')[]=>department==='yonetim'?['planlama','arge']:department==='arge'?['arge']:['planlama'];
export function allowedDepartment(department:Department,method:string,path:string,body:any):boolean{
 if(department==='yonetim')return true;
 if(path.startsWith('/api/auth/users'))return false;
 if(department==='planlama')return true;
 const read=method==='GET'||method==='HEAD';
 if(read&&['/api/health','/api/metadata'].includes(path))return true;
 if(department==='satis')return read&&(['/api/planning/order-tracking','/api/planning','/api/planning/sales-progress','/api/planning/progress','/api/planning/sales','/api/planning/jobs/form','/api/planning/jobs/pdf','/api/view-preferences/sales-operations'].includes(path))||method==='POST'&&['/api/planning/refresh','/api/view-preferences/sales-operations'].includes(path);
 if(department==='arge'){
  if(read&&(/^\/api\/products(?:\/[a-f0-9-]{36})?$/i.test(path)||path==='/api/products/export'||path==='/api/stock-card/references'||path==='/api/reports/pdm'))return true;
  if(method==='PATCH'&&/^\/api\/products\/[a-f0-9-]{36}$/i.test(path))return !!body&&typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).every(k=>['revision','technical','manufacturerCode'].includes(k))&&Object.keys(body).some(k=>k==='technical'||k==='manufacturerCode')&&(!body.technical||Object.keys(body.technical).every(k=>['L1','L2','L3','P','DK','D2','SW'].includes(k)));
 }
 return false;
}
