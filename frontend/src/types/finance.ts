export interface FinancialMonth {
  month:string;period_start:string;period_end:string;orders:number;revenue:number|null;cost:number|null;grossProfit:number|null;contributionProfit:number|null;
  grossMargin:number|null;contributionMargin:number|null;knownRevenue:number;missingRevenue:number;missingCost:number;closed:boolean;
  changes?:Record<string,number|null>;marginChange?:number|null;
}
export interface FinancialHistory {from:string;to:string;months:FinancialMonth[];unrecognizedOrders:number}
export interface ProductCost {manufacturing:number|null;packaging:number|null;shipping:number|null;additional:number|null;target_margin:number|null;version:number}
export interface ProductEconomics {id:string;name:string;sellingPrice:number|null;cost:ProductCost|null;economics:{totalCost:number|null;profit:number|null;margin:number|null;breakEven:number|null;recommendedPrice:number|null;maxDiscount:number|null;maxDiscountPercent:number|null;missing:string[]}}
export interface ProductFinanceData {id:string;name:string;variants:ProductEconomics[];history:FinancialHistory}
export interface FinancialLine {index:number;productId:string;variantId:string;name:string;quantity:number;unitRevenue:number|null;manufacturing:number|null;packaging:number|null;additional:number|null;costVersion:number|null}
export interface FinancialDocument {lines:FinancialLine[];discount:number|null;shippingRevenue:number|null;shippingCost:number|null;processingFee:number|null;orderAdditional:number|null}
export interface OrderFinanceData {record:{document:FinancialDocument;version:number;recognized_at:string|null;source:'legacy'|'created'};metrics:{revenue:number|null;cogs:number|null;cost:number|null;grossProfit:number|null;contributionProfit:number|null;grossMargin:number|null;contributionMargin:number|null;netProfit:null};contributions:{line_index:number;product_id:string;name:string;quantity:number;unit_revenue:number|null;revenue:number|null;cogs:number|null;cost:number|null;gross_profit:number|null;profit:number|null;discount_share:number|null;shipping_revenue_share:number|null;fulfillment_share:number|null}[]}
