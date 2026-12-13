import { createCatalogHandler } from '../server/catalogCache.ts'

// Only this public GET is hosted on Vercel. Private requests stay on Render.
export default { fetch: createCatalogHandler({origin:process.env.VITE_API_URL}) }
