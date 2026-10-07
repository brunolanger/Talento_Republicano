import pg from 'pg';

const client = new pg.Client({
  connectionString: 'postgresql://postgres.yqoiftfcptjknmsdipco:republicanos134679_@aws-0-us-west-2.pooler.supabase.com:6543/postgres',
  ssl: { rejectUnauthorized: false }
});

async function run() {
  await client.connect();

  const testU = (await client.query(`SELECT * FROM auth.users WHERE email = 'test_candidato_999@test.cl';`)).rows[0];
  const adminU = (await client.query(`SELECT * FROM auth.users WHERE email = 'admin@local.test';`)).rows[0];

  console.log('Fields where admin has null:');
  if (adminU) {
    for (const key of Object.keys(adminU)) {
      if (adminU[key] === null) {
        console.log(`adminU[${key}] is NULL, testU[${key}] = ${JSON.stringify(testU ? testU[key] : undefined)}`);
      }
    }
  }

  await client.end();
}

run().catch(console.error);
