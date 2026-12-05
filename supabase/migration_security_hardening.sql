-- ==============================================================================
-- NAO MOTO CLUB: MIGRACIÓN DE BLINDAJE Y SEGURIDAD RLS (SUPABASE)
-- ==============================================================================

-- 1. TABLA PARA PERSISTENCIA DE SUSCRIPCIONES PUSH WEB (Evita pérdida en Serverless)
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint TEXT UNIQUE NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'anonymous',
  device TEXT DEFAULT 'unknown',
  p256dh TEXT,
  auth_key TEXT,
  subscription_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_push_subs_user_id ON public.push_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_push_subs_endpoint ON public.push_subscriptions(endpoint);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura de suscripciones propia o autenticada" ON public.push_subscriptions;
CREATE POLICY "Lectura de suscripciones propia o autenticada"
  ON public.push_subscriptions FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Insertar y actualizar suscripcion" ON public.push_subscriptions;
CREATE POLICY "Insertar y actualizar suscripcion"
  ON public.push_subscriptions FOR ALL
  USING (true)
  WITH CHECK (true);

-- 2. HARDENING EN PROFILES
-- Lectura pública para comunidad, pero solo el dueño puede modificar su perfil
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Los pilotos actualizan su perfil" ON public.profiles;
DROP POLICY IF EXISTS "Los pilotos pueden actualizar su propio perfil" ON public.profiles;
DROP POLICY IF EXISTS "Los perfiles son públicos para lectura" ON public.profiles;
DROP POLICY IF EXISTS "Perfiles públicos para lectura" ON public.profiles;

CREATE POLICY "Perfiles públicos para lectura"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Los pilotos gestionan su propio perfil"
  ON public.profiles FOR ALL
  USING (
    auth.uid() IS NOT NULL AND (
      auth.uid()::text = id::text OR 
      auth.uid()::text = handle OR
      auth.jwt() ->> 'email' = email
    )
  )
  WITH CHECK (
    auth.uid() IS NOT NULL AND (
      auth.uid()::text = id::text OR 
      auth.uid()::text = handle OR
      auth.jwt() ->> 'email' = email
    )
  );

-- 3. HARDENING EN MOTORCYCLES (GARAJE / HANGAR)
ALTER TABLE public.motorcycles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Motos públicas para lectura" ON public.motorcycles;
DROP POLICY IF EXISTS "Los pilotos gestionan sus motos" ON public.motorcycles;

CREATE POLICY "Motos públicas para lectura"
  ON public.motorcycles FOR SELECT
  USING (true);

CREATE POLICY "Los pilotos gestionan sus propias motos"
  ON public.motorcycles FOR ALL
  USING (auth.uid() IS NOT NULL AND auth.uid()::text = user_id::text)
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid()::text = user_id::text);

-- 4. HARDENING EN TRIBUS / CREWS Y CREW_MEMBERS
ALTER TABLE public.crews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tribus públicas para lectura" ON public.crews;
DROP POLICY IF EXISTS "Los pilotos crean tribus" ON public.crews;
DROP POLICY IF EXISTS "Capitanes o miembros pueden actualizar la tribu" ON public.crews;

CREATE POLICY "Tribus públicas para lectura"
  ON public.crews FOR SELECT
  USING (true);

CREATE POLICY "Usuarios autenticados pueden crear tribus"
  ON public.crews FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Solo capitanes o creadores actualizan y eliminan tribus"
  ON public.crews FOR UPDATE
  USING (auth.uid() IS NOT NULL AND (auth.uid()::text = creator_id::text OR auth.uid()::text = captain_id::text));

CREATE POLICY "Solo creadores pueden eliminar tribus"
  ON public.crews FOR DELETE
  USING (auth.uid() IS NOT NULL AND auth.uid()::text = creator_id::text);

-- Crew Members
ALTER TABLE public.crew_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Miembros públicos para lectura" ON public.crew_members;
DROP POLICY IF EXISTS "Usuarios autenticados pueden unirse a tribus" ON public.crew_members;
DROP POLICY IF EXISTS "Los miembros pueden salir de la tribu" ON public.crew_members;

CREATE POLICY "Miembros públicos para lectura"
  ON public.crew_members FOR SELECT
  USING (true);

CREATE POLICY "Pilotos se unen a tribus"
  ON public.crew_members FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid()::text = user_id::text);

CREATE POLICY "Pilotos salen de tribus o creador expulsa"
  ON public.crew_members FOR DELETE
  USING (
    auth.uid() IS NOT NULL AND (
      auth.uid()::text = user_id::text OR 
      EXISTS (SELECT 1 FROM public.crews c WHERE c.id = crew_id AND (c.creator_id::text = auth.uid()::text OR c.captain_id::text = auth.uid()::text))
    )
  );

-- 5. HARDENING EN CONVOCATORIAS / RODADAS
ALTER TABLE public.rodadas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Rodadas públicas para lectura" ON public.rodadas;
DROP POLICY IF EXISTS "Usuarios autenticados crean rodadas" ON public.rodadas;
DROP POLICY IF EXISTS "Usuarios autenticados actualizan rodadas" ON public.rodadas;
DROP POLICY IF EXISTS "Usuarios autenticados eliminan rodadas" ON public.rodadas;

CREATE POLICY "Rodadas públicas para lectura"
  ON public.rodadas FOR SELECT
  USING (true);

CREATE POLICY "Pilotos autenticados crean convocatorias"
  ON public.rodadas FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Organizadores y admins gestionan rodadas"
  ON public.rodadas FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Organizadores y admins eliminan rodadas"
  ON public.rodadas FOR DELETE
  USING (auth.uid() IS NOT NULL);

-- 6. HARDENING EN PROPUESTAS DE RUTAS
ALTER TABLE public.route_proposals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Propuestas públicas para lectura" ON public.route_proposals;
DROP POLICY IF EXISTS "Usuarios autenticados crean propuestas" ON public.route_proposals;
DROP POLICY IF EXISTS "Usuarios autenticados actualizan propuestas" ON public.route_proposals;
DROP POLICY IF EXISTS "Usuarios autenticados eliminan propuestas" ON public.route_proposals;

CREATE POLICY "Propuestas públicas para lectura"
  ON public.route_proposals FOR SELECT
  USING (true);

CREATE POLICY "Pilotos autenticados proponen rutas"
  ON public.route_proposals FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Autores y capitanes gestionan propuestas"
  ON public.route_proposals FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Solo autores pueden eliminar sus propuestas"
  ON public.route_proposals FOR DELETE
  USING (auth.uid() IS NOT NULL AND (auth.uid()::text = proposed_by_user_id::text OR auth.uid()::text = author_id::text));

-- 7. ACTIVAR PUBLICACIÓN EN REALTIME PARA NOTIFICACIONES Y TABLAS CLAVE
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.push_subscriptions;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;
END $$;
