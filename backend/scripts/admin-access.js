require('dotenv').config({ quiet: true });
const { getSupabase } = require('../src/config/supabase');
async function run() {
  const args = process.argv.slice(2), index = args.indexOf('--email');
  const email = (args[index + 1] || '').trim().toLowerCase();
  if (index < 0 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Pass --email with the confirmed account to check or grant.');
  const db = getSupabase(); let user;
  for (let page = 1; page <= 100; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error('Account lookup failed. Check the server-only Supabase connection.');
    user = data.users.find(candidate => candidate.email?.toLowerCase() === email);
    if (user || data.users.length < 1000) break;
  }
  if (!user?.email_confirmed_at) throw new Error('Create the account through the website and confirm its email before granting admin access.');
  if (args.includes('--grant')) {
    const { error } = await db.from('admin_users').upsert({ user_id: user.id }, { onConflict: 'user_id' });
    if (error) throw new Error('Admin membership could not be saved. Check the database migration and server key.');
  }
  const { data, error } = await db.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
  if (error) throw new Error('Could not check admin membership.');
  console.log(data ? 'Confirmed account has administrator access.' : 'Confirmed account exists; administrator access has not been granted.');
}
run().catch(error => { console.error(error.message); process.exitCode = 1; });
