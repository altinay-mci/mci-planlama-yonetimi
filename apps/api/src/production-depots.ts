/** Mikro represents the virtual General depot as 0, without a DEPOLAR record. */
export function productionDepots(rows:{dep_no:number;dep_adi:string}[]){
 return rows.some(d=>d.dep_no===0)?rows:[{dep_no:0,dep_adi:'Genel'},...rows];
}
