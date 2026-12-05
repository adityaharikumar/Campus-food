import type {OrderStatus} from '../shared/types';
const currency=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2});
export const money=(paise:number)=>currency.format(paise/100);
export const statusText:Record<OrderStatus,string>={confirmed:'Confirmed',preparing:'Preparing',ready:'Ready for pickup',collected:'Collected',cancelled:'Cancelled',no_show:'Missed pickup'};
const symbols:Record<string,string>={restaurant:'♨',check:'✓',calendar_month:'▦',add:'+',schedule:'◷',shopping_basket:'▤',arrow_forward:'→',refresh:'↻',sync:'↻',verified:'✓',local_cafe:'☕'};
export const icon=(name:string)=><span className="inline-icon" aria-hidden="true">{symbols[name]??''}</span>;
