import pg from 'pg';

const client = new pg.Client({
  connectionString: 'postgresql://postgres.yqoiftfcptjknmsdipco:republicanos134679_@aws-0-us-west-2.pooler.supabase.com:6543/postgres',
  ssl: { rejectUnauthorized: false }
});

async function run() {
  await client.connect();

  const fn = await client.query(`
    SELECT proname, prosrc 
    FROM pg_proc 
    WHERE proname = 'handle_new_user';
  `);
  console.log('handle_new_user definition:', fn.rows);

  const mig = await client.query(`
    SELECT version FROM auth.schema_migrations ORDER BY version DESC LIMIT 5;
  `);
  console.log('auth migrations:', mig.rows);

  // Check columns of auth.users
  const cols = await client.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_schema = 'auth' AND table_name = 'users';
  `);
  console.log('auth.users columns:', cols.rows.map(c => c.column_name));

  await client.end();
}

run().catch(console.error);
