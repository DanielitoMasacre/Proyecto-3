-- Ejecuta este script en el SQL Editor de tu proyecto Supabase
-- Dashboard > SQL Editor > New query

-- Tabla de usuarios
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT,
  apellido TEXT,
  username TEXT UNIQUE NOT NULL,
  correo TEXT NOT NULL,
  password TEXT NOT NULL,
  nivel TEXT DEFAULT 'usuario',
  edad INT,
  fecha_nacimiento DATE,
  pais TEXT,
  telefono TEXT,
  sexo TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de productos
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  precio NUMERIC NOT NULL,
  cantidad INT NOT NULL,
  referencia TEXT NOT NULL,
  imagen TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para búsquedas frecuentes
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_correo ON users(correo);
CREATE INDEX IF NOT EXISTS idx_products_referencia ON products(referencia);

-- Habilitar RLS (Row Level Security) - políticas para acceso desde el servidor
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Políticas: permitir todo con service_role (usado desde el backend)
-- El service_role key bypassa RLS automáticamente

-- PASO ADICIONAL: Crear bucket de Storage para imágenes de productos
-- Ir a: Storage > New bucket > nombre: "productos" > Public bucket: ON
