-- ============================================================
-- ALTO-SISTEMA
-- Migración: 005_identidad_visual.sql
-- Historia de usuario: HU-007
-- Versión objetivo: 0.5.0
--
-- Identidad visual de torneos, ediciones y categorías.
--
-- Los valores NULL representan propiedades sin personalización
-- propia y permiten resolver la herencia jerárquica.
-- ============================================================


-- ============================================================
-- 1. IDENTIDAD VISUAL DE TORNEOS
-- ============================================================

CREATE TABLE identidad_visual_torneos (
    torneo_id INT NOT NULL,

    color_principal CHAR(7) DEFAULT NULL,
    color_secundario CHAR(7) DEFAULT NULL,
    color_acento CHAR(7) DEFAULT NULL,
    color_fondo CHAR(7) DEFAULT NULL,
    color_texto CHAR(7) DEFAULT NULL,

    logo_datos MEDIUMBLOB DEFAULT NULL,
    logo_mime VARCHAR(50) DEFAULT NULL,

    fecha_creacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    fecha_actualizacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (torneo_id),

    CONSTRAINT fk_identidad_visual_torneos_torneo
        FOREIGN KEY (torneo_id)
        REFERENCES torneos (id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,

    CONSTRAINT chk_identidad_visual_torneos_logo
        CHECK (
            (
                logo_datos IS NULL
                AND logo_mime IS NULL
            )
            OR
            (
                logo_datos IS NOT NULL
                AND logo_mime IS NOT NULL
                AND logo_mime IN (
                    'image/png',
                    'image/jpeg',
                    'image/webp'
                )
                AND OCTET_LENGTH(logo_datos)
                    BETWEEN 1 AND 2097152
            )
        )

) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 2. IDENTIDAD VISUAL DE EDICIONES
-- ============================================================

CREATE TABLE identidad_visual_ediciones (
    edicion_id INT NOT NULL,

    color_principal CHAR(7) DEFAULT NULL,
    color_secundario CHAR(7) DEFAULT NULL,
    color_acento CHAR(7) DEFAULT NULL,
    color_fondo CHAR(7) DEFAULT NULL,
    color_texto CHAR(7) DEFAULT NULL,

    logo_datos MEDIUMBLOB DEFAULT NULL,
    logo_mime VARCHAR(50) DEFAULT NULL,

    fecha_creacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    fecha_actualizacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (edicion_id),

    CONSTRAINT fk_identidad_visual_ediciones_edicion
        FOREIGN KEY (edicion_id)
        REFERENCES ediciones (id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,

    CONSTRAINT chk_identidad_visual_ediciones_logo
        CHECK (
            (
                logo_datos IS NULL
                AND logo_mime IS NULL
            )
            OR
            (
                logo_datos IS NOT NULL
                AND logo_mime IS NOT NULL
                AND logo_mime IN (
                    'image/png',
                    'image/jpeg',
                    'image/webp'
                )
                AND OCTET_LENGTH(logo_datos)
                    BETWEEN 1 AND 2097152
            )
        )

) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- 3. IDENTIDAD VISUAL DE CATEGORÍAS
-- ============================================================

CREATE TABLE identidad_visual_categorias (
    categoria_id INT NOT NULL,

    color_principal CHAR(7) DEFAULT NULL,
    color_secundario CHAR(7) DEFAULT NULL,
    color_acento CHAR(7) DEFAULT NULL,
    color_fondo CHAR(7) DEFAULT NULL,
    color_texto CHAR(7) DEFAULT NULL,

    logo_datos MEDIUMBLOB DEFAULT NULL,
    logo_mime VARCHAR(50) DEFAULT NULL,

    fecha_creacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    fecha_actualizacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (categoria_id),

    CONSTRAINT fk_identidad_visual_categorias_categoria
        FOREIGN KEY (categoria_id)
        REFERENCES categorias (id)
        ON DELETE CASCADE
        ON UPDATE RESTRICT,

    CONSTRAINT chk_identidad_visual_categorias_logo
        CHECK (
            (
                logo_datos IS NULL
                AND logo_mime IS NULL
            )
            OR
            (
                logo_datos IS NOT NULL
                AND logo_mime IS NOT NULL
                AND logo_mime IN (
                    'image/png',
                    'image/jpeg',
                    'image/webp'
                )
                AND OCTET_LENGTH(logo_datos)
                    BETWEEN 1 AND 2097152
            )
        )

) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- FIN DE LA MIGRACIÓN 005
-- ============================================================