import './moneda.js';
import './reserva.js';
import './secciones.js';
import { HORARIO, ahoraEnCaracas, hora12 } from './datos.js';

const reducirMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Carga ----
const carga = document.querySelector('.carga');
// La pantalla de carga dura al menos 0,9 s y como máximo 2,2 s, aunque la red sea lenta
const ocultarCarga = () => carga.classList.add('oculta');
const paginaLista = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => addEventListener('load', r, { once: true }));
Promise.race([Promise.all([paginaLista, new Promise((r) => setTimeout(r, 900))]), new Promise((r) => setTimeout(r, 2200))]).then(ocultarCarga);

// Con movimiento reducido el video de la portada no corre: queda el cartel.
const video = document.querySelector('[data-video-portada]');
if (reducirMovimiento) video.pause();
// El video (1 a 1,4 MB) se pide cuando la página ya cargó, para que no compita con el primer pintado; mientras tanto se ve el cartel
const ahorroDatos = navigator.connection?.saveData === true;
const iniciarVideo = () => {
  if (reducirMovimiento || ahorroDatos) return;
  video.querySelectorAll('source[data-src]').forEach((fuente) => { fuente.src = fuente.dataset.src; });
  video.load();
  video.play().catch((error) => console.warn('El video de la portada no pudo iniciar:', error.message));
};
if (document.readyState === 'complete') iniciarVideo();
else addEventListener('load', iniciarVideo, { once: true });

// ---- Encabezado ----
const encabezado = document.querySelector('.encabezado');
const ajustarEncabezado = () => encabezado.classList.toggle('con-fondo', scrollY > 60);
addEventListener('scroll', ajustarEncabezado, { passive: true });
ajustarEncabezado();

// ---- Abierto ahora y fila estimada ----
function pintarEstado() {
  const { fecha, minutos } = ahoraEnCaracas();
  const { abre, cierra } = fecha.getDay() === 0 ? HORARIO.domingo : HORARIO.semana;
  const abierta = minutos >= abre * 60 && minutos < cierra * 60;
  const punto = document.querySelector('[data-abierto-punto]');
  punto.classList.toggle('cerrado', !abierta);
  const manana = new Date(fecha);
  manana.setDate(fecha.getDate() + 1);
  const abreManana = manana.getDay() === 0 ? HORARIO.domingo.abre : HORARIO.semana.abre;
  document.querySelector('[data-abierto]').textContent = abierta
    ? `Abierto hasta las ${hora12(`${cierra}:00`)}`
    : minutos < abre * 60 ? `Cerrado · abre hoy a las ${hora12(`${abre}:00`)}` : `Cerrado · abre mañana a las ${hora12(`${abreManana}:00`)}`;
  // Fila de ejemplo: más gente a mediodía y al salir del trabajo
  const hora = minutos / 60;
  const gente = abierta ? Math.round(1 + 2 * Math.exp(-((hora - 12.5) ** 2) / 2) + 3 * Math.exp(-((hora - 17.5) ** 2) / 2)) : 0;
  document.querySelector('[data-fila]').textContent = abierta
    ? `En la fila: ${gente} ${gente === 1 ? 'persona' : 'personas'} · unos ${gente * 15} min sin cita`
    : 'Sin fila: reserva y llegas directo';
}
pintarEstado();
setInterval(pintarEstado, 60000);

// ---- Capítulos ----
const capitulos = document.querySelector('[data-capitulos]');
const fotos = [...capitulos.querySelectorAll('.capitulos__foto')];
const frases = [...capitulos.querySelectorAll('.capitulos__frases li')];
const avance = capitulos.querySelector('[data-capitulos-avance]');
let capituloActual = 0;
function pintarCapitulos() {
  const caja = capitulos.getBoundingClientRect();
  const recorrido = caja.height - innerHeight;
  const progreso = Math.min(Math.max(-caja.top / recorrido, 0), 0.999);
  avance.parentElement.style.setProperty('--avance', progreso.toFixed(3));
  const indice = Math.floor(progreso * frases.length);
  if (indice === capituloActual) return;
  capituloActual = indice;
  fotos.forEach((foto, i) => foto.classList.toggle('activa', i === indice));
  frases.forEach((frase, i) => frase.classList.toggle('activa', i === indice));
}
addEventListener('scroll', pintarCapitulos, { passive: true });
pintarCapitulos();

// ---- Frase en tres golpes ----
const lineas = document.querySelectorAll('.golpes__linea');
const observadorGolpes = new IntersectionObserver((entradas) => {
  entradas.forEach((entrada) => entrada.target.classList.toggle('encendida', entrada.isIntersecting));
}, { rootMargin: '-35% 0px -35% 0px' });
lineas.forEach((linea) => observadorGolpes.observe(linea));

// ---- Aparecer al bajar ----
const observador = new IntersectionObserver((entradas) => {
  entradas.forEach((entrada) => {
    if (!entrada.isIntersecting) return;
    entrada.target.classList.add('visible');
    observador.unobserve(entrada.target);
  });
}, { threshold: 0.15 });
document.querySelectorAll('[data-revelar]').forEach((elemento) => observador.observe(elemento));

// Fuentes sin bloquear el primer pintado (no se usa onload en línea porque la CSP lo prohíbe)
document.querySelectorAll('link[rel="preload"][as="style"]').forEach((hoja) => {
  hoja.media = 'print';
  hoja.rel = 'stylesheet';
  hoja.addEventListener('load', () => { hoja.media = 'all'; }, { once: true });
});
