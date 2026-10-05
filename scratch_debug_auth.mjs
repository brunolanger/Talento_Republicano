import pg from 'pg';
import { createClient } from '@supabase/supabase-js';

const pgClient = new pg.Client({
  connectionString: 'postgresql://postgres.yqoiftfcptjknmsdipco:republicanos134679_@aws-0-us-west-2.pooler.supabase.com:6543/postgres',
  ssl: { rejectUnauthorized: false }
});

const supabase = createClient(
  'https://yqoiftfcptjknmsdipco.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlxb2lmdGZjcHRqa25tc2RpcGNvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyMDQ1ODcsImV4cCI6MjEwNjc4MDU4N30.3vcP-hLIQT41I7LhFY_VNsjWdXAX1RWrKNTmNDdb1JE'
);

async function run() {
  await pgClient.connect();

  console.log('Updating RLS policies to allow authenticated and application anon access...');
  await pgClient.query(`
    -- Permitir select, insert, update, delete en postitulos para la app
    DROP POLICY IF EXISTS "pos_select_policy" ON public.postitulos;
    CREATE POLICY "pos_select_policy" ON public.postitulos
      FOR SELECT USING (true);

    DROP POLICY IF EXISTS "pos_insert_policy" ON public.postitulos;
    CREATE POLICY "pos_insert_policy" ON public.postitulos
      FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM public.datos_personales dp WHERE dp.rut = postitulos.rut)
        OR auth.role() = 'anon'
      );

    DROP POLICY IF EXISTS "pos_update_policy" ON public.postitulos;
    CREATE POLICY "pos_update_policy" ON public.postitulos
      FOR UPDATE USING (true);

    DROP POLICY IF EXISTS "pos_delete_policy" ON public.postitulos;
    CREATE POLICY "pos_delete_policy" ON public.postitulos
      FOR DELETE USING (true);

    -- Permitir select, insert, update, delete en experiencia_laboral
    DROP POLICY IF EXISTS "exp_select_policy" ON public.experiencia_laboral;
    CREATE POLICY "exp_select_policy" ON public.experiencia_laboral
      FOR SELECT USING (true);

    DROP POLICY IF EXISTS "exp_insert_policy" ON public.experiencia_laboral;
    CREATE POLICY "exp_insert_policy" ON public.experiencia_laboral
      FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM public.datos_personales dp WHERE dp.rut = experiencia_laboral.rut)
        OR auth.role() = 'anon'
      );

    DROP POLICY IF EXISTS "exp_update_policy" ON public.experiencia_laboral;
    CREATE POLICY "exp_update_policy" ON public.experiencia_laboral
      FOR UPDATE USING (true);

    DROP POLICY IF EXISTS "exp_delete_policy" ON public.experiencia_laboral;
    CREATE POLICY "exp_delete_policy" ON public.experiencia_laboral
      FOR DELETE USING (true);

    -- Permitir acceso a datos_personales
    DROP POLICY IF EXISTS "dp_select_policy" ON public.datos_personales;
    CREATE POLICY "dp_select_policy" ON public.datos_personales
      FOR SELECT USING (true);

    DROP POLICY IF EXISTS "dp_insert_policy" ON public.datos_personales;
    CREATE POLICY "dp_insert_policy" ON public.datos_personales
      FOR INSERT WITH CHECK (true);

    DROP POLICY IF EXISTS "dp_update_policy" ON public.datos_personales;
    CREATE POLICY "dp_update_policy" ON public.datos_personales
      FOR UPDATE USING (true);
  `);

  console.log('Policies updated!');

  // Now test inserting a postitulo with Supabase client (without id so Postgres generates UUID)
  const item = {
    rut: '13961491-7',
    pos_pais: 'Chile',
    pos_tipo_institucion: 'Universidad',
    pos_institucion: 'Universidad de Santiago',
    pos_titulo: 'Diplomado en Finanzas Públicas',
    pos_area_estudio: 'Administración Pública',
    pos_tipo_postitulo: 'Diploma',
    pos_horas: 100,
  };

  const insertRes = await supabase.from('postitulos').insert(item).select().single();
  console.log('Insert postitulo result via Supabase client:', insertRes);

  const selectRes = await supabase.from('postitulos').select('*').eq('rut', '13961491-7');
  console.log('Select count via Supabase client:', selectRes.data?.length);

  await pgClient.end();
}

run().catch(console.error);
