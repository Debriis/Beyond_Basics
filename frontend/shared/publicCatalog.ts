import type { CatalogData } from '../src/types/index.ts'

const object = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
function pick(value: unknown, fields: string[]) {
  if (!object(value)) throw new Error('Invalid public catalogue record.')
  return Object.fromEntries(fields.filter(key => Object.hasOwn(value, key)).map(key => [key, value[key]]))
}

// Deliberate public allowlist: cached documents never include financial records,
// customer details, audit events or arbitrary upstream response fields.
export function publicCatalog(value: unknown): CatalogData {
  if (!object(value) || !object(value.profile) || typeof value.profile.name !== 'string' ||
      !object(value.branding) || typeof value.branding.tagline !== 'string' ||
      !['products', 'services', 'projects', 'socials', 'faqs', 'categories'].every(key => Array.isArray(value[key]))) {
    throw new Error('The public catalogue response is invalid.')
  }
  const products = (value.products as unknown[]).map(item => {
    const product = pick(item, ['id','version','slug','name','category','description','images','imageDescriptions','features','specifications','inquiryAvailability','cta'])
    if (!object(item) || typeof item.id !== 'string' || typeof item.name !== 'string' || typeof item.category !== 'string' || !Array.isArray(item.variants) || !item.variants.length || !Array.isArray(item.images)) throw new Error('Invalid public product.')
    const variants = item.variants.map(value => {
      const variant = pick(value, ['id','name','price'])
      if (typeof variant.id !== 'string' || typeof variant.name !== 'string' || (variant.price !== null && (typeof variant.price !== 'number' || !Number.isFinite(variant.price) || variant.price < 0))) throw new Error('Invalid public price.')
      return variant
    })
    const customization = pick(item.customizationOptions, ['destinations'])
    if (!object(item.customizationOptions)) throw new Error('Invalid public customization.')
    return {...product, category:item.category, variants, price:pick(item.price,['currency','min','max']),customizationOptions:{...customization,additionalQrPrice:pick(item.customizationOptions.additionalQrPrice,['min','max'])}}
  })
  return {
    products,
    categories: [...new Set(products.map(product => product.category))],
    profile: pick(value.profile,['name','brand','bio','email','whatsapp','biographyApproved']),
    branding: pick(value.branding,['tagline','description','philosophyHeading','philosophyDescription','servicesHeading']),
    services: (value.services as unknown[]).map(item=>pick(item,['id','version','name','description','icon','offerings','available','cta','price'])),
    projects: (value.projects as unknown[]).map(item=>pick(item,['id','name','category','description','demo','color'])),
    socials: (value.socials as unknown[]).map(item=>pick(item,['name','handle','url','platform','color'])),
    faqs: (value.faqs as unknown[]).map(item=>pick(item,['id','question','answer'])),
  } as unknown as CatalogData
}
