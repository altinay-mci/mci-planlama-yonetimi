const groups:Record<string,string>={'001':'Hammadde','002':'Yarı mamul','003':'Mamul'};
const labels:Record<string,string>={sto_muh_kod:'Stok hesabı',sto_muh_Iade_kod:'Alış iade',sto_muh_sat_muh_kod:'Yurt içi satış',sto_yurtdisi_satmuhk:'Yurt dışı satış',sto_muh_satmalmuhkod:'Satılan mal maliyeti',sto_yurtdisisatmalmuhkod:'Yurt dışı satılan mal maliyeti',sto_muh_satIadmuhkod:'Satış iade',sto_muh_sat_isk_kod:'Satış iskonto',sto_muh_aIiskmuhkod:'Alış iskonto',sto_ilavemasmuhkod:'İlave masraf'};
export default function StockAccountingPreview({row}:{row:any}){
 const code=row?.sto_muhgrup_kodu;if(!code)return null;
 return <div className="stock-accounting-preview"><strong>Muhasebe grubu: {code} · {groups[code]??''}</strong><details><summary>Grubun entegrasyon hesapları</summary><dl>{Object.entries(labels).map(([field,label])=><div key={field}><dt>{label}</dt><dd>{row[field]||'—'}</dd></div>)}</dl><p>Diğer entegrasyon ve UFRS alanları da grup tanımından aktarılır. Grupta boş olan hesaplar boş gönderilir.</p></details></div>;
}
