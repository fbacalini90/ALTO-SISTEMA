-- ============================================================
-- ALTO-SISTEMA
-- Migración 006 - Gestión de equipos e inscripciones deportivas
-- Historia de usuario: HU-009
-- Versión objetivo: v0.7.0
-- ============================================================


-- ============================================================
-- CATÁLOGO GLOBAL DE EQUIPOS
-- ============================================================

CREATE TABLE equipos (

    id INT NOT NULL AUTO_INCREMENT,

    nombre VARCHAR(100) NOT NULL,

    estado ENUM(
        'ACTIVO',
        'ARCHIVADO'
    ) NOT NULL DEFAULT 'ACTIVO',

    fecha_creacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    fecha_actualizacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    -- Clave primaria
    PRIMARY KEY (id),

    -- Nombre único en todo el catálogo global
    CONSTRAINT uq_equipos_nombre
        UNIQUE (nombre),

    -- Índice para filtros administrativos
    INDEX idx_equipos_estado (
        estado
    )

) ENGINE = InnoDB
  DEFAULT CHARACTER SET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;


-- ============================================================
-- INSCRIPCIONES DEPORTIVAS DE EQUIPOS
-- ============================================================

CREATE TABLE inscripciones_equipos (

    id INT NOT NULL AUTO_INCREMENT,

    equipo_id INT NOT NULL,

    categoria_id INT NOT NULL,

    estado ENUM(
        'INSCRIPTO',
        'RETIRADO'
    ) NOT NULL DEFAULT 'INSCRIPTO',

    fecha_creacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    fecha_actualizacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    -- Clave primaria
    PRIMARY KEY (id),

    -- Un equipo solo puede inscribirse una vez
    -- dentro de una misma categoría
    CONSTRAINT uq_inscripciones_equipos_equipo_categoria
        UNIQUE (equipo_id, categoria_id),

    -- Índice para listados e indicadores por categoría
    INDEX idx_inscripciones_equipos_categoria_estado (
        categoria_id,
        estado
    ),

    -- Integridad referencial con el catálogo global
    CONSTRAINT fk_inscripciones_equipos_equipo
        FOREIGN KEY (equipo_id)
        REFERENCES equipos (id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    -- Integridad referencial con el contexto deportivo
    CONSTRAINT fk_inscripciones_equipos_categoria
        FOREIGN KEY (categoria_id)
        REFERENCES categorias (id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT

) ENGINE = InnoDB
  DEFAULT CHARACTER SET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;