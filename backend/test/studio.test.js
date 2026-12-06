const {test}=require('node:test');
const assert=require('node:assert/strict');
const {priceOrder}=require('../src/services/order');
const validate=require('../src/services/studio-validation');
const catalog=require('../src/data/products.json');
const card={productId:'premium-nfc-card',variantId:'one-qr',quantity:1,additionalQr:0,destination:'Website',unitPrice:1,shipping:0};
test('shipping and packaging are charged once across quantities and mixed products, using current catalog prices',()=>{
  const items=[{...card,quantity:10},{...card,productId:'matte-nfc-card',variantId:'two-qr',quantity:2}];
  const priced=priceOrder(items);
  assert.equal(priced.estimate.base,4400);assert.equal(priced.estimate.shipping,120);assert.equal(priced.estimate.totalMin,4520);
  const changed=structuredClone(catalog);changed[0].variants[0].price=375;
  assert.equal(priceOrder([card],changed).estimate.totalMin,495);
  changed[0].inquiryAvailability=false;
  assert.throws(()=>priceOrder([card],changed),/no longer available/);
  const quote=priceOrder([{...card,productId:'slanted-acrylic-stand',variantId:'standard'}]);
  assert.equal(quote.estimate.totalMin,null);assert.equal(quote.estimate.shipping,120);
});
test('catalog validation derives prices and rejects invalid configurations, private links and duplicate identifiers',()=>{
  const candidate={...structuredClone(catalog[0]),price:{min:1,max:1},role:'admin'};
  const clean=validate.product(candidate,candidate.id);
  assert.deepEqual(clean.price,{currency:'INR',min:350,max:400});assert.equal(clean.role,undefined);
  for(const patch of [{images:['javascript:alert(1)']},{images:['https://']},{images:['/../secret']},{variants:[null]},{variants:[{id:'a',name:'A',price:0}]},{variants:[candidate.variants[0],candidate.variants[0]]}])assert.throws(()=>validate.product({...candidate,...patch},candidate.id));
  assert.throws(()=>validate.documentContent([{id:'x',question:'Q',answer:'A'},{id:'x',question:'Q2',answer:'A2'}],'faqs'));
});
test('project enquiries validate and limit personal data before persistence',()=>{
  const input={name:' Name ',email:'contact@example.test',serviceId:'web-digital',message:'Build a website',phone:'',business:''};
  assert.equal(validate.cleanEnquiry(input).name,'Name');
  for(const patch of [{email:'broken'},{serviceId:'invalid/id'},{message:''},{message:'a'.repeat(3001)}])assert.throws(()=>validate.cleanEnquiry({...input,...patch}));
});
