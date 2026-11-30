import { useState } from 'react';

import {
  Eye,
  Image as ImageIcon,
  CircleAlert,
  CircleCheck
} from 'lucide-react';

import {
  PALETA_PREDETERMINADA
} from '../services/identidadVisual.service';

import './VistaPreviaIdentidad.css';


/* DATOS ILUSTRATIVOS */

const EQUIPOS_DE_MUESTRA = [
  {
    equipo: 'EQUIPO A',
    pts: 12,
    pj: 4,
    pg: 4,
    pe: 0,
    pp: 0,
    dif: 8,
    gf: 10,
    gc: 2
  },
  {
    equipo: 'EQUIPO B',
    pts: 9,
    pj: 4,
    pg: 3,
    pe: 0,
    pp: 1,
    dif: 4,
    gf: 7,
    gc: 3
  },
  {
    equipo: 'EQUIPO C',
    pts: 7,
    pj: 4,
    pg: 2,
    pe: 1,
    pp: 1,
    dif: 2,
    gf: 6,
    gc: 4
  },
  {
    equipo: 'EQUIPO D',
    pts: 4,
    pj: 4,
    pg: 1,
    pe: 1,
    pp: 2,
    dif: -2,
    gf: 4,
    gc: 6
  }
];


/* VALIDACION CROMATICA */

const HEX_VALIDO = /^#[0-9A-F]{6}$/i;

function normalizarColor(valor, predeterminado) {
  return typeof valor === 'string' &&
    HEX_VALIDO.test(valor)
    ? valor.toUpperCase()
    : predeterminado;
}

function resolverPaleta(colores) {
  return Object.fromEntries(
    Object.entries(PALETA_PREDETERMINADA).map(
      ([campo, predeterminado]) => [
        campo,
        normalizarColor(
          colores?.[campo],
          predeterminado
        )
      ]
    )
  );
}


/* CALCULO DE CONTRASTE */

function luminosidad(hex) {
  const canales = [
    hex.slice(1, 3),
    hex.slice(3, 5),
    hex.slice(5, 7)
  ].map(canal => {
    const valor = parseInt(canal, 16) / 255;

    return valor <= 0.04045
      ? valor / 12.92
      : ((valor + 0.055) / 1.055) ** 2.4;
  });

  return (
    canales[0] * 0.2126 +
    canales[1] * 0.7152 +
    canales[2] * 0.0722
  );
}

function calcularContraste(colorA, colorB) {
  const a = luminosidad(colorA);
  const b = luminosidad(colorB);

  return (
    (Math.max(a, b) + 0.05) /
    (Math.min(a, b) + 0.05)
  );
}


/* LOGOTIPO */

function LogoPrevia({ url }) {
  const [error, setError] = useState(false);

  return (
    <div className="identidad-previa-logo">
      {url && !error ? (
        <img
          src={url}
          alt="Logotipo de la identidad visual"
          draggable={false}
          onError={() => setError(true)}
        />
      ) : (
        <ImageIcon
          size={32}
          aria-hidden="true"
        />
      )}
    </div>
  );
}


/* INDICADOR DE CONTRASTE */

function IndicadorContraste({
  etiqueta,
  valor,
  minimo
}) {
  return (
    <div className="identidad-previa-contraste">
      <span>{etiqueta}</span>

      <strong className={
        valor >= minimo
          ? 'contraste-correcto'
          : 'contraste-insuficiente'
      }>
        {valor.toFixed(2)}:1
      </strong>
    </div>
  );
}


/* COMPONENTE PRINCIPAL */

export default function VistaPreviaIdentidad({
  colores,
  contexto = {},
  logoUrl = null,
  cambiosPendientes = false
}) {
  const paleta = resolverPaleta(colores);

  const contrasteTexto = calcularContraste(
    paleta.color_texto,
    paleta.color_fondo
  );

  const contrasteCabecera = calcularContraste(
    paleta.color_secundario,
    paleta.color_principal
  );

  const contrasteAcento = calcularContraste(
    paleta.color_acento,
    paleta.color_fondo
  );

  const advertencias = [];

  if (contrasteTexto < 4.5) {
    advertencias.push(
      'El contraste entre el texto y el fondo es insuficiente.'
    );
  }

  if (contrasteCabecera < 4.5) {
    advertencias.push(
      'El contraste entre los colores principal y secundario puede dificultar la lectura de las cabeceras.'
    );
  }

  if (contrasteAcento < 3) {
    advertencias.push(
      'El color de acento puede distinguirse poco sobre el fondo.'
    );
  }

  const estilosIdentidad = {
    '--previa-principal': paleta.color_principal,
    '--previa-secundario': paleta.color_secundario,
    '--previa-acento': paleta.color_acento,
    '--previa-fondo': paleta.color_fondo,
    '--previa-texto': paleta.color_texto
  };


  return (
    <section
      className="identidad-previa"
      aria-label="Vista previa de identidad visual"
    >

      {/* CABECERA INSTITUCIONAL */}

      <header className="identidad-previa-cabecera">
        <div className="identidad-previa-titulo">
          <Eye size={22} />

          <h2>Vista previa</h2>
        </div>

        <span className={
          cambiosPendientes
            ? 'identidad-previa-estado pendiente'
            : 'identidad-previa-estado'
        }>
          {cambiosPendientes
            ? 'Cambios sin guardar'
            : 'Identidad actual'}
        </span>
      </header>

      <p className="identidad-previa-descripcion">
        Los colores y el logotipo se actualizan
        automáticamente mientras editás la identidad.
      </p>


      {/* PLACA ILUSTRATIVA */}

      <div
        className="identidad-previa-placa"
        style={estilosIdentidad}
      >

        <div className="identidad-previa-encabezado">

          <LogoPrevia
            key={logoUrl ?? 'sin-logo'}
            url={logoUrl}
          />

          <div className="identidad-previa-contexto">
            <h3>
              {contexto.torneo_nombre || 'TORNEO'}
            </h3>

            {contexto.edicion_nombre && (
              <span>
                {contexto.edicion_nombre}
              </span>
            )}

            {contexto.categoria_nombre && (
              <strong>
                {contexto.categoria_nombre}
              </strong>
            )}
          </div>

        </div>


        {/* TABLA DE POSICIONES */}

        <div className="identidad-previa-contenido">

          <h4>Tabla de posiciones</h4>

          <div
            className="identidad-previa-tabla-scroll"
            tabIndex={0}
            role="region"
            aria-label="Tabla ilustrativa desplazable"
          >
            <table className="identidad-previa-tabla">

              <thead>
                <tr>
                  <th scope="col">Pos.</th>
                  <th scope="col">Equipo</th>
                  <th scope="col">Pts</th>
                  <th scope="col">PJ</th>
                  <th scope="col">PG</th>
                  <th scope="col">PE</th>
                  <th scope="col">PP</th>
                  <th scope="col">Dif.</th>
                  <th scope="col">GF</th>
                  <th scope="col">GC</th>
                </tr>
              </thead>

              <tbody>
                {EQUIPOS_DE_MUESTRA.map((equipo, indice) => (
                  <tr
                    key={equipo.equipo}
                    className={
                      indice === 0
                        ? 'identidad-previa-destacado'
                        : undefined
                    }
                  >
                    <td>{indice + 1}</td>

                    <td>{equipo.equipo}</td>

                    <td>
                      <strong>{equipo.pts}</strong>
                    </td>

                    <td>{equipo.pj}</td>
                    <td>{equipo.pg}</td>
                    <td>{equipo.pe}</td>
                    <td>{equipo.pp}</td>

                    <td>
                      {equipo.dif > 0
                        ? `+${equipo.dif}`
                        : equipo.dif}
                    </td>

                    <td>{equipo.gf}</td>
                    <td>{equipo.gc}</td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>

        </div>

        <footer className="identidad-previa-pie">
          VISTA PREVIA ILUSTRATIVA · ALTO-SISTEMA
        </footer>

      </div>


      {/* INFORMACION DE LA PALETA */}

      <div className="identidad-previa-paleta">
        {[
          ['Principal', paleta.color_principal],
          ['Secundario', paleta.color_secundario],
          ['Acento', paleta.color_acento],
          ['Fondo', paleta.color_fondo],
          ['Texto', paleta.color_texto]
        ].map(([nombre, hex]) => (
          <div
            key={nombre}
            className="identidad-previa-color"
          >
            <span
              className="identidad-previa-muestra"
              style={{ backgroundColor: hex }}
              aria-hidden="true"
            />

            <div>
              <span>{nombre}</span>

              <strong>{hex}</strong>
            </div>
          </div>
        ))}
      </div>


      {/* CONTROL DE CONTRASTE */}

      <div className="identidad-previa-contrastes">

        <h3>Legibilidad cromática</h3>

        <IndicadorContraste
          etiqueta="Texto / Fondo"
          valor={contrasteTexto}
          minimo={4.5}
        />

        <IndicadorContraste
          etiqueta="Secundario / Principal"
          valor={contrasteCabecera}
          minimo={4.5}
        />

        <IndicadorContraste
          etiqueta="Acento / Fondo"
          valor={contrasteAcento}
          minimo={3}
        />

      </div>


      {/* ADVERTENCIAS NO BLOQUEANTES */}

      {advertencias.length > 0 ? (
        <div
          className="identidad-previa-advertencia"
          role="status"
        >
          <CircleAlert size={19} />

          <div>
            <strong>Revisá la combinación de colores</strong>

            <ul>
              {advertencias.map(advertencia => (
                <li key={advertencia}>
                  {advertencia}
                </li>
              ))}
            </ul>

            <p>
              Podés guardar la identidad igualmente.
            </p>
          </div>
        </div>
      ) : (
        <div
          className="identidad-previa-contraste-ok"
          role="status"
        >
          <CircleCheck size={18} />

          <span>
            Las combinaciones evaluadas presentan
            un contraste adecuado.
          </span>
        </div>
      )}

      <p className="identidad-previa-aclaracion">
        Esta demostración no contiene información
        deportiva real ni representa el diseño
        definitivo de las imágenes exportables.
      </p>

    </section>
  );
}