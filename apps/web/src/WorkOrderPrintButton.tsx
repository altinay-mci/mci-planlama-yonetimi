import {useState} from 'react';
import {Printer} from 'lucide-react';
import WorkOrderForm from './WorkOrderForm';

export default function WorkOrderPrintButton({job,api}:{job:string;api:(path:string)=>Promise<any>}){
 const [open,setOpen]=useState(false);
 return <><button className="button secondary" aria-label={job+' iş emrini yazdır'} onClick={()=>setOpen(true)}><Printer size={16}/>İş emrini yazdır</button>{open&&<WorkOrderForm key={job} job={job} api={api} onClose={()=>setOpen(false)}/>}</>;
}
