/* =====================================================================
   GLOBO-DATA.JS — Contenido del globo de preguntas. Es el ÚNICO archivo
   que hay que editar para cambiar textos, preguntas y destinos.

   - mensajes:  frases que el globo muestra de forma intermitente junto al
                paraguas (si la lista queda vacía, usa los textos de las preguntas).
   - preguntas: lista que se ve al abrir el globo. Cada una lleva a su página:
                { texto: "lo que se lee", url: "https://...", abrirEn: "_blank" }
                "abrirEn" es opcional: "_self" = misma pestaña, "_blank" = pestaña nueva.
   Para agregar una pregunta, copiá una línea; para quitarla, borrala.
   ===================================================================== */
const GLOBO = {
  imagen: "images/brand/globo-paraguas.png",   // paraguas (ruta relativa a la página)
  titulo: "Rainbow Umbrella Tours",
  subtitulo: "Preguntas frecuentes",
  abrirEn: "_self",            // valor por defecto para todas las preguntas
  segundosVisible: 4.5,        // cuánto dura cada frase en pantalla
  segundosEntre: 1,            // pausa entre una frase y la siguiente

  mensajes: [
    "Gastronomía local",
    "Circuitos turísticos",
    "Próximos eventos"
  ],

  preguntas: [
    { texto: "Gastronomía local",    url: "https://www.tanti.gob.ar/tanti-turismo/restaurantes-tanti/" },
    { texto: "Circuitos turísticos", url: "https://www.tanti.gob.ar/tanti-turismo/circuitos-turisticos-tanti-tours-actividades/" },
    { texto: "Próximos eventos",     url: "https://www.tanti.gob.ar/tanti-turismo/eventos/" }
  ]
};
