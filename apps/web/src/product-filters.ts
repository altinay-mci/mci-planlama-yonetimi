export type SummaryFilter='all'|'standard'|'special'|'incomplete';
export function summaryFilter(value:SummaryFilter){return {kind:value==='standard'||value==='special'?value:'all',incomplete:value==='incomplete',q:'',active:'all',page:1};}
