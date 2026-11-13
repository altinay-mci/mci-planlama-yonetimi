// Only customer sales/returns, never production, inventory counts or opening balances.
export const salesWhere=`sth_iptal=0 AND sth_cins IN (0,1,2,12) AND sth_cari_cinsi=0 AND sth_tarih<=GETDATE() AND ((sth_tip=1 AND sth_normal_iade=0) OR (sth_tip=0 AND sth_normal_iade=1))`;
export const salesAmounts=`SUM(CASE WHEN sth_tip=1 THEN sth_miktar ELSE 0 END) sold,SUM(CASE WHEN sth_tip=0 THEN sth_miktar ELSE 0 END) returned,SUM(CASE WHEN sth_tip=1 THEN sth_miktar ELSE -sth_miktar END) net`;
