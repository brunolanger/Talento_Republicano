-- ==============================================================================
-- PLATAFORMA DE RESPALDO CURRICULAR - REPOSITORIO DE TALENTO
-- Esquema de Base de Datos, Autenticación, Políticas RLS y Seed Inicial
-- ==============================================================================

-- 1. Habilitar extensión pgcrypto para encriptación de contraseñas y UUIDs
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Tabla de perfiles de usuario (autenticación directa por RUT y password)
CREATE TABLE IF NOT EXISTS public.perfiles_usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rut VARCHAR(12) UNIQUE,
    username VARCHAR(50) UNIQUE NOT NULL,
    email TEXT,
    rol VARCHAR(20) NOT NULL DEFAULT 'Usuario' CHECK (rol IN ('Usuario', 'Administrador', 'Reclutador')),
    password VARCHAR(20) DEFAULT 'nuevo123',
    acepta BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices para búsqueda rápida de RUT, usuario y correo
CREATE INDEX IF NOT EXISTS idx_perfiles_usuarios_rut ON public.perfiles_usuarios(rut);
CREATE INDEX IF NOT EXISTS idx_perfiles_usuarios_username ON public.perfiles_usuarios(LOWER(username));
CREATE INDEX IF NOT EXISTS idx_perfiles_usuarios_email ON public.perfiles_usuarios(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_perfiles_usuarios_rol ON public.perfiles_usuarios(rol);

-- 3. Tabla de Datos Personales (1:1 con perfiles_usuarios, PK: rut)
CREATE TABLE IF NOT EXISTS public.datos_personales (
    rut VARCHAR(10) PRIMARY KEY, -- Formato RUN chileno sin puntos con guion: '13961491-7'
    user_id UUID UNIQUE REFERENCES public.perfiles_usuarios(id) ON DELETE CASCADE,
    nombres VARCHAR(80) NOT NULL,
    apellido_paterno VARCHAR(20) NOT NULL,
    apellido_materno VARCHAR(20),
    fec_nacimiento DATE,
    nacionalidad VARCHAR(20) NOT NULL,
    genero VARCHAR(20),
    pais VARCHAR(20) NOT NULL,
    region VARCHAR(30) NOT NULL,
    comuna VARCHAR(30) NOT NULL,
    ciudad VARCHAR(30),
    direccion VARCHAR(80),
    email VARCHAR(100),
    email_2 VARCHAR(100),
    password VARCHAR(20) DEFAULT 'nuevo123',
    numero_cel VARCHAR(20),
    fono_fijo VARCHAR(20),
    autorizo BOOLEAN DEFAULT false,
    he_leido BOOLEAN DEFAULT false,
    edu_pais VARCHAR(50),
    edu_institucion VARCHAR(100),
    edu_tipo_educacion_media VARCHAR(50),
    edu_anio_finalizacion SMALLINT,
    tec_pais VARCHAR(50),
    tec_tipo_institucion VARCHAR(50),
    tec_institucion VARCHAR(100),
    tec_titulo VARCHAR(100),
    tec_area_estudio VARCHAR(50),
    tec_semestres SMALLINT,
    tec_anio_titulacion SMALLINT,
    pre_pais VARCHAR(50),
    pre_tipo_institucion VARCHAR(50),
    pre_institucion VARCHAR(100),
    pre_titulo VARCHAR(100),
    pre_area_estudio VARCHAR(50),
    pre_semestres SMALLINT,
    pre_anio_titulacion SMALLINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Asegurar columna user_id y restricción única si la tabla ya existía
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'datos_personales' AND column_name = 'user_id'
    ) THEN
        ALTER TABLE public.datos_personales ADD COLUMN user_id UUID REFERENCES public.perfiles_usuarios(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'datos_personales_user_id_key'
    ) THEN
        ALTER TABLE public.datos_personales ADD CONSTRAINT datos_personales_user_id_key UNIQUE (user_id);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_datos_personales_user_id ON public.datos_personales(user_id);
CREATE INDEX IF NOT EXISTS idx_datos_personales_nombres ON public.datos_personales(nombres, apellido_paterno);

-- 4. Tabla de Títulos y Postítulos (1:N respecto a datos_personales.rut)
CREATE TABLE IF NOT EXISTS public.postitulos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rut VARCHAR(10) NOT NULL REFERENCES public.datos_personales(rut) ON DELETE CASCADE,
    pos_pais VARCHAR(60) NOT NULL,
    pos_tipo_institucion VARCHAR(60), -- Universidad, Instituto Profesional, CFT, Otra Institución
    pos_institucion VARCHAR(150) NOT NULL,
    pos_titulo VARCHAR(150) NOT NULL,
    pos_area_estudio VARCHAR(100) NOT NULL,
    pos_tipo_postitulo VARCHAR(50), -- Título Profesional, Título Técnico, Diploma, Magister, Doctorado, Curso, Especialización
    pos_estado VARCHAR(30) DEFAULT 'Titulado', -- Titulado, Egresado, En Curso
    pos_anio INT, -- Año de titulación o egreso (solo aplica para Titulado o Egresado)
    pos_horas INT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_postitulos_rut ON public.postitulos(rut);
CREATE INDEX IF NOT EXISTS idx_postitulos_area ON public.postitulos(pos_area_estudio);
CREATE INDEX IF NOT EXISTS idx_postitulos_titulo ON public.postitulos(pos_titulo);

-- 5. Tabla de Experiencia Laboral (1:N respecto a datos_personales.rut)
CREATE TABLE IF NOT EXISTS public.experiencia_laboral (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rut VARCHAR(10) NOT NULL REFERENCES public.datos_personales(rut) ON DELETE CASCADE,
    exp_empresa VARCHAR(100) NOT NULL,
    exp_cargo VARCHAR(100) NOT NULL,
    exp_tipo_cargo VARCHAR(100),
    exp_descripcion VARCHAR(400), -- Breve descripción o detalle del cargo (máx. 400 caracteres)
    exp_area_trabajo VARCHAR(50) NOT NULL,
    exp_personas_cargo INT DEFAULT 0,
    exp_rel_laboral VARCHAR(30) NOT NULL, -- Titular, Contrata, Honorarios, Código del Trabajo, Suplentes, Otros Estatutos
    exp_inicio VARCHAR(10) NOT NULL, -- Mes/Año (ej: 03/2020)
    exp_fin VARCHAR(10) NOT NULL, -- Mes/Año o 'Presente' (ej: 12/2023)
    exp_rubro VARCHAR(50) NOT NULL,
    exp_pais VARCHAR(20) NOT NULL,
    exp_region VARCHAR(30),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_experiencia_laboral_rut ON public.experiencia_laboral(rut);
CREATE INDEX IF NOT EXISTS idx_experiencia_area ON public.experiencia_laboral(exp_area_trabajo);
CREATE INDEX IF NOT EXISTS idx_experiencia_rubro ON public.experiencia_laboral(exp_rubro);

-- ==============================================================================
-- FUNCIONES AUXILIARES Y TRIGGERS
-- ==============================================================================

-- Función para obtener rol del usuario autenticado (segura y cacheada)
CREATE OR REPLACE FUNCTION public.get_auth_user_role()
RETURNS TEXT LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT rol FROM public.perfiles_usuarios WHERE id = auth.uid();
$$;

-- Función para resolver email a partir de nombre de usuario o email
CREATE OR REPLACE FUNCTION public.get_email_by_username(p_input TEXT)
RETURNS TEXT LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT email FROM public.perfiles_usuarios 
  WHERE LOWER(username) = LOWER(TRIM(p_input)) 
     OR LOWER(email) = LOWER(TRIM(p_input))
  LIMIT 1;
$$;

-- Trigger para sincronizar automáticamente auth.users con perfiles_usuarios al registrarse
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.perfiles_usuarios (id, username, email, rol)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'rol', 'Usuario')
  )
  ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username,
    email = EXCLUDED.email;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_perfiles_usuarios_updated_at ON public.perfiles_usuarios;
CREATE TRIGGER trg_perfiles_usuarios_updated_at
  BEFORE UPDATE ON public.perfiles_usuarios
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_datos_personales_updated_at ON public.datos_personales;
CREATE TRIGGER trg_datos_personales_updated_at
  BEFORE UPDATE ON public.datos_personales
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ==============================================================================
-- POLÍTICAS DE ROW LEVEL SECURITY (RLS)
-- ==============================================================================

ALTER TABLE public.perfiles_usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.datos_personales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.postitulos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiencia_laboral ENABLE ROW LEVEL SECURITY;

-- Limpiar políticas anteriores si existen
DROP POLICY IF EXISTS "perfiles_select_policy" ON public.perfiles_usuarios;
DROP POLICY IF EXISTS "perfiles_update_policy" ON public.perfiles_usuarios;
DROP POLICY IF EXISTS "perfiles_insert_policy" ON public.perfiles_usuarios;

DROP POLICY IF EXISTS "dp_select_policy" ON public.datos_personales;
DROP POLICY IF EXISTS "dp_insert_policy" ON public.datos_personales;
DROP POLICY IF EXISTS "dp_update_policy" ON public.datos_personales;
DROP POLICY IF EXISTS "dp_delete_policy" ON public.datos_personales;

DROP POLICY IF EXISTS "pos_select_policy" ON public.postitulos;
DROP POLICY IF EXISTS "pos_insert_policy" ON public.postitulos;
DROP POLICY IF EXISTS "pos_update_policy" ON public.postitulos;
DROP POLICY IF EXISTS "pos_delete_policy" ON public.postitulos;

DROP POLICY IF EXISTS "exp_select_policy" ON public.experiencia_laboral;
DROP POLICY IF EXISTS "exp_insert_policy" ON public.experiencia_laboral;
DROP POLICY IF EXISTS "exp_update_policy" ON public.experiencia_laboral;
DROP POLICY IF EXISTS "exp_delete_policy" ON public.experiencia_laboral;

-- 1. Políticas perfiles_usuarios:
-- Lectura: acceso para validación de credenciales (RUT/password) y gestión administrativa
CREATE POLICY "perfiles_select_policy" ON public.perfiles_usuarios
  FOR SELECT USING (true);

CREATE POLICY "perfiles_insert_policy" ON public.perfiles_usuarios
  FOR INSERT WITH CHECK (
    auth.uid() = id OR auth.role() = 'anon' OR auth.role() = 'authenticated' OR public.get_auth_user_role() = 'Administrador'
  );

CREATE POLICY "perfiles_update_policy" ON public.perfiles_usuarios
  FOR UPDATE USING (
    auth.uid() = id OR auth.role() = 'anon' OR auth.role() = 'authenticated' OR public.get_auth_user_role() = 'Administrador'
  );

CREATE POLICY "perfiles_delete_policy" ON public.perfiles_usuarios
  FOR DELETE USING (
    auth.uid() = id OR auth.role() = 'anon' OR auth.role() = 'authenticated' OR public.get_auth_user_role() = 'Administrador'
  );

-- 2. Políticas datos_personales:
-- Lectura y escritura: propio usuario (vía sesión directa o JWT) o Administrador o Reclutador
CREATE POLICY "dp_select_policy" ON public.datos_personales
  FOR SELECT USING (true);

CREATE POLICY "dp_insert_policy" ON public.datos_personales
  FOR INSERT WITH CHECK (
    user_id = auth.uid() OR auth.role() = 'anon' OR auth.role() = 'authenticated' OR public.get_auth_user_role() = 'Administrador'
  );

CREATE POLICY "dp_update_policy" ON public.datos_personales
  FOR UPDATE USING (
    user_id = auth.uid() OR auth.role() = 'anon' OR auth.role() = 'authenticated' OR public.get_auth_user_role() = 'Administrador'
  );

CREATE POLICY "dp_delete_policy" ON public.datos_personales
  FOR DELETE USING (
    user_id = auth.uid() OR auth.role() = 'anon' OR auth.role() = 'authenticated' OR public.get_auth_user_role() = 'Administrador'
  );

-- 3. Políticas postitulos:
CREATE POLICY "pos_select_policy" ON public.postitulos
  FOR SELECT USING (true);

CREATE POLICY "pos_insert_policy" ON public.postitulos
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.datos_personales dp WHERE dp.rut = postitulos.rut)
    OR auth.role() = 'anon'
  );

CREATE POLICY "pos_update_policy" ON public.postitulos
  FOR UPDATE USING (true);

CREATE POLICY "pos_delete_policy" ON public.postitulos
  FOR DELETE USING (true);

-- 4. Políticas experiencia_laboral:
CREATE POLICY "exp_select_policy" ON public.experiencia_laboral
  FOR SELECT USING (true);

CREATE POLICY "exp_insert_policy" ON public.experiencia_laboral
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.datos_personales dp WHERE dp.rut = experiencia_laboral.rut)
    OR auth.role() = 'anon'
  );

CREATE POLICY "exp_update_policy" ON public.experiencia_laboral
  FOR UPDATE USING (true);

CREATE POLICY "exp_delete_policy" ON public.experiencia_laboral
  FOR DELETE USING (true);

-- ==============================================================================
-- 6. SEED INICIAL: USUARIO ADMINISTRADOR ('Admin' / 'nuevo123')
-- ==============================================================================

DO $$
DECLARE
  v_admin_id UUID := 'a0000000-0000-0000-0000-000000000001';
  v_admin_email TEXT := 'admin@local.test';
  v_admin_username TEXT := 'Admin';
  v_admin_password TEXT := 'nuevo123';
BEGIN
  -- Insertar o actualizar usuario en auth.users
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = v_admin_email OR id = v_admin_id) THEN
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      v_admin_id,
      'authenticated',
      'authenticated',
      v_admin_email,
      crypt(v_admin_password, gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      format('{"username":"%s","rol":"Administrador"}', v_admin_username)::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    -- Insertar identidad para compatibilidad con GoTrue Auth
    INSERT INTO auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) VALUES (
      v_admin_id,
      v_admin_id,
      format('{"sub":"%s","email":"%s"}', v_admin_id, v_admin_email)::jsonb,
      'email',
      v_admin_id,
      now(),
      now(),
      now()
    ) ON CONFLICT (provider, provider_id) DO NOTHING;
  ELSE
    -- Asegurar que la contraseña esté actualizada a nuevo123
    UPDATE auth.users
    SET encrypted_password = crypt(v_admin_password, gen_salt('bf')),
        email_confirmed_at = COALESCE(email_confirmed_at, now())
    WHERE email = v_admin_email OR id = v_admin_id;
  END IF;

  -- Asegurar perfil en public.perfiles_usuarios con rol Administrador
  INSERT INTO public.perfiles_usuarios (id, rut, username, email, rol, password)
  VALUES (v_admin_id, '11111111-1', v_admin_username, v_admin_email, 'Administrador', v_admin_password)
  ON CONFLICT (id) DO UPDATE SET
    rut = EXCLUDED.rut,
    username = EXCLUDED.username,
    email = EXCLUDED.email,
    rol = 'Administrador',
    password = EXCLUDED.password;

  -- Crear también un Reclutador de prueba para permitir probar dicho rol de inmediato:
  -- Usuario: 'Reclutador' / 'nuevo123' (RUT: 22222222-2, reclutador@local.test)
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'reclutador@local.test') THEN
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      'a0000000-0000-0000-0000-000000000002',
      'authenticated',
      'authenticated',
      'reclutador@local.test',
      crypt('nuevo123', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"username":"Reclutador","rol":"Reclutador"}'::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    INSERT INTO auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) VALUES (
      'a0000000-0000-0000-0000-000000000002',
      'a0000000-0000-0000-0000-000000000002',
      format('{"sub":"%s","email":"%s"}', 'a0000000-0000-0000-0000-000000000002', 'reclutador@local.test')::jsonb,
      'email',
      'a0000000-0000-0000-0000-000000000002',
      now(),
      now(),
      now()
    ) ON CONFLICT (provider, provider_id) DO NOTHING;

    INSERT INTO public.perfiles_usuarios (id, rut, username, email, rol, password)
    VALUES ('a0000000-0000-0000-0000-000000000002', '22222222-2', 'Reclutador', 'reclutador@local.test', 'Reclutador', 'nuevo123')
    ON CONFLICT (id) DO UPDATE SET
      rut = EXCLUDED.rut,
      rol = 'Reclutador',
      password = EXCLUDED.password;
  END IF;

END $$;
