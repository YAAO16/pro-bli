-- ======================================================
-- 1. CREACIÓN DE LA BASE DE DATOS
-- ======================================================
CREATE DATABASE IF NOT EXISTS biblioteca_activos;
USE biblioteca_activos;

-- ======================================================
-- 2. TABLA: USUARIOS (bibliotecarios y administradores)
-- ======================================================
CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL COMMENT 'Nombre completo del usuario',
    usuario VARCHAR(100) UNIQUE NOT NULL COMMENT 'Nombre de usuario para login',
    password_hash VARCHAR(255) NOT NULL COMMENT 'Hash de la contraseña (bcrypt)',
    rol ENUM('bibliotecario', 'administrador') NOT NULL,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ultimo_acceso TIMESTAMP NULL,
    activo BOOLEAN DEFAULT TRUE,
    INDEX idx_usuario (usuario)
) COMMENT 'Usuarios del sistema (bibliotecarios y administradores)';

-- ======================================================
-- 3. TABLA: ACTIVOS FIJOS (Equipos / Maquinaria)
-- ======================================================
CREATE TABLE IF NOT EXISTS activos_fijos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    placa VARCHAR(50) UNIQUE NOT NULL COMMENT 'Nº Placa',
    codigo VARCHAR(50) COMMENT 'Código interno',
    nombre_activo VARCHAR(255) NOT NULL COMMENT 'Activo (nombre/descripción)',
    fecha_ingreso DATE NOT NULL COMMENT 'Fec Ingreso',
    fecha_adquisicion DATE NOT NULL COMMENT 'Fec Adq.',
    tipo_ingreso VARCHAR(100) COMMENT 'Tipo de Ingreso (Compra, Donación, etc.)',
    estado VARCHAR(50) DEFAULT 'Activo' COMMENT 'Estado (Activo, Baja, Mantenimiento)',
    valor_adquisicion DECIMAL(15,2) NOT NULL COMMENT 'Val Adquisición',
    depreciacion_acumulada DECIMAL(15,2) DEFAULT 0.00 COMMENT 'Deprec. acumulada',
    vida_util_meses INT NOT NULL COMMENT 'Vida Util (en meses)',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_placa (placa),
    INDEX idx_estado (estado)
) COMMENT 'Catálogo de activos fijos (equipos, muebles, etc.)';

-- ======================================================
-- 4. TABLA: LIBROS (con codigo en formato "PYS-0235")
-- ======================================================
CREATE TABLE IF NOT EXISTS libros (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(50) UNIQUE NOT NULL COMMENT 'N° / Código del libro (ej. PYS-0235)',
    titulo VARCHAR(255) NOT NULL,
    autor VARCHAR(255) NULL,
    ubicacion VARCHAR(50) NULL COMMENT 'Ubicación física en la biblioteca',
    observacion TEXT NULL,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_codigo (codigo),
    INDEX idx_titulo (titulo)
) COMMENT 'Inventario de libros - versión final con código único';

-- ======================================================
-- 5. TABLA: PLANTILLAS DE CORREO (recordatorios)
-- ======================================================
CREATE TABLE IF NOT EXISTS plantillas_correo (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) UNIQUE NOT NULL COMMENT 'Identificador (ej. recordatorio_prestamo)',
    asunto VARCHAR(255) NOT NULL,
    cuerpo TEXT NOT NULL COMMENT 'Cuerpo del mensaje (HTML permitido)',
    imagen_pie_pagina VARCHAR(255) NULL COMMENT 'Ruta de la imagen para el pie de página',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    activo BOOLEAN DEFAULT TRUE,
    INDEX idx_nombre (nombre)
) COMMENT 'Plantillas para correos automáticos de recordatorio';

-- ======================================================
-- 6. TABLA: REGISTRO DE CORREOS ENVIADOS (Auditoría)
-- ======================================================
CREATE TABLE IF NOT EXISTS registro_correos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    destinatario VARCHAR(255) NOT NULL COMMENT 'Correo electrónico del destinatario',
    asunto VARCHAR(255) NOT NULL COMMENT 'Asunto del correo',
    tipo VARCHAR(50) NOT NULL COMMENT 'Tipo de correo (recordatorio, confirmacion, etc.)',
    estado ENUM('enviado', 'fallido', 'pendiente') DEFAULT 'pendiente' COMMENT 'Estado del envío',
    mensaje_error TEXT NULL COMMENT 'Mensaje de error en caso de fallo',
    referencia_id INT NULL COMMENT 'ID del préstamo relacionado (opcional)',
    referencia_tipo VARCHAR(50) NULL COMMENT 'Tipo de préstamo (libro, equipo)',
    fecha_envio TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_destinatario (destinatario),
    INDEX idx_fecha_envio (fecha_envio),
    INDEX idx_tipo (tipo),
    INDEX idx_estado (estado),
    INDEX idx_referencia (referencia_id, referencia_tipo)
) COMMENT 'Registro de todos los correos enviados por el sistema para auditoría';

-- ======================================================
-- 7. TABLA: PRÉSTAMOS DE LIBROS
-- ======================================================
CREATE TABLE IF NOT EXISTS prestamos_libros (
    id INT AUTO_INCREMENT PRIMARY KEY,
    identificacion VARCHAR(50) NOT NULL COMMENT 'Cédula, pasaporte, etc.',
    nombre_completo VARCHAR(200) NOT NULL,
    correo_electronico VARCHAR(150) NOT NULL,
    telefono VARCHAR(30) NOT NULL,
    libro_id INT NOT NULL,
    fecha_prestamo DATE NOT NULL DEFAULT (CURDATE()),
    fecha_devolucion_esperada DATE NOT NULL,
    fecha_devolucion_real DATE NULL,
    estado ENUM('prestado', 'devuelto', 'vencido', 'extraviado') DEFAULT 'prestado',
    observaciones TEXT,
    registrado_por VARCHAR(100) NOT NULL COMMENT 'Nombre del usuario que registró',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_prestamo_libro_libro FOREIGN KEY (libro_id)
        REFERENCES libros(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_prestamo_libro_libro (libro_id),
    INDEX idx_prestamo_libro_estado (estado),
    INDEX idx_prestamo_libro_fechas (fecha_prestamo, fecha_devolucion_esperada),
    INDEX idx_prestamo_libro_prestatario (identificacion, correo_electronico)
) COMMENT 'Préstamos de libros a personas externas';

-- ======================================================
-- 8. TABLA: PRÉSTAMOS DE EQUIPOS (Activos Fijos)
-- ======================================================
CREATE TABLE IF NOT EXISTS prestamos_equipos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    identificacion VARCHAR(50) NOT NULL,
    nombre_completo VARCHAR(200) NOT NULL,
    correo_electronico VARCHAR(150) NOT NULL,
    telefono VARCHAR(30) NOT NULL,
    activo_id INT NOT NULL,
    fecha_prestamo DATE NOT NULL DEFAULT (CURDATE()),
    fecha_devolucion_esperada DATE NOT NULL,
    fecha_devolucion_real DATE NULL,
    estado ENUM('prestado', 'devuelto', 'vencido', 'en_mantenimiento') DEFAULT 'prestado',
    observaciones TEXT,
    registrado_por VARCHAR(100) NOT NULL COMMENT 'Nombre del usuario que registró',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_prestamo_equipo_activo FOREIGN KEY (activo_id)
        REFERENCES activos_fijos(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_prestamo_equipo_activo (activo_id),
    INDEX idx_prestamo_equipo_estado (estado),
    INDEX idx_prestamo_equipo_fechas (fecha_prestamo, fecha_devolucion_esperada),
    INDEX idx_prestamo_equipo_prestatario (identificacion, correo_electronico)
) COMMENT 'Préstamos de equipos a personas externas';

-- ======================================================
-- 9. INSERCIÓN DE DATOS DE EJEMPLO
-- ======================================================

-- 9.1 Usuarios del sistema
INSERT INTO usuarios (nombre, usuario, password_hash, rol) VALUES
('Itp_admin', '@dm1nItp', '$2a$10$PkGHfO0eAP/zRZr8135jVON9IvSq6UE1CaCWx1aZPYI0f2Yysfevq', 'administrador'),
('Gilberto _Bibliotecario', 'gi1b3rt0', '$2a$10$PkGHfO0eAP/zRZr8135jVOLhvao.ZlVFhbuNpuw6kfdcOPaw0UgI.', 'bibliotecario');

-- 9.2 Permisos para bibliotecarios
INSERT INTO permisos_bibliotecario (usuario_id, permiso, activo) 
SELECT id, 'editar_prestamo_libro', 1 FROM usuarios WHERE usuario = 'gi1b3rt0'
ON DUPLICATE KEY UPDATE activo = 1;

INSERT INTO permisos_bibliotecario (usuario_id, permiso, activo) 
SELECT id, 'editar_prestamo_equipo', 1 FROM usuarios WHERE usuario = 'gi1b3rt0'
ON DUPLICATE KEY UPDATE activo = 1;

-- 9.3 Plantillas de correo (con imagen UNIPUTUMAYO)
INSERT INTO plantillas_correo (nombre, asunto, cuerpo, imagen_pie_pagina, activo) VALUES
('recordatorio_prestamo', 
 '📚 Recordatorio de devolución - Biblioteca UNIPUTUMAYO',
 '<h2>Estimado/a {nombre_completo},</h2>
 <p>Le recordamos que tiene préstamo(s) de material bibliográfico que vence(n) pronto.</p>
 <h3>📋 Material(es) pendiente(s):</h3>
 {lista_materiales}
 <p><strong>📅 Fecha límite de devolución:</strong> {fecha_devolucion_esperada}</p>
 <p>Por favor, devuelva los materiales a la brevedad para evitar sanciones establecidas en el reglamento de la biblioteca.</p>
 <p>Si ya realizó la devolución, por favor ignore este mensaje.</p>
 <br>
 <p>Cordialmente,</p>
 <p><strong>Biblioteca Central</strong><br>
 Instituto Universitario del Putumayo - UNIPUTUMAYO</p>
 <hr>
 <img src="{imagen_pie}" alt="Logo UNIPUTUMAYO" style="max-width:250px; width:100%; height:auto;">',
 'https://i0.wp.com/itp.edu.co/ITP2022/wp-content/uploads/2025/11/Logo-azul-PNG-01-scaled.webp?fit=768%2C248&ssl=1',
 TRUE),

('confirmacion_prestamo',
 '✅ Confirmación de préstamo - Biblioteca UNIPUTUMAYO',
 '<h2>¡Hola {nombre_completo}!</h2>
 <p>Se ha registrado exitosamente un préstamo de <strong>{tipo_material}</strong> a su nombre:</p>
 <ul>
     <li><strong>Material:</strong> {nombre_material}</li>
     <li><strong>Fecha de préstamo:</strong> {fecha_prestamo}</li>
     <li><strong>Fecha límite de devolución:</strong> {fecha_devolucion}</li>
 </ul>
 <p>Recuerde devolver el material en la fecha indicada para evitar sanciones.</p>
 <p>Si tiene alguna duda, comuníquese con la biblioteca.</p>
 <br>
 <p>Saludos cordiales,</p>
 <p><strong>Biblioteca Central - UNIPUTUMAYO</strong></p>
 <img src="{imagen_pie}" alt="Logo Biblioteca" style="max-width:200px;">',
 'https://i0.wp.com/itp.edu.co/ITP2022/wp-content/uploads/2025/11/Logo-azul-PNG-01-scaled.webp?fit=768%2C248&ssl=1',
 TRUE);

