import { studioToday } from './dashboard.ts'
export const financeMoney=(paise:number|null|undefined)=>paise===null||paise===undefined?'Not recorded':new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2}).format(paise/100)
export const financePercent=(value:number|null|undefined)=>value===null||value===undefined?'Unavailable':`${value.toFixed(2)}%`
export function financeRange(now=new Date()) {const to=studioToday(now),d=new Date(`${to}T00:00:00Z`);d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-5);return {from:d.toISOString().slice(0,10),to}}
export function moneyInput(value:number|null|undefined){return value===null||value===undefined?'':`${Math.trunc(value/100)}.${String(value%100).padStart(2,'0')}`}
export function parseMoney(value:string){if(!value.trim())return null;if(!/^\d+(\.\d{1,2})?$/.test(value))throw new Error('Use a non-negative amount with up to two decimal places.');const [whole,fraction='']=value.split('.');const minor=Number(whole)*100+Number(fraction.padEnd(2,'0'));if(!Number.isSafeInteger(minor))throw new Error('This amount is too large.');return minor}
export const monthName=(value:string)=>new Intl.DateTimeFormat('en-IN',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(`${value}T00:00:00Z`))
