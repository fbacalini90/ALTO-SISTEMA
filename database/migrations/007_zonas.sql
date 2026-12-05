-- ============================================================
-- ALTO-SISTEMA
-- Migración 007 - Gestión de zonas deportivas
-- Historia de usuario: HU-010
-- Versión objetivo: v0.8.0
-- ============================================================


-- ============================================================
-- ZONAS DE COMPETICIÓN
-- ============================================================

CREATE TABLE zonas (

    id INT NOT NULL AUTO_INCREMENT,

    categoria_id INT NOT NULL,

    nombre VARCHAR(100) NOT NULL,

    fecha_creacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    fecha_actualizacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    -- Identificador único de la zona
    PRIMARY KEY (id),

    -- Nombre único dentro de cada categoría
    CONSTRAINT uq_zonas_categoria_nombre
        UNIQUE (
            categoria_id,
            nombre
        ),

    -- Clave compuesta para garantizar
    -- la integridad contextual de las asignaciones
    CONSTRAINT uq_zonas_id_categoria
        UNIQUE (
            id,
            categoria_id
        ),

    -- Relación obligatoria con la categoría
    CONSTRAINT fk_zonas_categoria
        FOREIGN KEY (categoria_id)
        REFERENCES categorias (id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT

) ENGINE = InnoDB
  DEFAULT CHARACTER SET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;


-- ============================================================
-- ASIGNACIONES DE INSCRIPCIONES A ZONAS
-- ============================================================

CREATE TABLE asignaciones_zonas (

    equipo_id INT NOT NULL,

    categoria_id INT NOT NULL,

    zona_id INT NOT NULL,

    fecha_creacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    fecha_actualizacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    -- Una inscripción solo puede pertenecer
    -- a una zona simultáneamente
    PRIMARY KEY (
        equipo_id,
        categoria_id
    ),

    -- Índice para consultar los integrantes de una zona
    INDEX idx_asignaciones_zonas_zona_categoria (
        zona_id,
        categoria_id
    ),

    -- Índice para consultar la distribución
    -- completa de una categoría
    INDEX idx_asignaciones_zonas_categoria (
        categoria_id
    ),

    -- La asignación debe corresponder
    -- a una inscripción deportiva existente
    CONSTRAINT fk_asignaciones_zonas_inscripcion
        FOREIGN KEY (
            equipo_id,
            categoria_id
        )
        REFERENCES inscripciones_equipos (
            equipo_id,
            categoria_id
        )
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    -- La zona debe pertenecer exactamente
    -- a la misma categoría que la inscripción
    CONSTRAINT fk_asignaciones_zonas_zona
        FOREIGN KEY (
            zona_id,
            categoria_id
        )
        REFERENCES zonas (
            id,
            categoria_id
        )
        ON DELETE RESTRICT
        ON UPDATE RESTRICT

) ENGINE = InnoDB
  DEFAULT CHARACTER SET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;