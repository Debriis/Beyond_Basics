export interface Variant { id: string; name: string; price: number | null }
export interface Product { id: string; slug: string; name: string; category: string; description: string; images: string[]; imageDescriptions?: string[]; features: string[]; specifications: Record<string, string>; variants: Variant[]; price: { currency: string; min: number | null; max: number | null }; customizationOptions: { additionalQrPrice: { min: number; max: number }; destinations: string[] }; inquiryAvailability: boolean; cta: string }
export interface Profile { name: string; brand: string; bio: string; email: string; whatsapp: string | null; biographyApproved: boolean }
export interface Project { id: string; name: string; category: string; description: string; demo: boolean; color: string }
export interface Social { name: string; handle: string; url: string; platform: string; color: string }
export interface FAQItem { id: string; question: string; answer: string }
export interface CatalogData { products: Product[]; profile: Profile; projects: Project[]; socials: Social[]; faqs: FAQItem[]; categories: string[] }
