
'use strict';

const { pool } = require('../config/database');


/* ==================================================
   ALTO-SISTEMA
   HU-008 — CONTEXTO DEPORTIVO GLOBAL
   REPOSITORIO
   ================================================== */


/* CONSULTA DEL CATALOGO JERARQUICO */

async function obtenerCatalogo({
    torneoId = null,
    edicionId = null
} = {}) {

    const [filas] = await pool.execute(`
        SELECT
            'torneo' AS nivel,
            t.id,
            NULL AS padre_id,
            t.nombre,
            t.estado
        FROM torneos AS t

        UNION ALL

        SELECT
            'edicion' AS nivel,
            e.id,
            e.torneo_id AS padre_id,
            e.nombre,
            e.estado
        FROM ediciones AS e
        WHERE e.torneo_id = ?

        UNION ALL

        SELECT
            'categoria' AS nivel,
            c.id,
            c.edicion_id AS padre_id,
            c.nombre,
            c.estado
        FROM categorias AS c
        INNER JOIN ediciones AS e
            ON e.id = c.edicion_id
        WHERE e.torneo_id = ?
          AND c.edicion_id = ?

        ORDER BY nivel, estado, nombre, id
    `, [
        torneoId,
        torneoId,
        edicionId
    ]);


    /* ORGANIZACION POR NIVEL */

    const catalogo = {
        torneos: [],
        ediciones: [],
        categorias: []
    };

    for (const fila of filas) {

        const entidad = {
            id: fila.id,
            nombre: fila.nombre,
            estado: fila.estado
        };

        switch (fila.nivel) {

            case 'torneo':

                catalogo.torneos.push(entidad);

                break;

            case 'edicion':

                catalogo.ediciones.push({
                    ...entidad,
                    torneo_id: fila.padre_id
                });

                break;

            case 'categoria':

                catalogo.categorias.push({
                    ...entidad,
                    edicion_id: fila.padre_id
                });

                break;

        }

    }

    return catalogo;

}


/* EXPORTACIONES */

module.exports = {
    obtenerCatalogo
};
