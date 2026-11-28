import {BadRequestException,ConflictException} from '@nestjs/common';
import {equalRow,fingerprint,sqlText,type TransferAction} from './mikro-transfer.model.js';
export const stockAccountingGroups={raw:'001',blank:'002',semi:'002',finished:'003'} as const;
export const stockAccountingFields:Record<string,string>={
 sto_muh_kod:'stmuh_muh_kod',sto_muh_Iade_kod:'stmuh_iade_muh_kod',sto_muh_sat_muh_kod:'stmuh_YurtIciSatMuhK',sto_muh_satIadmuhkod:'stmuh_SatIadeMuhKod',sto_muh_sat_isk_kod:'stmuh_SatIskMuhKod',sto_muh_aIiskmuhkod:'stmuh_Al_IskMKod',sto_muh_satmalmuhkod:'stmuh_SatMalMuhKod',sto_yurtdisi_satmuhk:'stmuh_YurtDisiSatMuh',sto_ilavemasmuhkod:'stmuh_ilavemasmuhkod',sto_yatirimtesmuhkod:'stmuh_yatirimtesmuhkod',sto_depsatmuhkod:'stmuh_depsatmuhkod',sto_depsatmalmuhkod:'stmuh_depsatmalmuhkod',sto_bagortsatmuhkod:'stmuh_bagortsatmuhkod',sto_bagortsatIadmuhkod:'stmuh_bagortsatIadmuhkod',sto_bagortsatIskmuhkod:'stmuh_bagortsatIskmuhkod',sto_satfiyfarkmuhkod:'stmuh_satfiyfarkmuhkod',sto_yurtdisisatmalmuhkod:'stmuh_yurtdisisatmalmuhkod',sto_bagortsatmalmuhkod:'stmuh_bagortsatmalmuhkod',sto_sifirbedsatmalmuhkod:'stmuh_sifirbedsatmalmuhkod',sto_ihrackayitlisatismuhkod:'stmuh_ihrackayitlisatismuhkod',sto_ihrackayitlisatismaliyetimuhkod:'stmuh_ihrackayitlisatismaliyetimuhkod',
 ...Object.fromEntries(['ufrsfark_kod','iade_ufrsfark_kod','yurticisat_ufrsfark_kod','satiade_ufrsfark_kod','satisk_ufrsfark_kod','alisk_ufrsfark_kod','satmal_ufrsfark_kod','yurtdisisat_ufrsfark_kod','ilavemas_ufrsfark_kod','yatirimtes_ufrsfark_kod','depsat_ufrsfark_kod','depsatmal_ufrsfark_kod','bagortsat_ufrsfark_kod','bagortsatiade_ufrsfark_kod','bagortsatisk_ufrsfark_kod','satfiyfark_ufrsfark_kod','yurtdisisatmal_ufrsfark_kod','bagortsatmal_ufrsfark_kod','sifirbedsatmal_ufrsfark_kod','uretimmaliyet_ufrsfark_kod','uretimkapasite_ufrsfark_kod','degerdusuklugu_ufrs_kod'].map(k=>['sto_'+k,'stmuh_'+k]))
};
export async function bindStockAccounting(read:(sql:string)=>Promise<any[]>,actions:TransferAction[]){
 const stocks=actions.filter(a=>a.kind==='stock');if(!stocks.length)return {actions,hash:fingerprint([])};
 const groupCodes=[...new Set(stocks.map(a=>{const code=stockAccountingGroups[a.stockStage!];if(!code)throw new BadRequestException(a.code+': muhasebe grubu için stok türü doğrulanamadı.');return code}))].sort();
 const groups=await read('SELECT * FROM dbo.STOK_MUHASEBE_GRUPLARI WHERE stmuh_kod IN ('+groupCodes.map(sqlText).join(',')+')');
 const resolved=new Map<string,Record<string,string>>();
 for(const code of groupCodes){const found=groups.filter(g=>g.stmuh_kod===code);if(found.length!==1||![false,0,'0'].includes(found[0].stmuh_iptal))throw new BadRequestException(code+': aktif ve tekil Mikro muhasebe grubu bulunamadı.');const g=found[0],fields:Record<string,string>={sto_muhgrup_kodu:code};for(const [stock,group]of Object.entries(stockAccountingFields)){if(typeof g[group]!=='string')throw new BadRequestException(code+': muhasebe grubu alanı doğrulanamadı: '+group);fields[stock]=g[group];}resolved.set(code,fields);}
 const existing=await read('SELECT * FROM dbo.STOKLAR WHERE sto_kod IN ('+stocks.map(a=>sqlText(a.code)).join(',')+')');
 const bound=actions.map(a=>{if(a.kind!=='stock')return a;const group=stockAccountingGroups[a.stockStage!],fields=resolved.get(group)!,old=existing.find(s=>s.sto_kod===a.code);
  const kind=a.stockStage==='finished'?4:a.stockStage==='raw'?11:3;
  if(old&&(Number(old.sto_cins)!==kind||![0,false,'0'].includes(old.sto_iptal)||![0,false,'0'].includes(old.sto_pasif_fl)))throw new ConflictException(a.code+': Mikro stok türü farklı veya kart pasif/iptal; muhasebe eşlemesi uygulanmadı.');
  if(a.reuse){if(!old)throw new BadRequestException(a.code+': mevcut bileşen stok kartı bulunamadı.');if(a.stockStage==='raw'&&!['KG','KİLOGRAM','KILOGRAM'].includes(old.sto_birim1_ad))throw new BadRequestException(a.code+': hammadde kg birimi doğrulanamadı.');return {...a,reuse:false,requireExisting:true,allowUpdate:true,rows:[{sto_kod:a.code,...fields}]};}
  const {sto_isim:ignoredName,...unchanged}=a.rows[0]??{};const nameUpdate=!!old&&a.allowNameUpdate===true&&equalRow(old,unchanged);
  return {...a,allowUpdate:a.allowUpdate||nameUpdate||!!old&&equalRow(old,a.rows[0]),rows:a.rows.map(r=>({...r,...fields}))};
 });
 return {actions:bound,hash:fingerprint(groupCodes.map(code=>resolved.get(code)))};
}
