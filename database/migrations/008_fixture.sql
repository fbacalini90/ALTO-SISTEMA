/* ==================================================
   ALTO-SISTEMA
   MIGRACION 008
   HU-011 — GESTION DE JORNADAS Y FIXTURE
   VERSION OBJETIVO: 0.9.0
   ================================================== */


/* ==================================================
   TABLA: JORNADAS
   ================================================== */

CREATE TABLE jornadas (

    id INT NOT NULL AUTO_INCREMENT,

    categoria_id INT NOT NULL,

    numero INT NOT NULL,

    fecha_creacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    fecha_actualizacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,


    /* CLAVE PRIMARIA */

    PRIMARY KEY (id),


    /* RESTRICCIONES DE UNICIDAD */

    CONSTRAINT uq_jornadas_categoria_numero
        UNIQUE (categoria_id, numero),

    CONSTRAINT uq_jornadas_id_categoria
        UNIQUE (id, categoria_id),


    /* VALIDACIONES */

    CONSTRAINT chk_jornadas_numero
        CHECK (numero > 0),


    /* INTEGRIDAD REFERENCIAL */

    CONSTRAINT fk_jornadas_categoria
        FOREIGN KEY (categoria_id)
        REFERENCES categorias (id)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT

)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_unicode_ci;


/* ==================================================
   TABLA: PARTIDOS
   ================================================== */

CREATE TABLE partidos (

    id INT NOT NULL AUTO_INCREMENT,

    categoria_id INT NOT NULL,

    jornada_id INT NOT NULL,

    estado ENUM(
        'NO_INICIADO',
        'EN_JUEGO',
        'FINALIZADO'
    ) NOT NULL DEFAULT 'NO_INICIADO',

    fecha_creacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    fecha_actualizacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,


    /* CLAVE PRIMARIA */

    PRIMARY KEY (id),


    /* RESTRICCIONES DE UNICIDAD */

    CONSTRAINT uq_partidos_id_contexto
        UNIQUE (
            id,
            categoria_id,
            jornada_id
        ),


    /* INDICES */

    INDEX idx_partidos_jornada_categoria (
        jornada_id,
        categoria_id
    ),

    INDEX idx_partidos_categoria_estado (
        categoria_id,
        estado
    ),


    /* INTEGRIDAD REFERENCIAL */

    CONSTRAINT fk_partidos_jornada
        FOREIGN KEY (
            jornada_id,
            categoria_id
        )
        REFERENCES jornadas (
            id,
            categoria_id
        )
        ON DELETE RESTRICT
        ON UPDATE RESTRICT

)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_unicode_ci;


/* ==================================================
   TABLA: PARTICIPACIONES_PARTIDOS
   ================================================== */

CREATE TABLE participaciones_partidos (

    partido_id INT NOT NULL,

    categoria_id INT NOT NULL,

    jornada_id INT NOT NULL,

    equipo_id INT NOT NULL,

    zona_id INT NOT NULL,

    condicion ENUM(
        'LOCAL',
        'VISITANTE'
    ) NOT NULL,

    fecha_creacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    fecha_actualizacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,


    /* CLAVE PRIMARIA */

    PRIMARY KEY (
        partido_id,
        condicion
    ),


    /* MAXIMO UN PARTIDO POR EQUIPO Y JORNADA */

    CONSTRAINT uq_participaciones_jornada_equipo
        UNIQUE (
            categoria_id,
            jornada_id,
            equipo_id
        ),


    /* INDICES */

    INDEX idx_participaciones_partido_contexto (
        partido_id,
        categoria_id,
        jornada_id
    ),

    INDEX idx_participaciones_equipo_categoria (
        equipo_id,
        categoria_id
    ),

    INDEX idx_participaciones_zona_categoria (
        zona_id,
        categoria_id
    ),


    /* INTEGRIDAD DEL PARTIDO */

    CONSTRAINT fk_participaciones_partido
        FOREIGN KEY (
            partido_id,
            categoria_id,
            jornada_id
        )
        REFERENCES partidos (
            id,
            categoria_id,
            jornada_id
        )
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,


    /* INTEGRIDAD DE LA INSCRIPCION */

    CONSTRAINT fk_participaciones_inscripcion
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


    /* INTEGRIDAD DE LA ZONA */

    CONSTRAINT fk_participaciones_zona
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

)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_unicode_ci;