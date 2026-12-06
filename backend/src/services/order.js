const products = require('../data/products.json');
const { fail } = require('../middleware/auth');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const transitions = { new: ['accepted', 'declined', 'cancelled'], accepted: ['in_production', 'cancelled'], in_production: ['ready', 'cancelled'], ready: ['completed', 'cancelled'], completed: [], declined: [], cancelled: [] };
function cleanCustomer(value) {
  if (!value || typeof value !== 'object') throw fail(400, 'Enter your contact and delivery details.');
  const limits = { name: 80, phone: 18, email: 150, business: 100, address: 250, city: 80, state: 80, pincode: 6, notes: 1500 };
  const customer = {};
  for (const [key, max] of Object.entries(limits)) {
    if (typeof value[key] !== 'string' || value[key].length > max) throw fail(400, `Please check your ${key}.`);
    customer[key] = value[key].trim();
  }
  if (['name', 'address', 'city', 'state'].some(key => !customer[key]) || !/^[1-9][0-9]{5}$/.test(customer.pincode) || !/^[+0-9 ()-]+$/.test(customer.phone) || !/^\d{10,15}$/.test(customer.phone.replace(/\D/g, '')) || (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email))) throw fail(400, 'Please check your name, phone number and delivery address.');
  return customer;
}
function priceOrder(items, catalog = products) {
  if (!Array.isArray(items) || !items.length || items.length > 50) throw fail(400, 'Choose between 1 and 50 product selections.');
  let base = 0, qrMin = 0, qrMax = 0, quoteRequired = false;
  const lines = items.map(item => {
    if (!item || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 999 || !Number.isInteger(item.additionalQr) || item.additionalQr < 0 || item.additionalQr > 20 || typeof item.destination !== 'string' || item.destination.length > 80) throw fail(400, 'Check the product quantities and QR options.');
    const product = catalog.find(p => p.id === item.productId);
    const variant = product?.variants.find(v => v.id === item.variantId);
    if (!product || !variant || !product.inquiryAvailability || ![...product.customizationOptions.destinations, 'To be discussed'].includes(item.destination)) throw fail(400, 'A product or configuration is no longer available. Please review your cart.');
    base += (variant.price ?? 0) * item.quantity;
    qrMin += product.customizationOptions.additionalQrPrice.min * item.additionalQr * item.quantity;
    qrMax += product.customizationOptions.additionalQrPrice.max * item.additionalQr * item.quantity;
    quoteRequired ||= variant.price === null;
    return { productId: product.id, variantId: variant.id, name: product.name, variant: variant.name, image: product.images[0], unitPrice: variant.price, quantity: item.quantity, additionalQr: item.additionalQr, destination: item.destination };
  });
  const shipping = 120;
  return { items: lines, estimate: { base, qrMin, qrMax, shipping, totalMin: quoteRequired ? null : base + qrMin + shipping, totalMax: quoteRequired ? null : base + qrMax + shipping, quoteRequired, currency: 'INR' } };
}
module.exports = { priceOrder, cleanCustomer, UUID, transitions };
