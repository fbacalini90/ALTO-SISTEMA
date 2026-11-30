import { useEffect, useId, useRef, useState } from 'react';

import {
  Pipette,
  RotateCcw
} from 'lucide-react';

import './SelectorColor.css';


/* CONFIGURACION */

const COLORES_RAPIDOS = [
  '#3333FF',
  '#1644A3',
  '#DC2626',
  '#16A34A',
  '#F5C542',
  '#F97316',
  '#9333EA',
  '#FFFFFF',
  '#080808'
];

const ORIGENES = {
  predeterminado: 'Predeterminado',
  torneo: 'Torneo',
  edicion: 'Edición',
  categoria: 'Categoría'
};

const HEX_VALIDO = /^#[0-9A-F]{6}$/i;


/* CONVERSIONES CROMATICAS */

function limitar(valor, minimo, maximo) {
  return Math.min(
    maximo,
    Math.max(minimo, valor)
  );
}

function hexAHSV(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;

  const maximo = Math.max(r, g, b);
  const minimo = Math.min(r, g, b);
  const diferencia = maximo - minimo;

  let h = 0;

  if (diferencia !== 0) {
    if (maximo === r) {
      h = ((g - b) / diferencia) % 6;
    } else if (maximo === g) {
      h = (b - r) / diferencia + 2;
    } else {
      h = (r - g) / diferencia + 4;
    }

    h *= 60;

    if (h < 0) {
      h += 360;
    }
  }

  return {
    h,
    s: maximo === 0 ? 0 : diferencia / maximo,
    v: maximo
  };
}

function hsvAHex(h, s, v) {
  h = ((h % 360) + 360) % 360;
  s = limitar(s, 0, 1);
  v = limitar(v, 0, 1);

  const c = v * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = v - c;

  let rgb;

  if (h < 60) {
    rgb = [c, x, 0];
  } else if (h < 120) {
    rgb = [x, c, 0];
  } else if (h < 180) {
    rgb = [0, c, x];
  } else if (h < 240) {
    rgb = [0, x, c];
  } else if (h < 300) {
    rgb = [x, 0, c];
  } else {
    rgb = [c, 0, x];
  }

  return `#${rgb.map(canal =>
    Math.round((canal + m) * 255)
      .toString(16)
      .padStart(2, '0')
  ).join('').toUpperCase()}`;
}


/* COMPONENTE PRINCIPAL */

export default function SelectorColor({
  etiqueta,
  valor,
  origen = 'predeterminado',
  propio = false,
  onChange,
  onReset,
  disabled = false
}) {
  const id = useId();

  const color = HEX_VALIDO.test(valor)
    ? valor.toUpperCase()
    : '#3333FF';

  const hsv = hexAHSV(color);

  const [tonoRecordado, setTonoRecordado] = useState(
    () => hexAHSV(color).h
  );

  const [hexEditable, setHexEditable] = useState(null);
  const [errorCaptura, setErrorCaptura] = useState('');
  const [capturando, setCapturando] = useState(false);

  const capturaRef = useRef(null);

  const tono = hsv.s === 0
    ? tonoRecordado
    : hsv.h;

  const hexMostrado = hexEditable ?? color;

  const disponibleCuentagotas =
    typeof window !== 'undefined' &&
    typeof window.EyeDropper === 'function';

  const bloqueado = disabled || capturando;

  useEffect(() => {
    return () => {
      capturaRef.current?.abort();
    };
  }, []);


  /* MODIFICACION DEL COLOR */

  function aplicarHSV(h, s, v) {
    if (bloqueado) return;

    setTonoRecordado(h);
    setHexEditable(null);

    onChange(hsvAHex(h, s, v));
  }

  function aplicarColor(hex) {
    if (bloqueado || !HEX_VALIDO.test(hex)) {
      return;
    }

    const normalizado = hex.toUpperCase();
    const nuevoHSV = hexAHSV(normalizado);

    if (nuevoHSV.s > 0) {
      setTonoRecordado(nuevoHSV.h);
    }

    setHexEditable(null);

    onChange(normalizado);
  }


  /* AREA DE SATURACION Y BRILLO */

  function actualizarArea(evento) {
    if (bloqueado) return;

    const rect = evento.currentTarget.getBoundingClientRect();

    if (!rect.width || !rect.height) {
      return;
    }

    const saturacion = limitar(
      (evento.clientX - rect.left) / rect.width,
      0,
      1
    );

    const brillo = 1 - limitar(
      (evento.clientY - rect.top) / rect.height,
      0,
      1
    );

    aplicarHSV(tono, saturacion, brillo);
  }

  function iniciarArrastre(evento) {
    if (
      bloqueado ||
      !evento.isPrimary ||
      evento.button !== 0
    ) {
      return;
    }

    evento.preventDefault();

    evento.currentTarget.setPointerCapture(
      evento.pointerId
    );

    actualizarArea(evento);
  }

  function moverArrastre(evento) {
    if (
      evento.currentTarget.hasPointerCapture(
        evento.pointerId
      )
    ) {
      actualizarArea(evento);
    }
  }

  function finalizarArrastre(evento) {
    if (
      evento.currentTarget.hasPointerCapture(
        evento.pointerId
      )
    ) {
      actualizarArea(evento);

      evento.currentTarget.releasePointerCapture(
        evento.pointerId
      );
    }
  }


  /* CAMPO HEXADECIMAL */

  function cambiarHex(evento) {
    const texto = evento.target.value.toUpperCase();

    setHexEditable(texto);

    const candidato = texto.startsWith('#')
      ? texto
      : `#${texto}`;

    if (HEX_VALIDO.test(candidato)) {
      const nuevoHSV = hexAHSV(candidato);

      if (nuevoHSV.s > 0) {
        setTonoRecordado(nuevoHSV.h);
      }

      onChange(candidato);
    }
  }

  function manejarTecladoHex(evento) {
    if (
      evento.key === 'Enter' ||
      evento.key === 'Escape'
    ) {
      evento.preventDefault();

      setHexEditable(null);

      evento.currentTarget.blur();
    }
  }


  /* CUENTAGOTAS */

  async function capturarColor() {
    if (!disponibleCuentagotas || bloqueado) {
      return;
    }

    setErrorCaptura('');
    setCapturando(true);

    const controlador = new AbortController();

    capturaRef.current = controlador;

    try {
      const cuentagotas = new window.EyeDropper();

      const resultado = await cuentagotas.open({
        signal: controlador.signal
      });

      if (
        !controlador.signal.aborted &&
        HEX_VALIDO.test(resultado.sRGBHex)
      ) {
        aplicarColor(resultado.sRGBHex);
      }

    } catch (error) {
      if (
        error.name !== 'AbortError' &&
        !controlador.signal.aborted
      ) {
        setErrorCaptura(
          'No se pudo capturar el color.'
        );
      }

    } finally {
      if (!controlador.signal.aborted) {
        setCapturando(false);
      }

      if (capturaRef.current === controlador) {
        capturaRef.current = null;
      }
    }
  }


  /* INTERFAZ */

  return (
    <fieldset
      className="selector-color"
      disabled={bloqueado}
    >
      <legend className="selector-color-etiqueta">
        {etiqueta}
      </legend>

      <div className="selector-color-origen">
        <span>
          {propio ? 'Personalizado' : 'Heredado'}
        </span>

        <span>
          Origen: {ORIGENES[origen] ?? origen}
        </span>
      </div>

      <div
        className="selector-color-area"
        style={{
          '--selector-tono': `hsl(${tono}, 100%, 50%)`
        }}
        aria-hidden="true"
        onPointerDown={iniciarArrastre}
        onPointerMove={moverArrastre}
        onPointerUp={finalizarArrastre}
      >
        <span
          className="selector-color-marcador"
          style={{
            left: `${hsv.s * 100}%`,
            top: `${(1 - hsv.v) * 100}%`
          }}
        />
      </div>

      <div className="selector-color-tono">
        <label htmlFor={`${id}-tono`}>
          Tono
        </label>

        <input
          id={`${id}-tono`}
          className="selector-color-rango-tono"
          type="range"
          min="0"
          max="359"
          step="1"
          value={Math.min(359, Math.round(tono))}
          onChange={evento =>
            aplicarHSV(
              Number(evento.target.value),
              hsv.s,
              hsv.v
            )
          }
        />
      </div>

      <div className="selector-color-ajustes">
        <div className="selector-color-ajuste">
          <label htmlFor={`${id}-saturacion`}>
            Saturación
            <span>{Math.round(hsv.s * 100)}%</span>
          </label>

          <input
            id={`${id}-saturacion`}
            type="range"
            min="0"
            max="100"
            value={Math.round(hsv.s * 100)}
            onChange={evento =>
              aplicarHSV(
                tono,
                Number(evento.target.value) / 100,
                hsv.v
              )
            }
          />
        </div>

        <div className="selector-color-ajuste">
          <label htmlFor={`${id}-brillo`}>
            Brillo
            <span>{Math.round(hsv.v * 100)}%</span>
          </label>

          <input
            id={`${id}-brillo`}
            type="range"
            min="0"
            max="100"
            value={Math.round(hsv.v * 100)}
            onChange={evento =>
              aplicarHSV(
                tono,
                hsv.s,
                Number(evento.target.value) / 100
              )
            }
          />
        </div>
      </div>

      <div className="selector-color-entrada">
        <div
          className="selector-color-muestra"
          style={{
            backgroundColor: color
          }}
          aria-label={`Color actual ${color}`}
          role="img"
        />

        <div className="selector-color-hex">
          <label htmlFor={`${id}-hex`}>
            HEX
          </label>

          <input
            id={`${id}-hex`}
            type="text"
            value={hexMostrado}
            maxLength={7}
            autoComplete="off"
            spellCheck={false}
            aria-describedby={`${id}-ayuda`}
            onChange={cambiarHex}
            onBlur={() => setHexEditable(null)}
            onKeyDown={manejarTecladoHex}
          />
        </div>

        {disponibleCuentagotas && (
          <button
            type="button"
            className="selector-color-cuentagotas"
            title="Capturar color de la pantalla"
            aria-label="Capturar color de la pantalla"
            onClick={capturarColor}
          >
            <Pipette size={19} />
          </button>
        )}
      </div>

      <p
        id={`${id}-ayuda`}
        className="selector-color-ayuda"
      >
        Formato hexadecimal de seis dígitos.
      </p>

      {!disponibleCuentagotas && (
        <p className="selector-color-ayuda">
          Cuentagotas no disponible en este navegador.
        </p>
      )}

      {errorCaptura && (
        <p
          className="selector-color-error"
          role="alert"
        >
          {errorCaptura}
        </p>
      )}

      <div className="selector-color-rapidos">
        <span className="selector-color-subtitulo">
          Colores rápidos
        </span>

        <div className="selector-color-paleta">
          {COLORES_RAPIDOS.map(hex => (
            <button
              key={hex}
              type="button"
              className="selector-color-rapido"
              style={{
                '--selector-muestra': hex
              }}
              aria-label={`Seleccionar ${hex}`}
              aria-pressed={color === hex}
              title={hex}
              onClick={() => aplicarColor(hex)}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        className="selector-color-restablecer"
        disabled={bloqueado || !propio}
        onClick={() => {
          setHexEditable(null);
          onReset();
        }}
      >
        <RotateCcw size={16} />
        Restablecer color heredado
      </button>
    </fieldset>
  );
}