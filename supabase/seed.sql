-- ==============================================================================
-- DATOS SEMILLA ADICIONALES (Candidatos de prueba con RUN chileno válido Módulo 11)
-- ==============================================================================

DO $$
DECLARE
  v_user1_id UUID := 'b0000000-0000-0000-0000-000000000001';
  v_user2_id UUID := 'b0000000-0000-0000-0000-000000000002';
  v_user3_id UUID := 'b0000000-0000-0000-0000-000000000003';
  v_user4_id UUID := 'b0000000-0000-0000-0000-000000000004';
BEGIN
  -- Candidato 1: Ingeniero Civil en Informática
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'candidato1@test.cl') THEN
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
    VALUES ('00000000-0000-0000-0000-000000000000', v_user1_id, 'authenticated', 'authenticated', 'candidato1@test.cl', crypt('nuevo123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"username":"Candidato","rol":"Usuario"}'::jsonb, now(), now(), '', '', '', '');
    
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (v_user1_id, v_user1_id, format('{"sub":"%s","email":"%s"}', v_user1_id, 'candidato1@test.cl')::jsonb, 'email', v_user1_id, now(), now(), now()) ON CONFLICT (provider, provider_id) DO NOTHING;
  END IF;

  INSERT INTO public.perfiles_usuarios (id, username, email, rol)
  VALUES (v_user1_id, 'Candidato', 'candidato1@test.cl', 'Usuario') ON CONFLICT (id) DO NOTHING;

  -- Candidato 2: Abogada / Ciencias Políticas
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'candidato2@test.cl') THEN
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
    VALUES ('00000000-0000-0000-0000-000000000000', v_user2_id, 'authenticated', 'authenticated', 'candidato2@test.cl', crypt('nuevo123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"username":"carolina_matthei","rol":"Usuario"}'::jsonb, now(), now(), '', '', '', '');
    
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (v_user2_id, v_user2_id, format('{"sub":"%s","email":"%s"}', v_user2_id, 'candidato2@test.cl')::jsonb, 'email', v_user2_id, now(), now(), now()) ON CONFLICT (provider, provider_id) DO NOTHING;
  END IF;

  INSERT INTO public.perfiles_usuarios (id, username, email, rol)
  VALUES (v_user2_id, 'carolina_matthei', 'candidato2@test.cl', 'Usuario') ON CONFLICT (id) DO NOTHING;

  -- Candidato 3: Administrador Público / Magíster en Gestión
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'candidato3@test.cl') THEN
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
    VALUES ('00000000-0000-0000-0000-000000000000', v_user3_id, 'authenticated', 'authenticated', 'candidato3@test.cl', crypt('nuevo123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"username":"rodrigo_silva","rol":"Usuario"}'::jsonb, now(), now(), '', '', '', '');
    
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (v_user3_id, v_user3_id, format('{"sub":"%s","email":"%s"}', v_user3_id, 'candidato3@test.cl')::jsonb, 'email', v_user3_id, now(), now(), now()) ON CONFLICT (provider, provider_id) DO NOTHING;
  END IF;

  INSERT INTO public.perfiles_usuarios (id, username, email, rol)
  VALUES (v_user3_id, 'rodrigo_silva', 'candidato3@test.cl', 'Usuario') ON CONFLICT (id) DO NOTHING;

  -- Candidato 4: Bruno Langer (blanger@gmail.com)
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'blanger@gmail.com') THEN
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
    VALUES ('00000000-0000-0000-0000-000000000000', v_user4_id, 'authenticated', 'authenticated', 'blanger@gmail.com', crypt('nuevo123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"username":"blanger","rol":"Usuario"}'::jsonb, now(), now(), '', '', '', '');
    
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (v_user4_id, v_user4_id, format('{"sub":"%s","email":"%s"}', v_user4_id, 'blanger@gmail.com')::jsonb, 'email', v_user4_id, now(), now(), now()) ON CONFLICT (provider, provider_id) DO NOTHING;
  END IF;

  INSERT INTO public.perfiles_usuarios (id, username, email, rol)
  VALUES (v_user4_id, 'blanger', 'blanger@gmail.com', 'Usuario') ON CONFLICT (id) DO NOTHING;

  -- Limpiar ruts anteriores si hubo pruebas
  DELETE FROM public.datos_personales WHERE rut IN ('16452890-3', '15321876-K');

  -- Insertar Datos Personales (Bruno Langer: 13961491-7)
  INSERT INTO public.datos_personales (
    rut, user_id, nombres, apellido_paterno, apellido_materno, fec_nacimiento, nacionalidad, genero, pais, region, comuna, ciudad, direccion, email
  ) VALUES (
    '13961491-7', v_user4_id, 'Bruno', 'Langer', '', '1985-04-12', 'Chilena', 'Masculino', 'Chile', 'Metropolitana de Santiago', 'Las Condes', 'Santiago', 'Av. Apoquindo 4501', 'blanger@gmail.com'
  ) ON CONFLICT (rut) DO UPDATE SET user_id = EXCLUDED.user_id, email = EXCLUDED.email;

  -- Insertar Datos Personales (Candidato 1 Demo: 14567890-0)
  INSERT INTO public.datos_personales (
    rut, user_id, nombres, apellido_paterno, apellido_materno, fec_nacimiento, nacionalidad, genero, pais, region, comuna, ciudad, direccion, email
  ) VALUES (
    '14567890-0', v_user1_id, 'Gonzalo Andrés', 'Pérez', 'Lagos', '1985-04-12', 'Chilena', 'Masculino', 'Chile', 'Metropolitana de Santiago', 'Las Condes', 'Santiago', 'Av. Apoquindo 4501', 'candidato1@test.cl'
  ) ON CONFLICT (rut) DO UPDATE SET user_id = EXCLUDED.user_id;

  INSERT INTO public.postitulos (rut, pos_pais, pos_tipo_institucion, pos_institucion, pos_titulo, pos_area_estudio, pos_tipo_postitulo, pos_horas)
  VALUES 
  ('13961491-7', 'Chile', 'Universidad', 'Pontificia Universidad Católica', 'Magíster en Tecnologías de Información y Gestión', 'Tecnología', 'Magister', 480),
  ('13961491-7', 'Chile', 'Universidad', 'Universidad de Chile', 'Diplomado en Ciberseguridad y Políticas Públicas', 'Tecnología', 'Diploma', 120)
  ON CONFLICT DO NOTHING;

  INSERT INTO public.experiencia_laboral (rut, exp_empresa, exp_cargo, exp_tipo_cargo, exp_area_trabajo, exp_personas_cargo, exp_rel_laboral, exp_inicio, exp_fin, exp_rubro, exp_pais, exp_region)
  VALUES
  ('13961491-7', 'Ministerio de Hacienda', 'Jefe de Proyectos TI', 'Jefatura / Dirección', 'Tecnología', 8, 'Contrata', '03/2021', 'Presente', 'Sector Público', 'Chile', 'Metropolitana de Santiago'),
  ('13961491-7', 'Entel S.A.', 'Arquitecto de Soluciones Cloud', 'Especialista / Profesional', 'Tecnología', 0, 'Código del Trabajo', '01/2017', '02/2021', 'Telecomunicaciones', 'Chile', 'Metropolitana de Santiago')
  ON CONFLICT DO NOTHING;

  -- Insertar Datos Personales (Candidato 2: 16452890-1)
  INSERT INTO public.datos_personales (
    rut, user_id, nombres, apellido_paterno, apellido_materno, fec_nacimiento, nacionalidad, genero, pais, region, comuna, ciudad, direccion, email
  ) VALUES (
    '16452890-1', v_user2_id, 'Carolina Paz', 'Matthei', 'García', '1988-09-23', 'Chilena', 'Femenino', 'Chile', 'Metropolitana de Santiago', 'Providencia', 'Santiago', 'Av. Pedro de Valdivia 1200', 'candidato2@test.cl'
  ) ON CONFLICT (rut) DO UPDATE SET user_id = EXCLUDED.user_id;

  INSERT INTO public.postitulos (rut, pos_pais, pos_tipo_institucion, pos_institucion, pos_titulo, pos_area_estudio, pos_tipo_postitulo, pos_horas)
  VALUES 
  ('16452890-1', 'Chile', 'Universidad', 'Universidad de los Andes', 'Magíster en Derecho Constitucional', 'Derecho', 'Magister', 520),
  ('16452890-1', 'España', 'Universidad', 'Universidad de Salamanca', 'Especialización en Derecho Administrativo', 'Derecho', 'Especialización', 200)
  ON CONFLICT DO NOTHING;

  INSERT INTO public.experiencia_laboral (rut, exp_empresa, exp_cargo, exp_tipo_cargo, exp_area_trabajo, exp_personas_cargo, exp_rel_laboral, exp_inicio, exp_fin, exp_rubro, exp_pais, exp_region)
  VALUES
  ('16452890-1', 'Estudio Jurídico Silva & Cía', 'Abogada Senior Litigios', 'Especialista / Profesional', 'Legal / Jurídico', 3, 'Código del Trabajo', '05/2019', 'Presente', 'Servicios Legales', 'Chile', 'Metropolitana de Santiago'),
  ('16452890-1', 'Municipalidad de Vitacura', 'Asesora Jurídica de Gabinete', 'Asesoría', 'Legal / Jurídico', 0, 'Honorarios', '03/2015', '04/2019', 'Sector Público', 'Chile', 'Metropolitana de Santiago')
  ON CONFLICT DO NOTHING;

  -- Insertar Datos Personales (Candidato 3: 15000005-K)
  INSERT INTO public.datos_personales (
    rut, user_id, nombres, apellido_paterno, apellido_materno, fec_nacimiento, nacionalidad, genero, pais, region, comuna, ciudad, direccion, email
  ) VALUES (
    '15000005-K', v_user3_id, 'Rodrigo Esteban', 'Silva', 'Valenzuela', '1983-11-05', 'Chilena', 'Masculino', 'Chile', 'Valparaíso', 'Viña del Mar', 'Viña del Mar', 'Calle 1 Norte 540', 'candidato3@test.cl'
  ) ON CONFLICT (rut) DO UPDATE SET user_id = EXCLUDED.user_id;

  INSERT INTO public.postitulos (rut, pos_pais, pos_tipo_institucion, pos_institucion, pos_titulo, pos_area_estudio, pos_tipo_postitulo, pos_horas)
  VALUES 
  ('15000005-K', 'Chile', 'Universidad', 'Universidad Adolfo Ibáñez', 'Magíster en Gestión y Políticas Públicas', 'Administración Pública', 'Magister', 600)
  ON CONFLICT DO NOTHING;

  INSERT INTO public.experiencia_laboral (rut, exp_empresa, exp_cargo, exp_tipo_cargo, exp_area_trabajo, exp_personas_cargo, exp_rel_laboral, exp_inicio, exp_fin, exp_rubro, exp_pais, exp_region)
  VALUES
  ('15000005-K', 'Gobierno Regional de Valparaíso', 'Director de Administración y Finanzas', 'Jefatura / Dirección', 'Administración / Finanzas', 25, 'Titular', '08/2018', 'Presente', 'Sector Público', 'Chile', 'Valparaíso'),
  ('15000005-K', 'Subsecretaría de Desarrollo Regional (SUBDERE)', 'Analista de Presupuesto', 'Analista', 'Administración / Finanzas', 0, 'Contrata', '03/2012', '07/2018', 'Sector Público', 'Chile', 'Metropolitana de Santiago')
  ON CONFLICT DO NOTHING;

END $$;
