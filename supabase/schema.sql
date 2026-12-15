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

-- Asegurar columnas de auditoría de administrador creador de cuenta en perfiles_usuarios
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'perfiles_usuarios' AND column_name = 'created_by_id'
    ) THEN
        ALTER TABLE public.perfiles_usuarios ADD COLUMN created_by_id UUID;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'perfiles_usuarios' AND column_name = 'created_by_rut'
    ) THEN
        ALTER TABLE public.perfiles_usuarios ADD COLUMN created_by_rut VARCHAR(12);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'perfiles_usuarios' AND column_name = 'created_by_username'
    ) THEN
        ALTER TABLE public.perfiles_usuarios ADD COLUMN created_by_username VARCHAR(80);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'perfiles_usuarios' AND column_name = 'created_by_email'
    ) THEN
        ALTER TABLE public.perfiles_usuarios ADD COLUMN created_by_email TEXT;
    END IF;
END $$;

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

-- ==============================================================================
-- 5. Tabla de Auditoría: Logs de Clics y Visualización de Candidatos por Reclutadores
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.candidatos_clics_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidato_rut VARCHAR(12) NOT NULL,
    candidato_nombre VARCHAR(150),
    reclutador_id UUID,
    reclutador_rut VARCHAR(12),
    reclutador_username VARCHAR(50),
    reclutador_email TEXT,
    reclutador_rol VARCHAR(20) DEFAULT 'Reclutador',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_candidatos_clics_log_rut ON public.candidatos_clics_log(candidato_rut);
CREATE INDEX IF NOT EXISTS idx_candidatos_clics_log_reclutador ON public.candidatos_clics_log(reclutador_rut);
CREATE INDEX IF NOT EXISTS idx_candidatos_clics_log_created_at ON public.candidatos_clics_log(created_at DESC);

ALTER TABLE public.candidatos_clics_log ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'candidatos_clics_log' AND policyname = 'Permitir lectura para todos'
    ) THEN
        CREATE POLICY "Permitir lectura para todos" ON public.candidatos_clics_log FOR SELECT USING (true);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'candidatos_clics_log' AND policyname = 'Permitir insercion para todos'
    ) THEN
        CREATE POLICY "Permitir insercion para todos" ON public.candidatos_clics_log FOR INSERT WITH CHECK (true);
    END IF;
END $$;

GRANT ALL ON public.candidatos_clics_log TO anon, authenticated, postgres, service_role;

-- ==============================================================================
-- 6. Tabla de Auditoría: Logs de Ingresos (Logins) de Usuarios a la Plataforma
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.usuarios_ingresos_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID,
    usuario_rut VARCHAR(12) NOT NULL,
    usuario_username VARCHAR(50),
    usuario_email TEXT,
    usuario_rol VARCHAR(20) DEFAULT 'Usuario',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_usuarios_ingresos_log_rut ON public.usuarios_ingresos_log(usuario_rut);
CREATE INDEX IF NOT EXISTS idx_usuarios_ingresos_log_created_at ON public.usuarios_ingresos_log(created_at DESC);

ALTER TABLE public.usuarios_ingresos_log ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'usuarios_ingresos_log' AND policyname = 'Permitir lectura ingresos para todos'
    ) THEN
        CREATE POLICY "Permitir lectura ingresos para todos" ON public.usuarios_ingresos_log FOR SELECT USING (true);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'usuarios_ingresos_log' AND policyname = 'Permitir insercion ingresos para todos'
    ) THEN
        CREATE POLICY "Permitir insercion ingresos para todos" ON public.usuarios_ingresos_log FOR INSERT WITH CHECK (true);
    END IF;
END $$;

GRANT ALL ON public.usuarios_ingresos_log TO anon, authenticated, postgres, service_role;

-- ==============================================================================
-- 7. Recuperación Segura de Contraseñas (Tokens SHA-256 de un solo uso + RPCs)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.perfiles_usuarios(id) ON DELETE CASCADE,
    rut VARCHAR(12) NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    requested_ip VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_rut_created
    ON public.password_reset_tokens(rut, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_ip_created
    ON public.password_reset_tokens(requested_ip, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires
    ON public.password_reset_tokens(expires_at);

-- Bloquear lectura/escritura directa desde clientes públicos (solo accesible vía funciones SECURITY DEFINER)
ALTER TABLE public.password_reset_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.password_reset_tokens FROM anon, authenticated;

-- Tabla privada de configuración de secreto del servidor de recuperación
CREATE TABLE IF NOT EXISTS public.password_recovery_server_config (
    config_key VARCHAR(64) PRIMARY KEY,
    config_hash VARCHAR(64) NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.password_recovery_server_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.password_recovery_server_config FROM anon, authenticated;

-- RPC 1: Solicitar generación de token (solo invocable por backend autorizado con p_server_secret)
CREATE OR REPLACE FUNCTION public.request_password_reset_token(
    p_rut TEXT,
    p_token_hash TEXT,
    p_ip TEXT DEFAULT NULL,
    p_ttl_minutes INT DEFAULT 30,
    p_server_secret TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_expected_secret_hash TEXT;
    v_provided_secret_hash TEXT;
    v_clean_rut TEXT;
    v_rut_requests INT;
    v_ip_requests INT;
    v_user RECORD;
    v_email TEXT;
    v_full_name TEXT;
    v_safe_ttl INT;
BEGIN
    -- 1. Validar secreto compartido del backend servidor
    SELECT config_hash INTO v_expected_secret_hash
    FROM public.password_recovery_server_config
    WHERE config_key = 'server_secret_hash';

    IF v_expected_secret_hash IS NULL OR length(trim(coalesce(p_server_secret, ''))) < 16 THEN
        RAISE EXCEPTION 'UNAUTHORIZED_RECOVERY_CLIENT';
    END IF;

    v_provided_secret_hash := encode(digest(p_server_secret, 'sha256'), 'hex');
    IF v_provided_secret_hash <> v_expected_secret_hash THEN
        RAISE EXCEPTION 'UNAUTHORIZED_RECOVERY_CLIENT';
    END IF;

    v_clean_rut := upper(trim(coalesce(p_rut, '')));
    IF length(v_clean_rut) < 3 OR length(trim(coalesce(p_token_hash, ''))) <> 64 THEN
        RETURN jsonb_build_object('found', false, 'rate_limited', false);
    END IF;

    -- 2. Rate limiting: máx. 3 solicitudes por RUT cada 15 min y máx. 10 por IP cada 15 min
    SELECT COUNT(*) INTO v_rut_requests
    FROM public.password_reset_tokens
    WHERE upper(rut) = v_clean_rut
      AND created_at > (timezone('utc'::text, now()) - interval '15 minutes');

    IF v_rut_requests >= 3 THEN
        RETURN jsonb_build_object('found', false, 'rate_limited', true);
    END IF;

    IF p_ip IS NOT NULL AND length(trim(p_ip)) > 0 THEN
        SELECT COUNT(*) INTO v_ip_requests
        FROM public.password_reset_tokens
        WHERE requested_ip = trim(p_ip)
          AND created_at > (timezone('utc'::text, now()) - interval '15 minutes');

        IF v_ip_requests >= 10 THEN
            RETURN jsonb_build_object('found', false, 'rate_limited', true);
        END IF;
    END IF;

    -- 3. Buscar usuario y correo asociado por RUT
    SELECT
        pu.id AS user_id,
        coalesce(dp.rut, pu.rut) AS effective_rut,
        pu.username,
        pu.email AS profile_email,
        dp.email AS dp_email,
        dp.email_2 AS dp_email_2,
        dp.nombres,
        dp.apellido_paterno
    INTO v_user
    FROM public.perfiles_usuarios pu
    LEFT JOIN public.datos_personales dp
        ON dp.user_id = pu.id OR upper(dp.rut) = upper(pu.rut)
    WHERE upper(pu.rut) = v_clean_rut OR upper(dp.rut) = v_clean_rut
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('found', false, 'rate_limited', false);
    END IF;

    -- Resolver correo válido priorizando datos_personales.email > perfiles_usuarios.email > email_2
    v_email := NULL;
    IF v_user.dp_email IS NOT NULL AND trim(v_user.dp_email) ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
        v_email := trim(v_user.dp_email);
    ELSIF v_user.profile_email IS NOT NULL AND trim(v_user.profile_email) ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
        v_email := trim(v_user.profile_email);
    ELSIF v_user.dp_email_2 IS NOT NULL AND trim(v_user.dp_email_2) ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
        v_email := trim(v_user.dp_email_2);
    END IF;

    IF v_email IS NULL THEN
        RETURN jsonb_build_object('found', false, 'rate_limited', false);
    END IF;

    v_full_name := trim(coalesce(v_user.nombres, '') || ' ' || coalesce(v_user.apellido_paterno, ''));
    IF length(v_full_name) = 0 THEN
        v_full_name := coalesce(v_user.username, 'Usuario');
    END IF;

    -- 4. Invalidar tokens previos no utilizados del mismo usuario
    UPDATE public.password_reset_tokens
    SET used_at = timezone('utc'::text, now())
    WHERE user_id = v_user.user_id
      AND used_at IS NULL;

    -- 5. Insertar nuevo token con expiración acotada (entre 5 y 60 minutos)
    v_safe_ttl := GREATEST(5, LEAST(60, coalesce(p_ttl_minutes, 30)));
    INSERT INTO public.password_reset_tokens (user_id, rut, token_hash, expires_at, requested_ip)
    VALUES (
        v_user.user_id,
        upper(v_user.effective_rut),
        lower(trim(p_token_hash)),
        timezone('utc'::text, now()) + make_interval(mins => v_safe_ttl),
        NULLIF(trim(coalesce(p_ip, '')), '')
    );

    RETURN jsonb_build_object(
        'found', true,
        'rate_limited', false,
        'email', v_email,
        'full_name', v_full_name,
        'rut', upper(v_user.effective_rut),
        'ttl_minutes', v_safe_ttl
    );
END;
$$;

-- RPC 2: Validar estado de un token por su hash SHA-256 (sin exponer datos sensibles)
CREATE OR REPLACE FUNCTION public.validate_password_reset_token(p_token_hash TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_token RECORD;
    v_rut_len INT;
    v_rut_masked TEXT;
BEGIN
    IF length(trim(coalesce(p_token_hash, ''))) <> 64 THEN
        RETURN jsonb_build_object('is_valid', false, 'reason', 'invalid');
    END IF;

    SELECT id, rut, expires_at, used_at
    INTO v_token
    FROM public.password_reset_tokens
    WHERE token_hash = lower(trim(p_token_hash))
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('is_valid', false, 'reason', 'not_found');
    END IF;

    IF v_token.used_at IS NOT NULL THEN
        RETURN jsonb_build_object('is_valid', false, 'reason', 'used');
    END IF;

    IF v_token.expires_at <= timezone('utc'::text, now()) THEN
        RETURN jsonb_build_object('is_valid', false, 'reason', 'expired');
    END IF;

    v_rut_len := length(v_token.rut);
    IF v_rut_len >= 6 THEN
        v_rut_masked := substr(v_token.rut, 1, 2) || '****' || substr(v_token.rut, v_rut_len - 2, 3);
    ELSE
        v_rut_masked := '***';
    END IF;

    RETURN jsonb_build_object(
        'is_valid', true,
        'rut_masked', v_rut_masked,
        'expires_at', v_token.expires_at,
        'reason', 'ok'
    );
END;
$$;

-- RPC 3: Completar cambio de contraseña consumiendo el token atómicamente (single-use)
CREATE OR REPLACE FUNCTION public.complete_password_reset(
    p_token_hash TEXT,
    p_new_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_token RECORD;
    v_clean_password TEXT;
BEGIN
    v_clean_password := trim(coalesce(p_new_password, ''));
    IF length(v_clean_password) < 8 THEN
        RETURN jsonb_build_object('success', false, 'message', 'La nueva contraseña debe tener al menos 8 caracteres.');
    END IF;

    IF length(trim(coalesce(p_token_hash, ''))) <> 64 THEN
        RETURN jsonb_build_object('success', false, 'message', 'El enlace de recuperación no es válido.');
    END IF;

    SELECT id, user_id, rut, expires_at, used_at
    INTO v_token
    FROM public.password_reset_tokens
    WHERE token_hash = lower(trim(p_token_hash))
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'El enlace de recuperación no es válido.');
    END IF;

    IF v_token.used_at IS NOT NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Este enlace de recuperación ya fue utilizado.');
    END IF;

    IF v_token.expires_at <= timezone('utc'::text, now()) THEN
        RETURN jsonb_build_object('success', false, 'message', 'El enlace de recuperación ha expirado. Solicita uno nuevo.');
    END IF;

    -- 1. Marcar todos los tokens pendientes del usuario como utilizados
    UPDATE public.password_reset_tokens
    SET used_at = timezone('utc'::text, now())
    WHERE user_id = v_token.user_id
      AND used_at IS NULL;

    -- 2. Actualizar contraseña en perfiles_usuarios y datos_personales
    UPDATE public.perfiles_usuarios
    SET password = v_clean_password,
        updated_at = timezone('utc'::text, now())
    WHERE id = v_token.user_id;

    UPDATE public.datos_personales
    SET password = v_clean_password,
        updated_at = timezone('utc'::text, now())
    WHERE user_id = v_token.user_id OR upper(rut) = upper(v_token.rut);

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Tu contraseña ha sido actualizada correctamente. Ya puedes iniciar sesión.'
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.request_password_reset_token(TEXT, TEXT, TEXT, INT, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.validate_password_reset_token(TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.complete_password_reset(TEXT, TEXT) TO anon, authenticated, service_role;

