const { fail } = require('../middleware/auth');
const idPattern = /^[a-z0-9-]{1,80}$/;
const validId = value => typeof value==='string' && idPattern.test(value);
const bad = () => { throw fail(400, 'Check the required fields, prices and links.'); };
const text = (value, max, optional = false) => { if (typeof value !== 'string' || value.length > max || (!optional && !value.trim())) bad(); return value.trim(); };
const list = (value, max = 30) => { if (!Array.isArray(value) || !value.length || value.length > max) bad(); return value.map(item => text(item, 500)); };
const link = value => {
  const url = text(value, 1000);
  if (/^\/(?!\/)[\w/.-]+$/.test(url) && !url.includes('..')) return url;
  try { const parsed=new URL(url); if(parsed.protocol==='https:'&&!parsed.username&&!parsed.password)return url; } catch { /* Invalid URLs fail below. */ }
  bad();
};
function product(value, id) {
  if (!value || typeof value !== 'object' || !validId(id)) bad();
  if (!validId(value.slug) || typeof value.inquiryAvailability !== 'boolean' || !Array.isArray(value.variants) || !value.variants.length || value.variants.length > 20) bad();
  const variants = value.variants.map(v => { if (!v || !validId(v.id) || (v.price !== null && (!Number.isSafeInteger(v.price) || v.price < 1 || v.price > 10000000))) bad(); return {id:v.id, name:text(v.name,100), price:v.price}; });
  if (new Set(variants.map(v => v.id)).size !== variants.length) bad();
  const prices = variants.map(v => v.price).filter(p => p !== null);
  const unknown = variants.some(v => v.price === null);
  const specs = value.specifications || {};
  if (typeof specs !== 'object' || Array.isArray(specs) || Object.keys(specs).length > 20) bad();
  return { id, slug:value.slug, name:text(value.name,100), category:text(value.category,100), description:text(value.description,2000),
    images:list(value.images,10).map(link), imageDescriptions:Array.isArray(value.imageDescriptions)?value.imageDescriptions.slice(0,10).map(v=>text(v,300,true)):[],
    features:list(value.features), specifications:Object.fromEntries(Object.entries(specs).map(([k,v])=>[text(k,60),text(v,300)])), variants,
    price:{currency:'INR',min:unknown?null:Math.min(...prices),max:unknown?null:Math.max(...prices)},
    customizationOptions:{additionalQrPrice:{min:50,max:100},destinations:list(value.customizationOptions?.destinations,15)},
    inquiryAvailability:value.inquiryAvailability, cta:text(value.cta,80) };
}
function service(value, id) {
  if (!validId(id) || typeof value?.available !== 'boolean') bad();
  return {id,name:text(value.name,120),description:text(value.description,1500),icon:['Palette','MessagesSquare','Camera','PenTool','Monitor','Layers'].includes(value.icon)?value.icon:'Layers',offerings:list(value.offerings),available:value.available,cta:text(value.cta,80),price:null};
}
const brandingKeys = ['tagline','description','philosophyHeading','philosophyDescription','servicesHeading'];
function documentContent(value, id) {
  if (id === 'branding') return Object.fromEntries(brandingKeys.map(k=>[k,text(value?.[k],k.includes('Description')||k==='description'?2000:180)]));
  if (id === 'profile') {
    const email = text(value?.email,150); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) bad();
    return {name:text(value.name,100),brand:'Beyond Basic',bio:text(value.bio,2000),email,whatsapp:'917018859073',biographyApproved:Boolean(value.biographyApproved)};
  }
  if (!Array.isArray(value) || value.length > 50) bad();
  if(value.some(item=>!item||typeof item!=='object'))bad();
  if(['faqs','projects'].includes(id)&&(value.some(item=>!validId(item.id))||new Set(value.map(item=>item.id)).size!==value.length))bad();
  if (id === 'faqs') return value.map(item=>({id:text(item.id,80),question:text(item.question,250),answer:text(item.answer,2500)}));
  if (id === 'socials') return value.map(item=>({name:text(item.name,100),handle:text(item.handle,150),url:link(item.url),platform:text(item.platform,40),color:'#171717'}));
  if (id === 'projects') return value.map(item=>({id:text(item.id,80),name:text(item.name,120),category:text(item.category,100),description:text(item.description,2000),demo:Boolean(item.demo),color:'#171717'}));
  bad();
}
function cleanEnquiry(value) {
  const name=text(value?.name,100),email=text(value?.email,150),message=text(value?.message,3000),serviceId=text(value?.serviceId,80);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !idPattern.test(serviceId)) bad();
  return {name,email,message,service_id:serviceId,phone:text(value.phone||'',20,true),business:text(value.business||'',120,true)};
}
module.exports={product,service,documentContent,cleanEnquiry,idPattern};
