export function blankStockPlan(stock:number,incoming:number,demand:number,minimum:number){
 const needed=Math.max(0,demand)+Math.max(0,minimum);
 const net=Math.max(0,needed-Math.max(0,stock)-Math.max(0,incoming));
 return {needed,net,suggested:Math.ceil(net),after:stock+incoming-demand};
}
