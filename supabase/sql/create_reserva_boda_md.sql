-- Tabla independiente para las reservas de transporte privado
-- Boda Maria & Donal (9 de enero de 2027)
-- Ejecutar en Supabase -> SQL Editor

CREATE TABLE IF NOT EXISTS public.reserva_boda_md (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  evento TEXT NOT NULL DEFAULT 'maria-donal-2027',
  nombre TEXT NOT NULL,
  apellido TEXT NOT NULL,
  correo_cliente TEXT NOT NULL,
  telefono TEXT NOT NULL,
  tipo_viaje TEXT NOT NULL CHECK (tipo_viaje IN ('redondo', 'ida', 'regreso')),
  vehiculo TEXT NOT NULL CHECK (vehiculo IN ('Sedan', 'SUV', 'Small Van')),
  pasajeros INTEGER NOT NULL CHECK (pasajeros >= 1 AND pasajeros <= 11),
  fecha_ida TEXT,
  hora_ida TEXT,
  origen_ida TEXT,
  destino_ida TEXT,
  fecha_regreso TEXT,
  hora_regreso TEXT,
  origen_regreso TEXT,
  destino_regreso TEXT,
  aerolinea TEXT,
  numero_vuelo TEXT,
  notas TEXT,
  subtotal NUMERIC(10, 2) NOT NULL,
  iva NUMERIC(10, 2) NOT NULL,
  cotizacion NUMERIC(10, 2) NOT NULL,
  estatus TEXT NOT NULL DEFAULT 'COTIZADO',
  openpay_id TEXT,
  idioma TEXT DEFAULT 'en'
);

CREATE INDEX IF NOT EXISTS idx_reserva_boda_md_created_at
  ON public.reserva_boda_md (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reserva_boda_md_estatus
  ON public.reserva_boda_md (estatus);

ALTER TABLE public.reserva_boda_md ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir insertar reserva_boda_md" ON public.reserva_boda_md;
CREATE POLICY "Permitir insertar reserva_boda_md"
  ON public.reserva_boda_md
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir leer reserva_boda_md" ON public.reserva_boda_md;
CREATE POLICY "Permitir leer reserva_boda_md"
  ON public.reserva_boda_md
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Permitir actualizar reserva_boda_md" ON public.reserva_boda_md;
CREATE POLICY "Permitir actualizar reserva_boda_md"
  ON public.reserva_boda_md
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);
