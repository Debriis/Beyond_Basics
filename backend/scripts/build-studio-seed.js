// Generate an idempotent seed from the real, reviewed catalog. Never overwrites admin edits.
const { writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { seed } = require('../src/services/catalog-store');
const rows=[];
for(const kind of ['products','services'])seed[kind].forEach((content,position)=>rows.push({kind,id:content.id,content,position}));
for(const kind of ['branding','profile','projects','socials','faqs'])rows.push({kind,id:kind,content:seed[kind],position:0});
const quote=value=>"'"+JSON.stringify(value).replaceAll("'","''")+"'::jsonb";
const sql='begin;\n'+rows.map(row=>`insert into public.studio_catalog(kind,id,content,position) values('${row.kind}','${row.id}',${quote(row.content)},${row.position}) on conflict(kind,id) do nothing;`).join('\n')+'\ncommit;\n';
writeFileSync(resolve(__dirname,'../../supabase/migrations/202612070002_studio_seed.sql'),sql);
console.log('Studio catalog seed generated.');
