import pg from 'pg';

const client = new pg.Client({
  connectionString: 'postgresql://postgres.yqoiftfcptjknmsdipco:republicanos134679_@aws-0-us-west-2.pooler.supabase.com:6543/postgres',
  ssl: { rejectUnauthorized: false }
});

async function run() {
  await client.connect();

  const inst = await client.query(`SELECT * FROM auth.instances;`);
  console.log('auth.instances:', inst.rows);

  const usersInst = await client.query(`SELECT id, email, instance_id FROM auth.users;`);
  console.log('users instance_id:', usersInst.rows);

  await client.end();
}

run().catch(console.error);
