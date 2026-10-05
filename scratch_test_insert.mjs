import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://yqoiftfcptjknmsdipco.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlxb2lmdGZjcHRqa25tc2RpcGNvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyMDQ1ODcsImV4cCI6MjEwNjc4MDU4N30.3vcP-hLIQT41I7LhFY_VNsjWdXAX1RWrKNTmNDdb1JE'
);

async function test() {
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

  const res = await supabase.from('postitulos').insert(item).select().single();
  console.log('Result without id (insert):', res);
}

test().catch(console.error);
