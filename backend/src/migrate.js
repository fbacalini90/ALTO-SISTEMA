const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const { APP_CONFIG } = require('./config/app.config');
const { pool } = require('./config/database');

const migracionRepository =
    require('./repositories/migracion.repository');

const DIRECTORIO_MIGRACIONES = path.resolve(
    __dirname,
    '../../database/migrations'
);

/* CONFIGURACION DE IDENTIDAD VISUAL */

const TABLAS_IDENTIDAD_VISUAL = Object.freeze([
    Object.freeze({
        tabla: 'identidad_visual_torneos',
        columnaId: 'torneo_id',
        tablaPadre: 'torneos',
        claveForanea: 'fk_identidad_visual_torneos_torneo',
        restriccionLogo: 'chk_identidad_visual_torneos_logo'
    }),
    Object.freeze({
        tabla: 'identidad_visual_ediciones',
        columnaId: 'edicion_id',
        tablaPadre: 'ediciones',
        claveForanea: 'fk_identidad_visual_ediciones_edicion',
        restriccionLogo: 'chk_identidad_visual_ediciones_logo'
    }),
    Object.freeze({
        tabla: 'identidad_visual_categorias',
        columnaId: 'categoria_id',
        tablaPadre: 'categorias',
        claveForanea: 'fk_identidad_visual_categorias_categoria',
        restriccionLogo: 'chk_identidad_visual_categorias_logo'
    })
]);

const CAMPOS_COLORES = Object.freeze([
    'color_principal',
    'color_secundario',
    'color_acento',
    'color_fondo',
    'color_texto'
]);

/* CARGA DE MIGRACIONES */

async function cargarMigraciones() {
    const archivos = await fs.readdir(
        DIRECTORIO_MIGRACIONES
    );

    const migraciones = [];

    for (const archivo of archivos) {
        if (!archivo.toLowerCase().endsWith('.sql')) {
            continue;
        }

        const coincidencia = archivo.match(
            /^(\d{3,})_[a-z0-9_]+\.sql$/
        );

        if (!coincidencia) {
            throw new Error(
                `Nombre de migración inválido: ${archivo}`
            );
        }

        const version = Number(coincidencia[1]);

        if (
            !Number.isSafeInteger(version) ||
            version < 1 ||
            version > 4294967295
        ) {
            throw new Error(
                `Versión de migración inválida: ${archivo}`
            );
        }

        const ruta = path.join(
            DIRECTORIO_MIGRACIONES,
            archivo
        );

        const contenido = (
            await fs.readFile(ruta, 'utf8')
        )
            .replace(/^\uFEFF/, '')
            .replace(/\r\n?/g, '\n');

        if (!contenido.trim()) {
            throw new Error(
                `Migración vacía: ${archivo}`
            );
        }

        const checksum = crypto
            .createHash('sha256')
            .update(contenido, 'utf8')
            .digest('hex');

        migraciones.push({
            version,
            archivo,
            contenido,
            checksum
        });
    }

    migraciones.sort(
        (a, b) => a.version - b.version
    );

    if (migraciones.length === 0) {
        throw new Error(
            'No se encontraron migraciones SQL.'
        );
    }

    for (let i = 0; i < migraciones.length; i++) {
        if (migraciones[i].version !== i + 1) {
            throw new Error(
                'Existen versiones duplicadas o faltantes.'
            );
        }
    }

    return migraciones;
}

/* VERIFICACION DEL HISTORIAL */

function verificarHistorial(migraciones, registradas) {
    for (let i = 0; i < registradas.length; i++) {
        const registrada = registradas[i];
        const migracion = migraciones[i];

        if (!migracion) {
            throw new Error(
                `Falta el archivo de la migración ${registrada.version}.`
            );
        }

        if (
            registrada.version !== migracion.version ||
            registrada.archivo !== migracion.archivo
        ) {
            throw new Error(
                'El historial de migraciones no coincide con los archivos.'
            );
        }

        if (registrada.checksum !== migracion.checksum) {
            throw new Error(
                `La migración ${registrada.archivo} fue modificada.`
            );
        }

        if (registrada.estado !== 'APLICADA') {
            throw new Error(
                `La migración ${registrada.archivo} quedó incompleta. Se requiere revisión manual.`
            );
        }
    }
}

/* VERIFICACION ESTRUCTURAL DE USUARIOS */

async function verificarTablaUsuarios(conexion) {
    const [tablas] = await conexion.query(`
        SELECT
            ENGINE AS motor,
            TABLE_COLLATION AS collation
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'usuarios'
    `);

    if (
        tablas.length !== 1 ||
        tablas[0].motor !== 'InnoDB' ||
        tablas[0].collation !== 'utf8mb4_unicode_ci'
    ) {
        throw new Error(
            'La configuración de la tabla usuarios es incompatible.'
        );
    }

    const [columnas] = await conexion.query(
        'SHOW FULL COLUMNS FROM usuarios'
    );

    const campos = new Map(
        columnas.map(
            (columna) => [columna.Field, columna]
        )
    );

    const id = campos.get('id');
    const usuario = campos.get('usuario');
    const passwordHash = campos.get('password_hash');
    const activo = campos.get('activo');
    const fechaCreacion = campos.get('fecha_creacion');

    const estructuraCorrecta =
        columnas.length === 5 &&

        id?.Type === 'int' &&
        id?.Null === 'NO' &&
        id?.Extra.includes('auto_increment') &&

        usuario?.Type === 'varchar(50)' &&
        usuario?.Null === 'NO' &&
        usuario?.Collation === 'utf8mb4_unicode_ci' &&

        passwordHash?.Type === 'varchar(255)' &&
        passwordHash?.Null === 'NO' &&
        passwordHash?.Collation === 'utf8mb4_unicode_ci' &&

        activo?.Type === 'tinyint(1)' &&
        activo?.Null === 'NO' &&
        String(activo?.Default) === '1' &&

        fechaCreacion?.Type === 'timestamp' &&
        fechaCreacion?.Null === 'YES' &&
        /^current_timestamp(?:\(\))?$/i.test(
            String(fechaCreacion?.Default)
        );

    if (!estructuraCorrecta) {
        throw new Error(
            'La estructura de la tabla usuarios no coincide con la migración 001.'
        );
    }

    const [indices] = await conexion.query(
        'SHOW INDEX FROM usuarios'
    );

    const primaria = indices.filter(
        (indice) => indice.Key_name === 'PRIMARY'
    );

    const indiceUsuario = indices.filter(
        (indice) => indice.Key_name === 'usuario'
    );

    if (
        primaria.length !== 1 ||
        primaria[0].Column_name !== 'id' ||
        indiceUsuario.length !== 1 ||
        indiceUsuario[0].Column_name !== 'usuario' ||
        Number(indiceUsuario[0].Non_unique) !== 0 ||
        indiceUsuario[0].Sub_part !== null
    ) {
        throw new Error(
            'Los índices de la tabla usuarios son incompatibles.'
        );
    }
}

/* VERIFICACION ESTRUCTURAL DE TORNEOS */

async function verificarTablaTorneos(conexion) {
    const [tablas] = await conexion.query(`
        SELECT
            ENGINE AS motor,
            TABLE_COLLATION AS collation
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'torneos'
    `);

    if (
        tablas.length !== 1 ||
        tablas[0].motor !== 'InnoDB' ||
        tablas[0].collation !== 'utf8mb4_unicode_ci'
    ) {
        throw new Error(
            'La configuración de la tabla torneos es incompatible.'
        );
    }

    const [columnas] = await conexion.query(
        'SHOW FULL COLUMNS FROM torneos'
    );

    const campos = new Map(
        columnas.map(
            (columna) => [columna.Field, columna]
        )
    );

    const id = campos.get('id');
    const nombre = campos.get('nombre');
    const descripcion = campos.get('descripcion');
    const estado = campos.get('estado');
    const fechaCreacion = campos.get('fecha_creacion');
    const fechaActualizacion =
        campos.get('fecha_actualizacion');

    const estructuraCorrecta =
        columnas.length === 6 &&

        id?.Type === 'int' &&
        id?.Null === 'NO' &&
        id?.Extra.includes('auto_increment') &&

        nombre?.Type === 'varchar(100)' &&
        nombre?.Null === 'NO' &&
        nombre?.Collation === 'utf8mb4_unicode_ci' &&

        descripcion?.Type === 'varchar(500)' &&
        descripcion?.Null === 'YES' &&
        descripcion?.Default === null &&
        descripcion?.Collation === 'utf8mb4_unicode_ci' &&

        estado?.Type === "enum('ACTIVO','ARCHIVADO')" &&
        estado?.Null === 'NO' &&
        estado?.Default === 'ACTIVO' &&
        estado?.Collation === 'utf8mb4_unicode_ci' &&

        fechaCreacion?.Type === 'timestamp' &&
        fechaCreacion?.Null === 'NO' &&
        /^current_timestamp(?:\(\))?$/i.test(
            String(fechaCreacion?.Default)
        ) &&
        !/on update/i.test(
            String(fechaCreacion?.Extra)
        ) &&

        fechaActualizacion?.Type === 'timestamp' &&
        fechaActualizacion?.Null === 'NO' &&
        /^current_timestamp(?:\(\))?$/i.test(
            String(fechaActualizacion?.Default)
        ) &&
        /on update current_timestamp(?:\(\))?/i.test(
            String(fechaActualizacion?.Extra)
        );

    if (!estructuraCorrecta) {
        throw new Error(
            'La estructura de la tabla torneos no coincide con la migración 002.'
        );
    }

    const [indices] = await conexion.query(
        'SHOW INDEX FROM torneos'
    );

    const primaria = indices.filter(
        (indice) => indice.Key_name === 'PRIMARY'
    );

    const indiceNombre = indices.filter(
        (indice) =>
            indice.Key_name === 'uq_torneos_nombre'
    );

    const indiceEstado = indices.filter(
        (indice) =>
            indice.Key_name === 'idx_torneos_estado'
    );

    const indicesCorrectos =
        primaria.length === 1 &&
        primaria[0].Column_name === 'id' &&
        Number(primaria[0].Non_unique) === 0 &&

        indiceNombre.length === 1 &&
        indiceNombre[0].Column_name === 'nombre' &&
        Number(indiceNombre[0].Non_unique) === 0 &&
        indiceNombre[0].Sub_part === null &&

        indiceEstado.length === 1 &&
        indiceEstado[0].Column_name === 'estado' &&
        Number(indiceEstado[0].Non_unique) === 1 &&
        indiceEstado[0].Sub_part === null;

    if (!indicesCorrectos) {
        throw new Error(
            'Los índices de la tabla torneos son incompatibles.'
        );
    }
}

/* VERIFICACION ESTRUCTURAL DE EDICIONES */

async function verificarTablaEdiciones(conexion) {
    const [tablas] = await conexion.query(`
        SELECT
            ENGINE AS motor,
            TABLE_COLLATION AS collation
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'ediciones'
    `);

    if (
        tablas.length !== 1 ||
        tablas[0].motor !== 'InnoDB' ||
        tablas[0].collation !== 'utf8mb4_unicode_ci'
    ) {
        throw new Error(
            'La configuración de la tabla ediciones es incompatible.'
        );
    }

    const [columnas] = await conexion.query(
        'SHOW FULL COLUMNS FROM ediciones'
    );

    const campos = new Map(
        columnas.map(
            (columna) => [columna.Field, columna]
        )
    );

    const id = campos.get('id');
    const torneoId = campos.get('torneo_id');
    const nombre = campos.get('nombre');
    const descripcion = campos.get('descripcion');
    const fechaInicio = campos.get('fecha_inicio');
    const fechaFinalizacion = campos.get('fecha_finalizacion');
    const estado = campos.get('estado');
    const fechaCreacion = campos.get('fecha_creacion');
    const fechaActualizacion = campos.get('fecha_actualizacion');

    const estructuraCorrecta =
        columnas.length === 9 &&

        id?.Type === 'int' &&
        id?.Null === 'NO' &&
        id?.Extra.includes('auto_increment') &&

        torneoId?.Type === 'int' &&
        torneoId?.Null === 'NO' &&
        torneoId?.Default === null &&

        nombre?.Type === 'varchar(100)' &&
        nombre?.Null === 'NO' &&
        nombre?.Collation === 'utf8mb4_unicode_ci' &&

        descripcion?.Type === 'varchar(500)' &&
        descripcion?.Null === 'YES' &&
        descripcion?.Default === null &&
        descripcion?.Collation === 'utf8mb4_unicode_ci' &&

        fechaInicio?.Type === 'date' &&
        fechaInicio?.Null === 'YES' &&
        fechaInicio?.Default === null &&

        fechaFinalizacion?.Type === 'date' &&
        fechaFinalizacion?.Null === 'YES' &&
        fechaFinalizacion?.Default === null &&

        estado?.Type === "enum('PLANIFICADA','EN_CURSO','FINALIZADA')" &&
        estado?.Null === 'NO' &&
        estado?.Default === 'PLANIFICADA' &&
        estado?.Collation === 'utf8mb4_unicode_ci' &&

        fechaCreacion?.Type === 'timestamp' &&
        fechaCreacion?.Null === 'NO' &&
        /^current_timestamp(?:\(\))?$/i.test(
            String(fechaCreacion?.Default)
        ) &&
        !/on update/i.test(String(fechaCreacion?.Extra)) &&

        fechaActualizacion?.Type === 'timestamp' &&
        fechaActualizacion?.Null === 'NO' &&
        /^current_timestamp(?:\(\))?$/i.test(
            String(fechaActualizacion?.Default)
        ) &&
        /on update current_timestamp(?:\(\))?/i.test(
            String(fechaActualizacion?.Extra)
        );

    if (!estructuraCorrecta) {
        throw new Error(
            'La estructura de la tabla ediciones no coincide con la migración 003.'
        );
    }

    const [indices] = await conexion.query(
        'SHOW INDEX FROM ediciones'
    );

    function coincideIndice(clave, columnasEsperadas, noUnico) {
        const filas = indices.filter(
            (indice) => indice.Key_name === clave
        ).sort(
            (a, b) =>
                Number(a.Seq_in_index) -
                Number(b.Seq_in_index)
        );

        return (
            filas.length === columnasEsperadas.length &&
            filas.every(
                (fila, i) =>
                    fila.Column_name === columnasEsperadas[i] &&
                    Number(fila.Seq_in_index) === i + 1 &&
                    Number(fila.Non_unique) === noUnico &&
                    fila.Sub_part === null
            )
        );
    }

    if (
        !coincideIndice('PRIMARY', ['id'], 0) ||
        !coincideIndice(
            'uq_ediciones_torneo_nombre',
            ['torneo_id', 'nombre'],
            0
        ) ||
        !coincideIndice(
            'idx_ediciones_torneo_estado',
            ['torneo_id', 'estado'],
            1
        )
    ) {
        throw new Error(
            'Los índices de la tabla ediciones son incompatibles.'
        );
    }

    const [referencias] = await conexion.query(`
        SELECT
            k.COLUMN_NAME AS columna,
            k.REFERENCED_TABLE_SCHEMA AS esquema_referenciado,
            k.TABLE_SCHEMA AS esquema_local,
            k.REFERENCED_TABLE_NAME AS tabla_referenciada,
            k.REFERENCED_COLUMN_NAME AS columna_referenciada,
            k.ORDINAL_POSITION AS posicion,
            r.DELETE_RULE AS regla_eliminacion,
            r.UPDATE_RULE AS regla_actualizacion
        FROM information_schema.KEY_COLUMN_USAGE AS k
        INNER JOIN information_schema.REFERENTIAL_CONSTRAINTS AS r
            ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA
           AND r.TABLE_NAME = k.TABLE_NAME
           AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
        WHERE k.TABLE_SCHEMA = DATABASE()
          AND k.TABLE_NAME = 'ediciones'
          AND k.CONSTRAINT_NAME = 'fk_ediciones_torneo'
    `);

    const referencia = referencias[0];

    if (
        referencias.length !== 1 ||
        referencia.columna !== 'torneo_id' ||
        referencia.esquema_referenciado !== referencia.esquema_local ||
        referencia.tabla_referenciada !== 'torneos' ||
        referencia.columna_referenciada !== 'id' ||
        Number(referencia.posicion) !== 1 ||
        referencia.regla_eliminacion !== 'RESTRICT' ||
        referencia.regla_actualizacion !== 'RESTRICT'
    ) {
        throw new Error(
            'La clave foránea de ediciones no coincide con la migración 003.'
        );
    }

    const [restricciones] = await conexion.query(`
        SELECT
            t.ENFORCED AS aplicada,
            c.CHECK_CLAUSE AS expresion
        FROM information_schema.TABLE_CONSTRAINTS AS t
        INNER JOIN information_schema.CHECK_CONSTRAINTS AS c
            ON c.CONSTRAINT_SCHEMA = t.CONSTRAINT_SCHEMA
           AND c.CONSTRAINT_NAME = t.CONSTRAINT_NAME
        WHERE t.TABLE_SCHEMA = DATABASE()
          AND t.TABLE_NAME = 'ediciones'
          AND t.CONSTRAINT_TYPE = 'CHECK'
          AND t.CONSTRAINT_NAME = 'chk_ediciones_fechas'
    `);

    /*
     * MySQL puede agregar paréntesis, espacios y comillas
     * de identificador al representar esta expresión,
     * que solo contiene disyunciones.
     */

    const normalizarExpresion = (expresion) =>
        String(expresion)
            .toLowerCase()
            .replace(/[\s`()]/g, '');

    const expresionEsperada = normalizarExpresion(
        'fecha_inicio IS NULL OR fecha_finalizacion IS NULL OR fecha_finalizacion >= fecha_inicio'
    );

    if (
        restricciones.length !== 1 ||
        restricciones[0].aplicada !== 'YES' ||
        normalizarExpresion(
            restricciones[0].expresion
        ) !== expresionEsperada
    ) {
        throw new Error(
            'La restricción de fechas de ediciones es incompatible.'
        );
    }
}

/* VERIFICACION ESTRUCTURAL DE CATEGORIAS */

async function verificarTablaCategorias(conexion) {
    const [tablas] = await conexion.query(`
        SELECT
            ENGINE AS motor,
            TABLE_COLLATION AS collation
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'categorias'
    `);

    if (
        tablas.length !== 1 ||
        tablas[0].motor !== 'InnoDB' ||
        tablas[0].collation !== 'utf8mb4_unicode_ci'
    ) {
        throw new Error(
            'La configuración de la tabla categorias es incompatible.'
        );
    }

    const [columnas] = await conexion.query(
        'SHOW FULL COLUMNS FROM categorias'
    );

    const campos = new Map(
        columnas.map(
            (columna) => [columna.Field, columna]
        )
    );

    const id = campos.get('id');
    const edicionId = campos.get('edicion_id');
    const nombre = campos.get('nombre');
    const descripcion = campos.get('descripcion');
    const estado = campos.get('estado');
    const fechaCreacion = campos.get('fecha_creacion');
    const fechaActualizacion = campos.get('fecha_actualizacion');

    const estructuraCorrecta =
        columnas.length === 7 &&

        id?.Type === 'int' &&
        id?.Null === 'NO' &&
        id?.Extra.includes('auto_increment') &&

        edicionId?.Type === 'int' &&
        edicionId?.Null === 'NO' &&
        edicionId?.Default === null &&

        nombre?.Type === 'varchar(100)' &&
        nombre?.Null === 'NO' &&
        nombre?.Collation === 'utf8mb4_unicode_ci' &&

        descripcion?.Type === 'varchar(500)' &&
        descripcion?.Null === 'YES' &&
        descripcion?.Default === null &&
        descripcion?.Collation === 'utf8mb4_unicode_ci' &&

        estado?.Type === "enum('ACTIVA','ARCHIVADA')" &&
        estado?.Null === 'NO' &&
        estado?.Default === 'ACTIVA' &&
        estado?.Collation === 'utf8mb4_unicode_ci' &&

        fechaCreacion?.Type === 'timestamp' &&
        fechaCreacion?.Null === 'NO' &&
        /^current_timestamp(?:\(\))?$/i.test(
            String(fechaCreacion?.Default)
        ) &&
        !/on update/i.test(String(fechaCreacion?.Extra)) &&

        fechaActualizacion?.Type === 'timestamp' &&
        fechaActualizacion?.Null === 'NO' &&
        /^current_timestamp(?:\(\))?$/i.test(
            String(fechaActualizacion?.Default)
        ) &&
        /on update current_timestamp(?:\(\))?/i.test(
            String(fechaActualizacion?.Extra)
        );

    if (!estructuraCorrecta) {
        throw new Error(
            'La estructura de la tabla categorias no coincide con la migración 004.'
        );
    }

    const [indices] = await conexion.query(
        'SHOW INDEX FROM categorias'
    );

    function coincideIndice(clave, columnasEsperadas, noUnico) {
        const filas = indices.filter(
            (indice) => indice.Key_name === clave
        ).sort(
            (a, b) =>
                Number(a.Seq_in_index) -
                Number(b.Seq_in_index)
        );

        return (
            filas.length === columnasEsperadas.length &&
            filas.every(
                (fila, i) =>
                    fila.Column_name === columnasEsperadas[i] &&
                    Number(fila.Seq_in_index) === i + 1 &&
                    Number(fila.Non_unique) === noUnico &&
                    fila.Sub_part === null
            )
        );
    }

    if (
        !coincideIndice('PRIMARY', ['id'], 0) ||
        !coincideIndice(
            'uq_categorias_edicion_nombre',
            ['edicion_id', 'nombre'],
            0
        ) ||
        !coincideIndice(
            'idx_categorias_edicion_estado',
            ['edicion_id', 'estado'],
            1
        )
    ) {
        throw new Error(
            'Los índices de la tabla categorias son incompatibles.'
        );
    }

    const [referencias] = await conexion.query(`
        SELECT
            k.COLUMN_NAME AS columna,
            k.REFERENCED_TABLE_SCHEMA AS esquema_referenciado,
            k.TABLE_SCHEMA AS esquema_local,
            k.REFERENCED_TABLE_NAME AS tabla_referenciada,
            k.REFERENCED_COLUMN_NAME AS columna_referenciada,
            k.ORDINAL_POSITION AS posicion,
            r.DELETE_RULE AS regla_eliminacion,
            r.UPDATE_RULE AS regla_actualizacion
        FROM information_schema.KEY_COLUMN_USAGE AS k
        INNER JOIN information_schema.REFERENTIAL_CONSTRAINTS AS r
            ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA
           AND r.TABLE_NAME = k.TABLE_NAME
           AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
        WHERE k.TABLE_SCHEMA = DATABASE()
          AND k.TABLE_NAME = 'categorias'
          AND k.CONSTRAINT_NAME = 'fk_categorias_edicion'
    `);

    const referencia = referencias[0];

    if (
        referencias.length !== 1 ||
        referencia.columna !== 'edicion_id' ||
        referencia.esquema_referenciado !== referencia.esquema_local ||
        referencia.tabla_referenciada !== 'ediciones' ||
        referencia.columna_referenciada !== 'id' ||
        Number(referencia.posicion) !== 1 ||
        referencia.regla_eliminacion !== 'RESTRICT' ||
        referencia.regla_actualizacion !== 'RESTRICT'
    ) {
        throw new Error(
            'La clave foránea de categorias no coincide con la migración 004.'
        );
    }
}

/* NORMALIZACION DE LA RESTRICCION DE LOGOTIPOS */

/*
 * Estructura lógica esperada:
 *
 * A: logo_datos IS NULL
 * B: logo_mime IS NULL
 * C: logo_datos IS NOT NULL
 * D: logo_mime IS NOT NULL
 * E: MIME admitido
 * F: longitud entre 1 y 2097152 bytes
 *
 * (A AND B) OR (C AND D AND E AND F)
 *
 * HU-007:
 * MySQL 8.0.45 puede representar los literales MIME
 * mediante prefijos de codificación y comillas escapadas.
 *
 * Las comillas deben normalizarse antes de eliminar
 * los prefijos de codificación.
 *
 * Se conservan las agrupaciones lógicas.
 */

function normalizarRestriccionLogo(expresion) {
    let texto = String(expresion)
        .toLowerCase()
        .replace(/\\'/g, "'")
        .replace(/`/g, '')
        .replace(
            /\b_(?:utf8mb4|utf8mb3|utf8|latin1|ascii)(?=')/g,
            ''
        )
        .replace(/\s+/g, '')
        .replace(/octet_length\(/g, 'length(');

    const equivalencias = [
        ['logo_datosisnotnull', 'C'],
        ['logo_mimeisnotnull', 'D'],
        ['logo_datosisnull', 'A'],
        ['logo_mimeisnull', 'B'],
        [
            "logo_mimein('image/png','image/jpeg','image/webp')",
            'E'
        ],
        [
            'length(logo_datos)between1and2097152',
            'F'
        ]
    ];

    for (const [original, sustituto] of equivalencias) {
        texto = texto.replaceAll(original, sustituto);
    }

    const tokens =
        texto.match(/and|or|[A-F()]/g) || [];

    if (tokens.join('') !== texto) {
        return null;
    }

    let posicion = 0;

    function combinar(operador, izquierda, derecha) {
        const argumentosIzquierda =
            Array.isArray(izquierda) &&
            izquierda[0] === operador
                ? izquierda.slice(1)
                : [izquierda];

        const argumentosDerecha =
            Array.isArray(derecha) &&
            derecha[0] === operador
                ? derecha.slice(1)
                : [derecha];

        return [
            operador,
            ...argumentosIzquierda,
            ...argumentosDerecha
        ];
    }

    function leerPrimario() {
        const token = tokens[posicion];

        if (token === '(') {
            posicion++;

            const resultado = leerDisyuncion();

            if (tokens[posicion] !== ')') {
                throw new Error(
                    'Paréntesis incompatible.'
                );
            }

            posicion++;

            return resultado;
        }

        if (
            typeof token === 'string' &&
            /^[A-F]$/.test(token)
        ) {
            posicion++;

            return token;
        }

        throw new Error(
            'Expresión de logotipo incompatible.'
        );
    }

    function leerConjuncion() {
        let resultado = leerPrimario();

        while (tokens[posicion] === 'and') {
            posicion++;

            resultado = combinar(
                'AND',
                resultado,
                leerPrimario()
            );
        }

        return resultado;
    }

    function leerDisyuncion() {
        let resultado = leerConjuncion();

        while (tokens[posicion] === 'or') {
            posicion++;

            resultado = combinar(
                'OR',
                resultado,
                leerConjuncion()
            );
        }

        return resultado;
    }

    try {
        const resultado = leerDisyuncion();

        if (posicion !== tokens.length) {
            return null;
        }

        return JSON.stringify(resultado);

    } catch {
        return null;
    }
}

/* VERIFICACION ESTRUCTURAL DE IDENTIDAD VISUAL */

async function verificarTablaIdentidadVisual(
    conexion,
    configuracion
) {
    const {
        tabla,
        columnaId,
        tablaPadre,
        claveForanea,
        restriccionLogo
    } = configuracion;

    /*
     * Los identificadores SQL proceden exclusivamente
     * de TABLAS_IDENTIDAD_VISUAL.
     */

    const [tablas] = await conexion.execute(`
        SELECT
            ENGINE AS motor,
            TABLE_COLLATION AS collation,
            TABLE_TYPE AS tipo
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = ?
    `, [tabla]);

    if (
        tablas.length !== 1 ||
        tablas[0].tipo !== 'BASE TABLE' ||
        tablas[0].motor !== 'InnoDB' ||
        tablas[0].collation !== 'utf8mb4_unicode_ci'
    ) {
        throw new Error(
            `La configuración de la tabla ${tabla} es incompatible.`
        );
    }

    const [columnas] = await conexion.query(
        `SHOW FULL COLUMNS FROM \`${tabla}\``
    );

    const campos = new Map(
        columnas.map(
            (columna) => [columna.Field, columna]
        )
    );

    const id = campos.get(columnaId);
    const logoDatos = campos.get('logo_datos');
    const logoMime = campos.get('logo_mime');
    const fechaCreacion = campos.get('fecha_creacion');
    const fechaActualizacion =
        campos.get('fecha_actualizacion');

    const coloresCorrectos = CAMPOS_COLORES.every(
        (nombreCampo) => {
            const campo = campos.get(nombreCampo);

            return (
                campo?.Type === 'char(7)' &&
                campo?.Null === 'YES' &&
                campo?.Default === null &&
                campo?.Collation === 'utf8mb4_unicode_ci' &&
                campo?.Extra === ''
            );
        }
    );

    const estructuraCorrecta =
        columnas.length === 10 &&

        id?.Type === 'int' &&
        id?.Null === 'NO' &&
        id?.Default === null &&
        id?.Extra === '' &&
        id?.Key === 'PRI' &&

        coloresCorrectos &&

        logoDatos?.Type === 'mediumblob' &&
        logoDatos?.Null === 'YES' &&
        logoDatos?.Default === null &&
        logoDatos?.Collation === null &&
        logoDatos?.Extra === '' &&

        logoMime?.Type === 'varchar(50)' &&
        logoMime?.Null === 'YES' &&
        logoMime?.Default === null &&
        logoMime?.Collation === 'utf8mb4_unicode_ci' &&
        logoMime?.Extra === '' &&

        fechaCreacion?.Type === 'timestamp' &&
        fechaCreacion?.Null === 'NO' &&
        /^current_timestamp(?:\(\))?$/i.test(
            String(fechaCreacion?.Default)
        ) &&
        !/on update/i.test(
            String(fechaCreacion?.Extra)
        ) &&

        fechaActualizacion?.Type === 'timestamp' &&
        fechaActualizacion?.Null === 'NO' &&
        /^current_timestamp(?:\(\))?$/i.test(
            String(fechaActualizacion?.Default)
        ) &&
        /on update current_timestamp(?:\(\))?/i.test(
            String(fechaActualizacion?.Extra)
        );

    if (!estructuraCorrecta) {
        throw new Error(
            `La estructura de ${tabla} no coincide con la migración 005.`
        );
    }

    /* CLAVE PRIMARIA */

    const [indices] = await conexion.query(
        `SHOW INDEX FROM \`${tabla}\``
    );

    const primaria = indices.filter(
        (indice) => indice.Key_name === 'PRIMARY'
    );

    if (
        primaria.length !== 1 ||
        primaria[0].Column_name !== columnaId ||
        Number(primaria[0].Seq_in_index) !== 1 ||
        Number(primaria[0].Non_unique) !== 0 ||
        primaria[0].Sub_part !== null
    ) {
        throw new Error(
            `La clave primaria de ${tabla} es incompatible.`
        );
    }

    /* CLAVE FORANEA */

    const [referencias] = await conexion.execute(`
        SELECT
            k.COLUMN_NAME AS columna,
            k.REFERENCED_TABLE_SCHEMA AS esquema_referenciado,
            k.TABLE_SCHEMA AS esquema_local,
            k.REFERENCED_TABLE_NAME AS tabla_referenciada,
            k.REFERENCED_COLUMN_NAME AS columna_referenciada,
            k.ORDINAL_POSITION AS posicion,
            r.DELETE_RULE AS regla_eliminacion,
            r.UPDATE_RULE AS regla_actualizacion
        FROM information_schema.KEY_COLUMN_USAGE AS k
        INNER JOIN information_schema.REFERENTIAL_CONSTRAINTS AS r
            ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA
           AND r.TABLE_NAME = k.TABLE_NAME
           AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
        WHERE k.TABLE_SCHEMA = DATABASE()
          AND k.TABLE_NAME = ?
          AND k.CONSTRAINT_NAME = ?
    `, [
        tabla,
        claveForanea
    ]);

    const referencia = referencias[0];

    if (
        referencias.length !== 1 ||
        referencia.columna !== columnaId ||
        referencia.esquema_referenciado !== referencia.esquema_local ||
        referencia.tabla_referenciada !== tablaPadre ||
        referencia.columna_referenciada !== 'id' ||
        Number(referencia.posicion) !== 1 ||
        referencia.regla_eliminacion !== 'CASCADE' ||
        referencia.regla_actualizacion !== 'RESTRICT'
    ) {
        throw new Error(
            `La clave foránea de ${tabla} no coincide con la migración 005.`
        );
    }

    /* RESTRICCION DE LOGOTIPOS */

    const [restricciones] = await conexion.execute(`
        SELECT
            t.ENFORCED AS aplicada,
            c.CHECK_CLAUSE AS expresion
        FROM information_schema.TABLE_CONSTRAINTS AS t
        INNER JOIN information_schema.CHECK_CONSTRAINTS AS c
            ON c.CONSTRAINT_SCHEMA = t.CONSTRAINT_SCHEMA
           AND c.CONSTRAINT_NAME = t.CONSTRAINT_NAME
        WHERE t.TABLE_SCHEMA = DATABASE()
          AND t.TABLE_NAME = ?
          AND t.CONSTRAINT_TYPE = 'CHECK'
          AND t.CONSTRAINT_NAME = ?
    `, [
        tabla,
        restriccionLogo
    ]);

    const expresionEsperada = JSON.stringify([
        'OR',
        ['AND', 'A', 'B'],
        ['AND', 'C', 'D', 'E', 'F']
    ]);

    if (
        restricciones.length !== 1 ||
        restricciones[0].aplicada !== 'YES' ||
        normalizarRestriccionLogo(
            restricciones[0].expresion
        ) !== expresionEsperada
    ) {
        throw new Error(
            `La restricción de logotipos de ${tabla} es incompatible.`
        );
    }

    console.log(`VERIFICADA: ${tabla}`);
}

/* VERIFICACION INTEGRAL DE MIGRACION 005 */

async function verificarIdentidadVisual(conexion) {
    for (const configuracion of TABLAS_IDENTIDAD_VISUAL) {
        await verificarTablaIdentidadVisual(
            conexion,
            configuracion
        );
    }
}

/* PREPARACION DE SENTENCIAS DE MIGRACION 005 */

/*
 * La migración 005 contiene exclusivamente tres
 * sentencias CREATE TABLE y comentarios de línea.
 *
 * Esta separación no constituye un analizador SQL
 * genérico y se limita a la migración 005.
 */

function prepararSentenciasIdentidadVisual(migracion) {
    const contenidoSinComentarios =
        migracion.contenido.replace(
            /^[ \t]*--.*$/gm,
            ''
        );

    const sentencias = contenidoSinComentarios
        .split(';')
        .map((sentencia) => sentencia.trim())
        .filter(Boolean);

    if (
        sentencias.length !==
        TABLAS_IDENTIDAD_VISUAL.length
    ) {
        throw new Error(
            'La migración 005 debe contener exactamente tres sentencias CREATE TABLE.'
        );
    }

    const preparadas = [];

    for (
        let i = 0;
        i < TABLAS_IDENTIDAD_VISUAL.length;
        i++
    ) {
        const configuracion =
            TABLAS_IDENTIDAD_VISUAL[i];

        const sentencia = sentencias[i];

        const coincidencia = sentencia.match(
            /^CREATE\s+TABLE\s+`?([a-z0-9_]+)`?\s*\(/i
        );

        if (
            !coincidencia ||
            coincidencia[1] !== configuracion.tabla
        ) {
            throw new Error(
                `Sentencia inesperada en la migración 005. Se esperaba la creación de ${configuracion.tabla}.`
            );
        }

        preparadas.push({
            tabla: configuracion.tabla,
            sentencia
        });
    }

    return preparadas;
}

/* VERIFICACION PREVIA DE MIGRACION 005 */

async function verificarAusenciaDeIdentidadVisual(conexion) {
    const nombres = TABLAS_IDENTIDAD_VISUAL.map(
        (configuracion) => configuracion.tabla
    );

    const [existentes] = await conexion.execute(`
        SELECT
            TABLE_NAME AS tabla
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME IN (?, ?, ?)
        ORDER BY TABLE_NAME
    `, nombres);

    if (existentes.length > 0) {
        const listado = existentes.map(
            (fila) => fila.tabla
        ).join(', ');

        throw new Error(
            'La migración 005 figura como pendiente, pero existen objetos de identidad visual: ' +
            listado +
            '. Se requiere revisión manual antes de continuar.'
        );
    }
}

/* VERIFICACION ESTRUCTURAL DE MIGRACION 006 */

const TABLAS_EQUIPOS = Object.freeze([
    'equipos',
    'inscripciones_equipos'
]);

async function verificarTablaEquipos(conexion, tabla) {
    const esCatalogo = tabla === 'equipos';

    if (!TABLAS_EQUIPOS.includes(tabla)) {
        throw new Error('Tabla de equipos no reconocida.');
    }

    const [tablas] = await conexion.execute(`
        SELECT
            ENGINE AS motor,
            TABLE_COLLATION AS collation,
            TABLE_TYPE AS tipo
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = ?
    `, [tabla]);

    if (
        tablas.length !== 1 ||
        tablas[0].tipo !== 'BASE TABLE' ||
        tablas[0].motor !== 'InnoDB' ||
        tablas[0].collation !== 'utf8mb4_unicode_ci'
    ) {
        throw new Error(
            `La configuración de la tabla ${tabla} es incompatible.`
        );
    }

    const [columnas] = await conexion.query(
        `SHOW FULL COLUMNS FROM \`${tabla}\``
    );

    const campos = new Map(
        columnas.map((campo) => [campo.Field, campo])
    );

    const id = campos.get('id');
    const nombre = campos.get('nombre');
    const estado = campos.get('estado');
    const fechaCreacion = campos.get('fecha_creacion');
    const fechaActualizacion = campos.get('fecha_actualizacion');

    function esClaveForanea(nombreCampo) {
        const campo = campos.get(nombreCampo);

        return (
            campo?.Type === 'int' &&
            campo?.Null === 'NO' &&
            campo?.Default === null &&
            campo?.Extra === ''
        );
    }

    const estructuraCorrecta =
        columnas.length === (esCatalogo ? 5 : 6) &&

        id?.Type === 'int' &&
        id?.Null === 'NO' &&
        id?.Default === null &&
        id?.Extra === 'auto_increment' &&

        estado?.Type === (esCatalogo
            ? "enum('ACTIVO','ARCHIVADO')"
            : "enum('INSCRIPTO','RETIRADO')") &&
        estado?.Null === 'NO' &&
        estado?.Default === (esCatalogo ? 'ACTIVO' : 'INSCRIPTO') &&
        estado?.Collation === 'utf8mb4_unicode_ci' &&
        estado?.Extra === '' &&

        fechaCreacion?.Type === 'timestamp' &&
        fechaCreacion?.Null === 'NO' &&
        /^current_timestamp(?:\(\))?$/i.test(
            String(fechaCreacion?.Default)
        ) &&
        !/on update/i.test(String(fechaCreacion?.Extra)) &&

        fechaActualizacion?.Type === 'timestamp' &&
        fechaActualizacion?.Null === 'NO' &&
        /^current_timestamp(?:\(\))?$/i.test(
            String(fechaActualizacion?.Default)
        ) &&
        /on update current_timestamp(?:\(\))?/i.test(
            String(fechaActualizacion?.Extra)
        ) &&

        (esCatalogo
            ? nombre?.Type === 'varchar(100)' &&
              nombre?.Null === 'NO' &&
              nombre?.Default === null &&
              nombre?.Collation === 'utf8mb4_unicode_ci' &&
              nombre?.Extra === ''
            : esClaveForanea('equipo_id') &&
              esClaveForanea('categoria_id'));

    if (!estructuraCorrecta) {
        throw new Error(
            `La estructura de ${tabla} no coincide con la migración 006.`
        );
    }

    const [indices] = await conexion.query(
        `SHOW INDEX FROM \`${tabla}\``
    );

    function coincideIndice(clave, columnasEsperadas, noUnico) {
        const filas = indices.filter(
            (indice) => indice.Key_name === clave
        ).sort(
            (a, b) => Number(a.Seq_in_index) - Number(b.Seq_in_index)
        );

        return (
            filas.length === columnasEsperadas.length &&
            filas.every(
                (fila, i) =>
                    fila.Column_name === columnasEsperadas[i] &&
                    Number(fila.Seq_in_index) === i + 1 &&
                    Number(fila.Non_unique) === noUnico &&
                    fila.Sub_part === null
            )
        );
    }

    const indicesCorrectos =
        coincideIndice('PRIMARY', ['id'], 0) &&

        (esCatalogo
            ? coincideIndice('uq_equipos_nombre', ['nombre'], 0) &&
              coincideIndice('idx_equipos_estado', ['estado'], 1)
            : coincideIndice(
                'uq_inscripciones_equipos_equipo_categoria',
                ['equipo_id', 'categoria_id'],
                0
            ) && coincideIndice(
                'idx_inscripciones_equipos_categoria_estado',
                ['categoria_id', 'estado'],
                1
            ));

    if (!indicesCorrectos) {
        throw new Error(
            `Los índices de la tabla ${tabla} son incompatibles.`
        );
    }

    if (!esCatalogo) {
        const claves = [
            [
                'fk_inscripciones_equipos_equipo',
                'equipo_id',
                'equipos'
            ],
            [
                'fk_inscripciones_equipos_categoria',
                'categoria_id',
                'categorias'
            ]
        ];

        for (const [clave, columna, tablaPadre] of claves) {
            const [referencias] = await conexion.execute(`
                SELECT
                    k.COLUMN_NAME AS columna,
                    k.REFERENCED_TABLE_SCHEMA AS esquema_referenciado,
                    k.TABLE_SCHEMA AS esquema_local,
                    k.REFERENCED_TABLE_NAME AS tabla_referenciada,
                    k.REFERENCED_COLUMN_NAME AS columna_referenciada,
                    k.ORDINAL_POSITION AS posicion,
                    r.DELETE_RULE AS regla_eliminacion,
                    r.UPDATE_RULE AS regla_actualizacion
                FROM information_schema.KEY_COLUMN_USAGE AS k
                INNER JOIN information_schema.REFERENTIAL_CONSTRAINTS AS r
                    ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA
                   AND r.TABLE_NAME = k.TABLE_NAME
                   AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
                WHERE k.TABLE_SCHEMA = DATABASE()
                  AND k.TABLE_NAME = ?
                  AND k.CONSTRAINT_NAME = ?
            `, [tabla, clave]);

            const referencia = referencias[0];

            if (
                referencias.length !== 1 ||
                referencia.columna !== columna ||
                referencia.esquema_referenciado !== referencia.esquema_local ||
                referencia.tabla_referenciada !== tablaPadre ||
                referencia.columna_referenciada !== 'id' ||
                Number(referencia.posicion) !== 1 ||
                referencia.regla_eliminacion !== 'RESTRICT' ||
                referencia.regla_actualizacion !== 'RESTRICT'
            ) {
                throw new Error(
                    `La clave foránea ${clave} no coincide con la migración 006.`
                );
            }
        }
    }

    console.log(`VERIFICADA: ${tabla}`);
}

async function verificarEquipos(conexion) {
    for (const tabla of TABLAS_EQUIPOS) {
        await verificarTablaEquipos(conexion, tabla);
    }
}


/* PREPARACION Y VERIFICACION PREVIA DE MIGRACION 006 */

async function prepararSentenciasEquipos(conexion, migracion) {
    const sentencias = migracion.contenido
        .replace(/^[ \t]*--.*$/gm, '')
        .split(';')
        .map((sentencia) => sentencia.trim())
        .filter(Boolean);

    if (sentencias.length !== TABLAS_EQUIPOS.length) {
        throw new Error(
            'La migración 006 debe contener exactamente dos sentencias CREATE TABLE.'
        );
    }

    const preparadas = TABLAS_EQUIPOS.map((tabla, i) => {
        const sentencia = sentencias[i];

        const coincidencia = sentencia.match(
            /^CREATE\s+TABLE\s+`?([a-z0-9_]+)`?\s*\(/i
        );

        if (!coincidencia || coincidencia[1] !== tabla) {
            throw new Error(
                `Sentencia inesperada en la migración 006. Se esperaba la creación de ${tabla}.`
            );
        }

        return {
            tabla,
            sentencia
        };
    });

    const [existentes] = await conexion.execute(`
        SELECT
            TABLE_NAME AS tabla
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME IN (?, ?)
        ORDER BY TABLE_NAME
    `, TABLAS_EQUIPOS);

    if (existentes.length > 0) {
        throw new Error(
            'La migración 006 figura como pendiente, pero existen objetos: ' +
            existentes.map((fila) => fila.tabla).join(', ') +
            '. Se requiere revisión manual antes de continuar.'
        );
    }

    return preparadas;
}

/* VERIFICACION ESTRUCTURAL DE MIGRACION 007 */

const TABLAS_ZONAS = Object.freeze([
    'zonas',
    'asignaciones_zonas'
]);

async function verificarTablaZonas(conexion, tabla) {
    if (!TABLAS_ZONAS.includes(tabla)) {
        throw new Error('Tabla de zonas no reconocida.');
    }

    const esZona = tabla === 'zonas';

    const [tablas] = await conexion.execute(`
        SELECT
            ENGINE AS motor,
            TABLE_COLLATION AS collation,
            TABLE_TYPE AS tipo
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = ?
    `, [tabla]);

    if (
        tablas.length !== 1 ||
        tablas[0].tipo !== 'BASE TABLE' ||
        tablas[0].motor !== 'InnoDB' ||
        tablas[0].collation !== 'utf8mb4_unicode_ci'
    ) {
        throw new Error(
            `La configuración de ${tabla} es incompatible.`
        );
    }

    const [columnas] = await conexion.query(
        `SHOW FULL COLUMNS FROM \`${tabla}\``
    );

    const campos = new Map(
        columnas.map((campo) => [campo.Field, campo])
    );

    const id = campos.get('id');
    const nombre = campos.get('nombre');
    const fechaCreacion = campos.get('fecha_creacion');
    const fechaActualizacion = campos.get(
        'fecha_actualizacion'
    );

    function esClaveForanea(nombreCampo) {
        const campo = campos.get(nombreCampo);

        return (
            campo?.Type === 'int' &&
            campo?.Null === 'NO' &&
            campo?.Default === null &&
            campo?.Extra === ''
        );
    }

    const estructuraCorrecta =
        columnas.length === 5 &&

        esClaveForanea('categoria_id') &&

        fechaCreacion?.Type === 'timestamp' &&
        fechaCreacion?.Null === 'NO' &&
        /^current_timestamp(?:\(\))?$/i.test(
            String(fechaCreacion?.Default)
        ) &&
        !/on update/i.test(
            String(fechaCreacion?.Extra)
        ) &&

        fechaActualizacion?.Type === 'timestamp' &&
        fechaActualizacion?.Null === 'NO' &&
        /^current_timestamp(?:\(\))?$/i.test(
            String(fechaActualizacion?.Default)
        ) &&
        /on update current_timestamp(?:\(\))?/i.test(
            String(fechaActualizacion?.Extra)
        ) &&

        (esZona
            ? id?.Type === 'int' &&
              id?.Null === 'NO' &&
              id?.Default === null &&
              id?.Extra === 'auto_increment' &&
              nombre?.Type === 'varchar(100)' &&
              nombre?.Null === 'NO' &&
              nombre?.Default === null &&
              nombre?.Collation === 'utf8mb4_unicode_ci' &&
              nombre?.Extra === ''
            : esClaveForanea('equipo_id') &&
              esClaveForanea('zona_id'));

    if (!estructuraCorrecta) {
        throw new Error(
            `La estructura de ${tabla} no coincide ` +
            'con la migración 007.'
        );
    }

    const [indices] = await conexion.query(
        `SHOW INDEX FROM \`${tabla}\``
    );

    function coincideIndice(
        clave,
        columnasEsperadas,
        noUnico
    ) {
        const filas = indices.filter(
            (indice) => indice.Key_name === clave
        ).sort(
            (a, b) =>
                Number(a.Seq_in_index) -
                Number(b.Seq_in_index)
        );

        return (
            filas.length === columnasEsperadas.length &&
            filas.every(
                (fila, i) =>
                    fila.Column_name ===
                        columnasEsperadas[i] &&
                    Number(fila.Seq_in_index) === i + 1 &&
                    Number(fila.Non_unique) === noUnico &&
                    fila.Sub_part === null
            )
        );
    }

    const indicesCorrectos = esZona
        ? coincideIndice(
            'PRIMARY',
            ['id'],
            0
        ) && coincideIndice(
            'uq_zonas_categoria_nombre',
            ['categoria_id', 'nombre'],
            0
        ) && coincideIndice(
            'uq_zonas_id_categoria',
            ['id', 'categoria_id'],
            0
        )
        : coincideIndice(
            'PRIMARY',
            ['equipo_id', 'categoria_id'],
            0
        ) && coincideIndice(
            'idx_asignaciones_zonas_zona_categoria',
            ['zona_id', 'categoria_id'],
            1
        ) && coincideIndice(
            'idx_asignaciones_zonas_categoria',
            ['categoria_id'],
            1
        );

    if (!indicesCorrectos) {
        throw new Error(
            `Los índices de ${tabla} son incompatibles.`
        );
    }

    const claves = esZona
        ? [
            {
                nombre: 'fk_zonas_categoria',
                columnas: ['categoria_id'],
                tablaPadre: 'categorias',
                columnasPadre: ['id']
            }
        ]
        : [
            {
                nombre: 'fk_asignaciones_zonas_inscripcion',
                columnas: [
                    'equipo_id',
                    'categoria_id'
                ],
                tablaPadre: 'inscripciones_equipos',
                columnasPadre: [
                    'equipo_id',
                    'categoria_id'
                ]
            },
            {
                nombre: 'fk_asignaciones_zonas_zona',
                columnas: [
                    'zona_id',
                    'categoria_id'
                ],
                tablaPadre: 'zonas',
                columnasPadre: [
                    'id',
                    'categoria_id'
                ]
            }
        ];

    for (const clave of claves) {
        const [referencias] = await conexion.execute(`
            SELECT
                k.COLUMN_NAME AS columna,
                k.REFERENCED_TABLE_SCHEMA
                    AS esquema_referenciado,
                k.TABLE_SCHEMA AS esquema_local,
                k.REFERENCED_TABLE_NAME
                    AS tabla_referenciada,
                k.REFERENCED_COLUMN_NAME
                    AS columna_referenciada,
                k.ORDINAL_POSITION AS posicion,
                r.DELETE_RULE AS regla_eliminacion,
                r.UPDATE_RULE AS regla_actualizacion
            FROM information_schema.KEY_COLUMN_USAGE AS k
            INNER JOIN
                information_schema.REFERENTIAL_CONSTRAINTS AS r
                ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA
               AND r.TABLE_NAME = k.TABLE_NAME
               AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
            WHERE k.TABLE_SCHEMA = DATABASE()
              AND k.TABLE_NAME = ?
              AND k.CONSTRAINT_NAME = ?
            ORDER BY k.ORDINAL_POSITION
        `, [
            tabla,
            clave.nombre
        ]);

        const referenciaCorrecta =
            referencias.length === clave.columnas.length &&

            referencias.every(
                (referencia, i) =>
                    referencia.columna ===
                        clave.columnas[i] &&

                    referencia.esquema_referenciado ===
                        referencia.esquema_local &&

                    referencia.tabla_referenciada ===
                        clave.tablaPadre &&

                    referencia.columna_referenciada ===
                        clave.columnasPadre[i] &&

                    Number(referencia.posicion) === i + 1 &&

                    referencia.regla_eliminacion ===
                        'RESTRICT' &&

                    referencia.regla_actualizacion ===
                        'RESTRICT'
            );

        if (!referenciaCorrecta) {
            throw new Error(
                `La clave foránea ${clave.nombre} ` +
                'no coincide con la migración 007.'
            );
        }
    }

    console.log(`VERIFICADA: ${tabla}`);
}

async function verificarZonas(conexion) {
    for (const tabla of TABLAS_ZONAS) {
        await verificarTablaZonas(conexion, tabla);
    }
}


/* PREPARACION Y VERIFICACION PREVIA DE MIGRACION 007 */

async function prepararSentenciasZonas(
    conexion,
    migracion
) {
    const sentencias = migracion.contenido
        .replace(/^[ \t]*--.*$/gm, '')
        .split(';')
        .map((sentencia) => sentencia.trim())
        .filter(Boolean);

    if (sentencias.length !== TABLAS_ZONAS.length) {
        throw new Error(
            'La migración 007 debe contener ' +
            'exactamente dos sentencias CREATE TABLE.'
        );
    }

    const preparadas = TABLAS_ZONAS.map((tabla, i) => {
        const sentencia = sentencias[i];

        const coincidencia = sentencia.match(
            /^CREATE\s+TABLE\s+`?([a-z0-9_]+)`?\s*\(/i
        );

        if (
            !coincidencia ||
            coincidencia[1] !== tabla
        ) {
            throw new Error(
                'Sentencia inesperada en la migración 007. ' +
                `Se esperaba la creación de ${tabla}.`
            );
        }

        return {
            tabla,
            sentencia
        };
    });

    const [existentes] = await conexion.execute(`
        SELECT
            TABLE_NAME AS tabla
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME IN (?, ?)
        ORDER BY TABLE_NAME
    `, TABLAS_ZONAS);

    if (existentes.length > 0) {
        throw new Error(
            'La migración 007 figura como pendiente, ' +
            'pero existen objetos: ' +

            existentes.map(
                (fila) => fila.tabla
            ).join(', ') +

            '. Se requiere revisión manual antes de continuar.'
        );
    }

    return preparadas;
}

/* VERIFICACION ESTRUCTURAL DE MIGRACION 008 */

const TABLAS_FIXTURE = Object.freeze([
    'jornadas',
    'partidos',
    'participaciones_partidos'
]);

const ESTRUCTURA_FIXTURE = {
    jornadas: {
        enteros: ['id', 'categoria_id', 'numero'],
        indices: [
            ['PRIMARY', ['id'], 0],
            ['uq_jornadas_categoria_numero', ['categoria_id', 'numero'], 0],
            ['uq_jornadas_id_categoria', ['id', 'categoria_id'], 0]
        ],
        claves: [
            ['fk_jornadas_categoria', ['categoria_id'], 'categorias', ['id']]
        ]
    },
    partidos: {
        enteros: ['id', 'categoria_id', 'jornada_id'],
        enum: ['estado', "enum('NO_INICIADO','EN_JUEGO','FINALIZADO')", 'NO_INICIADO'],
        indices: [
            ['PRIMARY', ['id'], 0],
            ['uq_partidos_id_contexto', ['id', 'categoria_id', 'jornada_id'], 0],
            ['idx_partidos_jornada_categoria', ['jornada_id', 'categoria_id'], 1],
            ['idx_partidos_categoria_estado', ['categoria_id', 'estado'], 1]
        ],
        claves: [
            ['fk_partidos_jornada', ['jornada_id', 'categoria_id'], 'jornadas', ['id', 'categoria_id']]
        ]
    },
    participaciones_partidos: {
        enteros: ['partido_id', 'categoria_id', 'jornada_id', 'equipo_id', 'zona_id'],
        enum: ['condicion', "enum('LOCAL','VISITANTE')", null],
        indices: [
            ['PRIMARY', ['partido_id', 'condicion'], 0],
            ['uq_participaciones_jornada_equipo', ['categoria_id', 'jornada_id', 'equipo_id'], 0],
            ['idx_participaciones_partido_contexto', ['partido_id', 'categoria_id', 'jornada_id'], 1],
            ['idx_participaciones_equipo_categoria', ['equipo_id', 'categoria_id'], 1],
            ['idx_participaciones_zona_categoria', ['zona_id', 'categoria_id'], 1]
        ],
        claves: [
            ['fk_participaciones_partido', ['partido_id', 'categoria_id', 'jornada_id'], 'partidos', ['id', 'categoria_id', 'jornada_id']],
            ['fk_participaciones_inscripcion', ['equipo_id', 'categoria_id'], 'inscripciones_equipos', ['equipo_id', 'categoria_id']],
            ['fk_participaciones_zona', ['zona_id', 'categoria_id'], 'zonas', ['id', 'categoria_id']]
        ]
    }
};

async function verificarTablaFixture(conexion, tabla) {
    if (!TABLAS_FIXTURE.includes(tabla)) {
        throw new Error('Tabla de fixture no reconocida.');
    }

    const configuracion = ESTRUCTURA_FIXTURE[tabla];
    const [tablas] = await conexion.execute(`
        SELECT ENGINE AS motor, TABLE_COLLATION AS collation,
               TABLE_TYPE AS tipo
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?
    `, [tabla]);

    if (
        tablas.length !== 1 ||
        tablas[0].tipo !== 'BASE TABLE' ||
        tablas[0].motor !== 'InnoDB' ||
        tablas[0].collation !== 'utf8mb4_unicode_ci'
    ) {
        throw new Error(`La configuración de ${tabla} es incompatible.`);
    }

    const [columnas] = await conexion.query(`SHOW FULL COLUMNS FROM \`${tabla}\``);
    const campos = new Map(columnas.map(campo => [campo.Field, campo]));

    const enterosCorrectos = configuracion.enteros.every(nombre => {
        const campo = campos.get(nombre);
        return campo?.Type === 'int' && campo.Null === 'NO' &&
            campo.Default === null &&
            campo.Extra === (nombre === 'id' ? 'auto_increment' : '');
    });

    function esMarcaTemporal(nombre, actualizable) {
        const campo = campos.get(nombre);
        return campo?.Type === 'timestamp' && campo.Null === 'NO' &&
            /^current_timestamp(?:\(\))?$/i.test(String(campo.Default)) &&
            (actualizable
                ? /on update current_timestamp(?:\(\))?/i.test(campo.Extra)
                : !/on update/i.test(campo.Extra));
    }

    let enumCorrecto = true;
    if (configuracion.enum) {
        const [nombre, tipo, defecto] = configuracion.enum;
        const campo = campos.get(nombre);
        enumCorrecto = campo?.Type === tipo && campo.Null === 'NO' &&
            campo.Default === defecto && campo.Extra === '' &&
            campo.Collation === 'utf8mb4_unicode_ci';
    }

    if (
        columnas.length !== configuracion.enteros.length + 2 + Number(Boolean(configuracion.enum)) ||
        !enterosCorrectos || !enumCorrecto ||
        !esMarcaTemporal('fecha_creacion', false) ||
        !esMarcaTemporal('fecha_actualizacion', true)
    ) {
        throw new Error(`La estructura de ${tabla} no coincide con la migración 008.`);
    }

    const [indices] = await conexion.query(`SHOW INDEX FROM \`${tabla}\``);
    for (const [nombre, columnasEsperadas, noUnico] of configuracion.indices) {
        const filas = indices.filter(i => i.Key_name === nombre)
            .sort((a, b) => Number(a.Seq_in_index) - Number(b.Seq_in_index));
        if (filas.length !== columnasEsperadas.length || !filas.every((fila, i) =>
            fila.Column_name === columnasEsperadas[i] &&
            Number(fila.Seq_in_index) === i + 1 &&
            Number(fila.Non_unique) === noUnico && fila.Sub_part === null
        )) {
            throw new Error(`El índice ${tabla}.${nombre} es incompatible.`);
        }
    }

    const [referencias] = await conexion.execute(`
        SELECT k.CONSTRAINT_NAME AS clave, k.COLUMN_NAME AS columna,
               k.TABLE_SCHEMA AS esquema_local,
               k.REFERENCED_TABLE_SCHEMA AS esquema_referenciado,
               k.REFERENCED_TABLE_NAME AS tabla_referenciada,
               k.REFERENCED_COLUMN_NAME AS columna_referenciada,
               k.ORDINAL_POSITION AS posicion,
               r.DELETE_RULE AS regla_eliminacion,
               r.UPDATE_RULE AS regla_actualizacion
        FROM information_schema.KEY_COLUMN_USAGE AS k
        INNER JOIN information_schema.REFERENTIAL_CONSTRAINTS AS r
            ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA
           AND r.TABLE_NAME = k.TABLE_NAME
           AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
        WHERE k.TABLE_SCHEMA = DATABASE() AND k.TABLE_NAME = ?
        ORDER BY k.CONSTRAINT_NAME, k.ORDINAL_POSITION
    `, [tabla]);

    if (referencias.length !== configuracion.claves.reduce((total, clave) => total + clave[1].length, 0)) {
        throw new Error(`Cantidad de referencias incompatible en ${tabla}.`);
    }

    for (const [nombre, columnasLocales, tablaPadre, columnasPadre] of configuracion.claves) {
        const filas = referencias.filter(fila => fila.clave === nombre);
        if (filas.length !== columnasLocales.length || !filas.every((fila, i) =>
            fila.columna === columnasLocales[i] &&
            fila.esquema_local === fila.esquema_referenciado &&
            fila.tabla_referenciada === tablaPadre &&
            fila.columna_referenciada === columnasPadre[i] &&
            Number(fila.posicion) === i + 1 &&
            fila.regla_eliminacion === 'RESTRICT' &&
            fila.regla_actualizacion === 'RESTRICT'
        )) {
            throw new Error(`La clave foránea ${nombre} no coincide con la migración 008.`);
        }
    }

    if (tabla === 'jornadas') {
        const [restricciones] = await conexion.execute(`
            SELECT t.ENFORCED AS aplicada, c.CHECK_CLAUSE AS expresion
            FROM information_schema.TABLE_CONSTRAINTS AS t
            INNER JOIN information_schema.CHECK_CONSTRAINTS AS c
                ON c.CONSTRAINT_SCHEMA = t.CONSTRAINT_SCHEMA
               AND c.CONSTRAINT_NAME = t.CONSTRAINT_NAME
            WHERE t.TABLE_SCHEMA = DATABASE() AND t.TABLE_NAME = ?
              AND t.CONSTRAINT_TYPE = 'CHECK'
              AND t.CONSTRAINT_NAME = 'chk_jornadas_numero'
        `, [tabla]);

        if (restricciones.length !== 1 || restricciones[0].aplicada !== 'YES' ||
            String(restricciones[0].expresion).toLowerCase().replace(/[\s`()]/g, '') !== 'numero>0'
        ) {
            throw new Error('La restricción del número de jornada es incompatible.');
        }
    }

    console.log(`VERIFICADA: ${tabla}`);
}

async function verificarFixture(conexion) {
    for (const tabla of TABLAS_FIXTURE) {
        await verificarTablaFixture(conexion, tabla);
    }
}

/* PREPARACION Y VERIFICACION PREVIA DE MIGRACION 008 */

async function prepararSentenciasFixture(conexion, migracion) {
    // Separación específica para las tres sentencias CREATE TABLE de 008.
    if (/\/\*[!+]/.test(migracion.contenido)) {
        throw new Error('Comentarios ejecutables no admitidos en la migración 008.');
    }

    const sentencias = migracion.contenido
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/^[ \t]*--.*$/gm, '')
        .split(';')
        .map(sentencia => sentencia.trim())
        .filter(Boolean);

    if (sentencias.length !== TABLAS_FIXTURE.length) {
        throw new Error('La migración 008 debe contener exactamente tres sentencias CREATE TABLE.');
    }

    const preparadas = TABLAS_FIXTURE.map((tabla, i) => {
        const sentencia = sentencias[i];
        const coincidencia = sentencia.match(/^CREATE\s+TABLE\s+`?([a-z0-9_]+)`?\s*\(/i);
        if (!coincidencia || coincidencia[1] !== tabla) {
            throw new Error(`Sentencia inesperada en migración 008. Se esperaba ${tabla}.`);
        }
        return { tabla, sentencia };
    });

    const [existentes] = await conexion.execute(`
        SELECT TABLE_NAME AS tabla
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (?, ?, ?)
        ORDER BY TABLE_NAME
    `, TABLAS_FIXTURE);

    if (existentes.length > 0) {
        throw new Error('La migración 008 figura como pendiente, pero existen objetos: ' +
            existentes.map(fila => fila.tabla).join(', ') +
            '. Se requiere revisión manual antes de continuar.');
    }

    return preparadas;
}

/* REGISTRO DE VERIFICADORES */

const VERIFICADORES = new Map([
    [1, verificarTablaUsuarios],
    [2, verificarTablaTorneos],
    [3, verificarTablaEdiciones],
    [4, verificarTablaCategorias],
    [5, verificarIdentidadVisual],
    [6, verificarEquipos],
    [7, verificarZonas],
    [8, verificarFixture]
]);

/* VERIFICACION PREVENTIVA */

function verificarDisponibilidadDeVerificadores(migraciones) {
    for (const migracion of migraciones) {
        if (!VERIFICADORES.has(migracion.version)) {
            throw new Error(
                `La migración ${migracion.archivo} no tiene una verificación estructural definida.`
            );
        }
    }
}

/* VERIFICACIONES ESPECIFICAS */

async function verificarMigracion(conexion, migracion) {
    const verificar = VERIFICADORES.get(
        migracion.version
    );

    if (!verificar) {
        throw new Error(
            `La migración ${migracion.version} no tiene una verificación estructural definida.`
        );
    }

    await verificar(conexion);
}

/* PREPARACION DE UNA MIGRACION */

async function prepararMigracion(conexion, migracion) {
    if (migracion.version === 8) {
        return prepararSentenciasFixture(conexion, migracion);
    }

    if (migracion.version === 7) {
        return prepararSentenciasZonas(
            conexion,
            migracion
        );
    }

    if (migracion.version === 6) {
        return prepararSentenciasEquipos(
            conexion,
            migracion
        );
    }

    if (migracion.version !== 5) {
        return null;
    }

    const sentencias =
        prepararSentenciasIdentidadVisual(migracion);

    await verificarAusenciaDeIdentidadVisual(
        conexion
    );

    return sentencias;
}

/* EJECUCION DE SENTENCIAS SQL */

async function ejecutarSentenciasMigracion(
    conexion,
    migracion,
    sentenciasPreparadas
) {
    if (![5, 6, 7, 8].includes(migracion.version)) {
        await conexion.query(
            migracion.contenido
        );

        return;
    }

    const cantidadesEsperadas = {
        5: TABLAS_IDENTIDAD_VISUAL.length,
        6: TABLAS_EQUIPOS.length,
        7: TABLAS_ZONAS.length,
        8: TABLAS_FIXTURE.length
    };

    const cantidadEsperada =
        cantidadesEsperadas[migracion.version];

    if (
        !Array.isArray(sentenciasPreparadas) ||
        sentenciasPreparadas.length !== cantidadEsperada
    ) {
        throw new Error(
            `No se prepararon correctamente las sentencias de ${migracion.archivo}.`
        );
    }

    const completadas = [];

    for (const elemento of sentenciasPreparadas) {
        console.log(
            `Creando tabla: ${elemento.tabla}`
        );

        try {
            await conexion.query(
                elemento.sentencia
            );

            completadas.push(elemento.tabla);

            console.log(
                `CREADA: ${elemento.tabla}`
            );

        } catch (error) {
            const detalle =
                completadas.length > 0
                    ? completadas.join(', ')
                    : 'ninguna confirmada';

            throw new Error(
                `Falló la creación de ${elemento.tabla}. ` +
                `Tablas creadas previamente: ${detalle}. ` +
                `La migración ${migracion.archivo} permanece incompleta. ` +
                'No se ejecutará ninguna eliminación automática. ' +
                `Detalle: ${error.message}`,
                { cause: error }
            );
        }
    }
}

/* EJECUCION DE MIGRACIONES */

async function ejecutarMigraciones() {
    let conexion;
    let nombreBloqueo;
    let bloqueoAdquirido = false;

    try {
        console.log('================================');
        console.log(
            `${APP_CONFIG.nombre} v${APP_CONFIG.version}`
        );
        console.log('MIGRACIONES DE BASE DE DATOS');
        console.log('================================');

        const migraciones = await cargarMigraciones();

        verificarDisponibilidadDeVerificadores(
            migraciones
        );

        conexion = await pool.getConnection();

        const [bases] = await conexion.query(
            'SELECT DATABASE() AS nombre'
        );

        const nombreBase = bases[0].nombre;

        if (!nombreBase) {
            throw new Error(
                'No hay una base de datos seleccionada.'
            );
        }

        nombreBloqueo = crypto
            .createHash('sha256')
            .update(
                `alto-sistema:migraciones:${nombreBase}`
            )
            .digest('hex');

        const [bloqueos] = await conexion.execute(
            'SELECT GET_LOCK(?, 10) AS adquirido',
            [nombreBloqueo]
        );

        bloqueoAdquirido =
            Number(bloqueos[0].adquirido) === 1;

        if (!bloqueoAdquirido) {
            throw new Error(
                'No se pudo adquirir el bloqueo de migraciones.'
            );
        }

        await migracionRepository.crearRegistro(
            conexion
        );

        const registradas =
            await migracionRepository.listarMigraciones(
                conexion
            );

        verificarHistorial(
            migraciones,
            registradas
        );

        const pendientes = migraciones.slice(
            registradas.length
        );

        console.log('Base de datos: ' + nombreBase);
        console.log('Registradas: ' + registradas.length);
        console.log('Pendientes: ' + pendientes.length);

        for (const migracion of pendientes) {
            console.log(
                `Ejecutando: ${migracion.archivo}`
            );

            /*
             * La preparación se realiza antes de registrar
             * el inicio de la migración.
             */

            const sentenciasPreparadas =
                await prepararMigracion(
                    conexion,
                    migracion
                );

            await migracionRepository.iniciarMigracion(
                conexion,
                migracion.version,
                migracion.archivo,
                migracion.checksum
            );

            /*
             * Desde este punto, cualquier error conservará
             * la migración registrada como incompleta.
             */

            await ejecutarSentenciasMigracion(
                conexion,
                migracion,
                sentenciasPreparadas
            );

            try {
                await verificarMigracion(
                    conexion,
                    migracion
                );

            } catch (error) {
                throw new Error(
                    `Falló la verificación estructural de ${migracion.archivo}. ` +
                    'La migración permanece incompleta y requiere revisión manual. ' +
                    `Detalle: ${error.message}`,
                    { cause: error }
                );
            }

            await migracionRepository.completarMigracion(
                conexion,
                migracion.version
            );

            console.log(
                `APLICADA: ${migracion.archivo}`
            );
        }

        console.log('================================');
        console.log('BASE DE DATOS ACTUALIZADA');
        console.log('================================');

    } finally {
        try {
            if (conexion && bloqueoAdquirido) {
                await conexion.execute(
                    'SELECT RELEASE_LOCK(?)',
                    [nombreBloqueo]
                );
            }

        } finally {
            if (conexion) {
                conexion.release();
            }

            await pool.end();
        }
    }
}

/* PUNTO DE ENTRADA */

ejecutarMigraciones().catch((error) => {
    console.error('================================');
    console.error('ERROR DE MIGRACIÓN');
    console.error(error.message);
    console.error('================================');

    process.exitCode = 1;
});