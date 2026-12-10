export function MoneyField({label,value,onChange}:{label:string;value:string;onChange:(value:string)=>void}){
  return <label>{label}<span className="finance-money-input"><span aria-hidden="true">₹</span><input inputMode="decimal" pattern="[0-9]+([.][0-9]{1,2})?" placeholder="Unknown" value={value} onChange={e=>onChange(e.target.value)}/></span></label>
}
