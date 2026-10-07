import pg from 'pg';

const client = new pg.Client({
  connectionString: 'postgresql://postgres.yqoiftfcptjknmsdipco:republicanos134679_@aws-0-us-west-2.pooler.supabase.com:6543/postgres',
  ssl: { rejectUnauthorized: false }
});

async function run() {
  await client.connect();

  const testU = (await client.query(`SELECT * FROM auth.users WHERE email = 'test_candidato_999@test.cl';`)).rows[0];
  const adminU = (await client.query(`SELECT * FROM auth.users WHERE email = 'admin@local.test';`)).rows[0];

  console.log('Updating auth.users...');
  const updateRes = await client.query(`
    UPDATE auth.users
    SET 
      email_change_token_new = COALESCE(email_change_token_new, ''),
      email_change = COALESCE(email_change, ''),
      phone_change = COALESCE(phone_change, ''),
      phone_change_token = COALESCE(phone_change_token, '')
    RETURNING id, email, email_change_token_new, email_change;
  `);
  console.log('Updated users count:', updateRes.rowCount);

  await client.end();

  // Test with Supabase client
  const { createClient } = await import('@supabase/supabase-js');
  const supabaseUrl = 'https://yqoiftfcptjknmsdipco.supabase.co';
  const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlxb2lmdGZjcHRqa25tc2RpcGNvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyMDQ1ODcsImV4cCI6MjEwNjc4MDU4N30.3vcP-hLIQT41I7LhFY_VNsjWdXAX1RWrKNTmNDdb1JE';

  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  const testAccounts = [
    { email: 'admin@local.test', password: 'nuevo123' },
    { email: 'candidato1@test.cl', password: 'nuevo123' },
    { email: 'reclutador@local.test', password: 'nuevo123' }
  ];

  for (const acc of testAccounts) {
    console.log(`Testing login for ${acc.email}...`);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: acc.email,
      password: acc.password
    });
    if (error) {
      console.error(`FAILED ${acc.email}:`, error.message, error.status);
    } else {
      console.log(`SUCCESS ${acc.email}! User ID:`, data.user?.id);
    }
  }
}

run().catch(console.error);
