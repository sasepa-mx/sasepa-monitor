// ©️ SASEPAMx Derechos Reservados Prohibida su copia total o parcial sin autorización expresa
var database = null; 
let intervaloSimulacroNacional = null;
let ultimoTimestampProcesadoFirebase = 0;
var listaHistorial = [];
let intervaloClimaGlobal = null;
let costasExactasMexicoCache = null;
let ultimoIdTsunamiSonado = null;
let bucleTsunamiActivo = false;
let timerFinAudioTsunami = null;
let timerAutoCierreTsunami = null;
var CONFIG_AUDIOS = {
    alertas: true,   
    intensidades: true, 
    sensores: true      
};
let desfaseServidorMs = 0;
let sismosSSNActivosEnMapa = false;
let ultimoSismoSSNRegistrado = null;
let popupSSNActual = null;
window.memoriaLat = 0;
window.memoriaLon = 0;
if (typeof mapboxgl !== 'undefined' && window.MAPBOX_ACCESS_TOKEN) {
    mapboxgl.accessToken = window.MAPBOX_ACCESS_TOKEN;
}
if (!window.sismosActivos) window.sismosActivos = [];
var MIS_SENSORES = (typeof window !== 'undefined' && window.MIS_SENSORES) ? window.MIS_SENSORES : [];
var ESTADO_SENSORES_SASEPA = {};
let mapUltimo = null;
let ultimaAlertaId = "";
var mostrandoHistorialMapa = false;
let lastSyncTime = 0;
let intervaloOndas = null;
let intervaloETA = null;
let userCoords = null;
let userMarkerUltimo = null;
let indiceInicial = 0;
let ultimoIndiceRandom = -1;
let enPausaDeEspera = false;
let audioContext;
let dest;
let fuenteFuerteIniciada = false;
let fuenteDebilIniciada = false;
let sonidoActivado = true;
let bloqueoPorAlerta = false;
var timersSensores = {};
const VELOCIDAD_P = 7.0; 
const VELOCIDAD_S = 4.5;
if (window.sismoMenorEnProgreso === undefined) {
    window.sismoMenorEnProgreso = false;
}
try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem('sasepa_historial')) {
        listaHistorial = JSON.parse(localStorage.getItem('sasepa_historial')) || [];
    }
} catch (e) { 
    listaHistorial = []; 
}
/**
 * @param {string} sensor
 * @param {string} mensaje
 * @param {string} tipo
 */
let contadorPingsTotales = 0;
let usuarioHaciendoScroll = false;
const consolaElemento = document.getElementById('contenedor-consola-logs');
consolaElemento?.addEventListener('scroll', () => {
    if (consolaElemento.scrollTop + consolaElemento.clientHeight < consolaElemento.scrollHeight - 10) {
        usuarioHaciendoScroll = true; 
    } else {
        usuarioHaciendoScroll = false; 
    }
});

const pulsingDot = {
    width: 100, 
    height: 100, 
    data: new Uint8Array(100 * 100 * 4), 
    color: '255, 0, 0',
    onAdd: function () {
        const canvas = document.createElement('canvas');
        canvas.width = this.width; 
        canvas.height = this.height;
        this.context = canvas.getContext('2d');
    },
    render: function () {
        const duration = 1500;
        const t = (performance.now() % duration) / duration;
        const radius = (100 / 2) * 0.3;
        const outerRadius = (100 / 2) * 0.7 * t + radius;
        const context = this.context;

        context.clearRect(0, 0, this.width, this.height);
        context.beginPath();
        context.arc(this.width / 2, this.height / 2, outerRadius, 0, Math.PI * 2);
        context.fillStyle = `rgba(${this.color}, ${1 - t})`;
        context.fill();

        context.beginPath();
        context.arc(this.width / 2, this.height / 2, radius, 0, Math.PI * 2);
        context.fillStyle = `rgb(${this.color})`;
        context.strokeStyle = 'white';
        context.lineWidth = 2 + 4 * (1 - t);
        context.fill();
        context.stroke();

        this.data = context.getImageData(0, 0, this.width, this.height).data;
        if(mapUltimo) mapUltimo.triggerRepaint();
        return true;
    }
};

const ciudadesSasmexBase = [
    { id: 0, idTicker: "CMC", nombre: "Morelia", lat: 19.7006, lon: -101.1864 },
    { id: 100, idTicker: "RCMC1", nombre: "RMorelia1", lat: 19.7206, lon: -101.2364, esRepetidora: true },
    { id: 101, idTicker: "RCMC2", nombre: "RMorelia2", lat: 19.6806, lon: -101.1364, esRepetidora: true },
    { id: 1, idTicker: "CEMX", nombre: "Toluca", lat: 19.2826, lon: -99.6557 },
    { id: 102, idTicker: "RCEMX1", nombre: "RToluca1", lat: 19.3026, lon: -99.7057, esRepetidora: true },
    { id: 103, idTicker: "RCEMX2", nombre: "RToluca2", lat: 19.2626, lon: -99.6057, esRepetidora: true },
    { id: 2, idTicker: "CMX", nombre: "CDMX", lat: 19.4326, lon: -99.1332 }, 
    { id: 104, idTicker: "RCMX1", nombre: "RCDMX1", lat: 19.4526, lon: -99.1832, esRepetidora: true }, 
    { id: 105, idTicker: "RMX1", nombre: "RCDMX2", lat: 19.4126, lon: -99.0832, esRepetidora: true },
    { id: 3, idTicker: "CPB", nombre: "Puebla", lat: 19.0414, lon: -98.2063 },
    { id: 106, idTicker: "RCPB1", nombre: "RPuebla1", lat: 19.0614, lon: -98.2563, esRepetidora: true },
    { id: 107, idTicker: "RCPB2", nombre: "RPuebla2", lat: 19.0214, lon: -98.1563, esRepetidora: true },
    { id: 4, idTicker: "CMR", nombre: "Cuernavaca", lat: 18.9261, lon: -99.2307 },
    { id: 108, idTicker: "RCMR1", nombre: "RCuernavaca1", lat: 18.9461, lon: -99.2807, esRepetidora: true },
    { id: 109, idTicker: "RCMR2", nombre: "RCuernavaca2", lat: 18.9061, lon: -99.1807, esRepetidora: true },
    { id: 5, idTicker: "COX", nombre: "Oaxaca", lat: 17.0732, lon: -96.7266 },
    { id: 110, idTicker: "RCOX1", nombre: "ROaxaca1", lat: 17.0932, lon: -96.7766, esRepetidora: true },
    { id: 6, idTicker: "CGR2", nombre: "Chilpancingo", lat: 17.5513, lon: -99.5005 },
    { id: 112, idTicker: "RCGR2-1", nombre: "RChilpancingo1", lat: 17.5713, lon: -99.5505, esRepetidora: true },
    { id: 7, idTicker: "CGR1", nombre: "Acapulco", lat: 16.8531, lon: -99.8237 },
    { id: 114, idTicker: "RCGR1-1", nombre: "RAcapulco1", lat: 16.8731, lon: -99.8737, esRepetidora: true },
    { id: 8, idTicker: "CCL", nombre: "Colima", lat: 19.2433, lon: -103.7247 },
    { id: 116, idTicker: "RCCL1", nombre: "RColima1", lat: 19.2633, lon: -103.7747, esRepetidora: true },
    { id: 9, idTicker: "CGDL", nombre: "Guadalajara", lat: 20.66682, lon: -103.39182 },
    { id: 116, idTicker: "RCGDL1", nombre: "RGuadalajara1", lat: 20.6736, lon: -103.3440, esRepetidora: true },
    { id: 10, idTicker: "CCH", nombre: "Chiapas", lat: 16.75693, lon: -93.12924 },
    { id: 117, idTicker: "RCCH1", nombre: "RChiapas1", lat: 16.7350, lon: -93.1000, esRepetidora: true }
];

function generarRepetidorasSasmex() {
    const listaRepetidoras = [];
    if (typeof ciudadesSasmexBase === 'undefined') return listaRepetidoras;
    ciudadesSasmexBase.forEach(ciudad => {
        const offsetLongitud = 0.05; 
        const offsetLatitud = 0.02;
        listaRepetidoras.push({
            id: `${ciudad.id}_R1`,
            idTicker: `${ciudad.idTicker}1`,
            nombre: `${ciudad.nombre} Repetidora 1`,
            lat: ciudad.lat + offsetLatitud,
            lon: ciudad.lon - offsetLongitud,
            tipo: "repetidora",
            centralPadre: ciudad.idTicker,
            activo: true
        });
        listaRepetidoras.push({
            id: `${ciudad.id}_R2`,
            idTicker: `${ciudad.idTicker}2`,
            nombre: `${ciudad.nombre} Repetidora 2`,
            lat: ciudad.lat - offsetLatitud,
            lon: ciudad.lon + offsetLongitud,
            tipo: "repetidora",
            centralPadre: ciudad.idTicker,
            activo: true
        });
    });
    return listaRepetidoras;
}

function toggleMenuAudio() {
    const audioElements = document.querySelectorAll('audio');
    if (audioElements.length === 0) {
        console.warn("No se encontraron elementos de audio en el HTML.");
        alert("No hay elementos de audio configurados en la página.");
        return;
    }
    let modal = document.getElementById('audio-config-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'audio-config-modal';
        modal.style.cssText = `
            position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
            background: #1e293b; color: #f8fafc; padding: 20px; border-radius: 12px;
            box-shadow: 0 10px 25px rgba(0,0,0,0.5); z-index: 10000; width: 90%; max-width: 450px;
            font-family: system-ui, -apple-system, sans-serif;
        `;
        document.body.appendChild(modal);
    }
    let htmlContent = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
            <h3 style="margin: 0; font-size: 1.1rem; color: #38bdf8;">Configuración de Audios</h3>
            <button onclick="document.getElementById('audio-config-modal').style.display='none'" style="background:none; border:none; color:#94a3b8; font-size: 1.2rem; cursor:pointer;">&times;</button>
        </div>
        <p style="font-size: 0.85rem; color: #94a3b8; margin-bottom: 15px;">
            Selecciona un audio del sistema y carga un nuevo archivo (MP3/WAV) para reemplazarlo. IMPORTANTE: Esta función te da accesibilidad a poner el audio que tu gustes, no nos hacemos responsables de los sonidos que tu pongas. Selecciona el botón "Reiniciar originales" si deseas tener de nuevo nuestros sonidos locales.
        </p>
        <div style="max-height: 250px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px;">
    `;
    audioElements.forEach((audio, index) => {
        const audioId = audio.id || `audio_${index}`;
        const currentSrc = audio.src || (audio.querySelector('source') ? audio.querySelector('source').src : 'Sin fuente');
        const fileName = currentSrc.split('/').pop() || 'Personalizado';
        htmlContent += `
            <div style="background: #0f172a; padding: 10px; border-radius: 8px; border: 1px solid #334155;">
                <div style="font-size: 0.9rem; font-weight: 600; margin-bottom: 5px;">
                ID: <span style="color: #cbd5e1;">${audioId}</span>
                </div>
                <div style="font-size: 0.75rem; color: #64748b; margin-bottom: 8px; word-break: break-all;">
                    Actual: ${fileName}
                </div>
                <input type="file" id="file_${audioId}" accept="audio/*" style="font-size: 0.75rem; width: 100%; color: #94a3b8;" 
                       onchange="appModificarAudio(this, '${audioId}')">
            </div>
        `;
    });
    htmlContent += `
        </div>
        <div style="margin-top: 15px; display: flex; justify-content: space-between; align-items: center;">
            <button onclick="restablecerAudiosOriginales()" style="background: #ef4444; color: white; border: none; padding: 8px 14px; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.85rem;">
                <i class="fas fa-undo" style="margin-right: 5px;"></i> Reiniciar Audios Originales
            </button>
            <button onclick="document.getElementById('audio-config-modal').style.display='none'" style="background: #0284c7; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 0.85rem;">Cerrar</button>
        </div>
    `;
    modal.innerHTML = htmlContent;
    modal.style.display = 'block';
}

function appModificarAudio(inputElement, audioId) {
    const file = inputElement.files[0];
    if (!file) return;
    const audioElem = document.getElementById(audioId) || document.querySelector(`audio#${audioId}`) || document.querySelectorAll('audio')[parseInt(audioId.replace('audio_', ''))];
    if (audioElem) {
        const fileURL = URL.createObjectURL(file);
        audioElem.src = fileURL;
        audioElem.load();
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                localStorage.setItem(`sasepa_custom_audio_${audioId}`, e.target.result);
                console.log(`Audio ${audioId} actualizado y guardado correctamente.`);
                alert(`¡Audio "${audioId}" actualizado con éxito!`);
            } catch (err) {
                console.warn("El archivo es demasiado grande para guardarlo en localStorage, pero funcionará en esta sesión.");
                alert(`¡Audio "${audioId}" actualizado para esta sesión!`);
            }
        };
        reader.readAsDataURL(file);
    }
}

function cargarAudiosGuardados() {
    const audioElements = document.querySelectorAll('audio');
    audioElements.forEach((audio, index) => {
        const audioId = audio.id || `audio_${index}`;
        const savedAudio = localStorage.getItem(`sasepa_custom_audio_${audioId}`);
        if (savedAudio) {
            audio.src = savedAudio;
            audio.load();
        }
    });
}
document.addEventListener('DOMContentLoaded', cargarAudiosGuardados);

function restablecerAudiosOriginales() {
    if (!confirm("¿Estás seguro de restablecer los audios originales del sistema? Se eliminarán todas las personalizaciones.")) {
        return;
    }
    const audioElements = document.querySelectorAll('audio');
    audioElements.forEach((audio, index) => {
        const audioId = audio.id || `audio_${index}`;
        localStorage.removeItem(`sasepa_custom_audio_${audioId}`);
    });
    alert("¡Audios restablecidos con éxito! La página se recargará para aplicar los cambios.");
    location.reload();
}

function actualizarCanalesAudio() {
    const chkAlertas = document.getElementById('check-audio-alertas');
    const chkIntensidades = document.getElementById('check-audio-intensidades');
    const chkSensores = document.getElementById('check-audio-sensores');

    if (chkAlertas) CONFIG_AUDIOS.alertas = chkAlertas.checked;
    if (chkIntensidades) CONFIG_AUDIOS.intensidades = chkIntensidades.checked;
    if (chkSensores) CONFIG_AUDIOS.sensores = chkSensores.checked;

    const icono = document.getElementById('icono-audio');
    const boton = document.getElementById('btn-toggle-audio');
    const silenciadoTotal = !CONFIG_AUDIOS.alertas && !CONFIG_AUDIOS.intensidades && !CONFIG_AUDIOS.sensores;
    
    if (silenciadoTotal) {
        if (icono) icono.className = 'fas fa-volume-mute';
        if (boton) boton.style.color = '#ff4d4d';
        sonidoActivado = false;
    } else {
        if (icono) icono.className = 'fas fa-volume-up';
        if (boton) boton.style.color = '#42df04';
        sonidoActivado = true;
    }
}

function inicializarMapa() {
    if (!mapboxgl.accessToken) {
        if (window.MAPBOX_ACCESS_TOKEN) {
            mapboxgl.accessToken = window.MAPBOX_ACCESS_TOKEN;
        } else {
            console.error("Error: Token de Mapbox no detectado.");
            return;
        }
    }
    if (typeof mapboxgl === 'undefined') return;
    const size = 150;
    window.pulsingDot = {
        width: size, 
        height: size, 
        data: new Uint8Array(size * size * 4), 
        color: "255, 0, 0",
        onAdd: function() {
            const canvas = document.createElement('canvas');
            canvas.width = this.width; 
            canvas.height = this.height;
            this.context = canvas.getContext('2d');
        },
        render: function() {
            const duration = 1000;
            const t = (performance.now() % duration) / duration;
            const radius = (size / 2) * 0.3;
            const outerRadius = (size / 2) * 0.7 * t + radius;
            const context = this.context;
            context.clearRect(0, 0, this.width, this.height);
            context.beginPath();
            context.arc(this.width / 2, this.height / 2, outerRadius, 0, Math.PI * 2);
            context.fillStyle = `rgba(${this.color}, ${1 - t})`;
            context.fill();
            context.beginPath();
            context.arc(this.width / 2, this.height / 2, radius, 0, Math.PI * 2);
            context.fillStyle = `rgba(${this.color}, 1)`;
            context.strokeStyle = 'white';
            context.lineWidth = 2 + 4 * (1 - t);
            context.fill(); 
            context.stroke();
            this.data = context.getImageData(0, 0, this.width, this.height).data;
            if (mapUltimo) mapUltimo.triggerRepaint();
            return true;
        }
    };
    if (!mapUltimo) {
        mapUltimo = new mapboxgl.Map({
            container: 'mapa-ultimo-evento',
            style: 'mapbox://styles/mapbox/satellite-streets-v12',
            center: [-98.8525, 17.8322],
            zoom: 5.8,
            interactive: true, 
            attributionControl: false
        });
        mapUltimo.addControl(new mapboxgl.NavigationControl(), 'top-left');
    }
    const cargarTodo = () => {
        if (!mapUltimo.hasImage('dot-epi')) mapUltimo.addImage('dot-epi', pulsingDot, { pixelRatio: 2 });
        if (!mapUltimo.getSource('sensores-alerta')) {
            mapUltimo.addSource('sensores-alerta', { 
                'type': 'geojson', 
                'data': { 'type': 'FeatureCollection', 'features': [] },
                'generateId': false 
            });
            const colorLogic = [
                'case',
                ['boolean', ['feature-state', 'reportando'], false], '#00d4ff',
                ['!=', ['feature-state', 'color'], null], ['feature-state', 'color'],
                ['get', 'color']
            ];
            mapUltimo.addLayer({ 'id': 'layer-sensores-alerta-glow', 'type': 'circle', 'source': 'sensores-alerta', 'paint': { 'circle-radius': 10, 'circle-color': colorLogic, 'circle-blur': 2.5, 'circle-opacity': 0.5 } });
            mapUltimo.addLayer({ 'id': 'layer-sensores-alerta', 'type': 'circle', 'source': 'sensores-alerta', 'paint': { 'circle-radius': 3.5, 'circle-color': colorLogic, 'circle-stroke-width': 0 } });
            mapUltimo.addLayer({ 'id': 'layer-sensores-alerta-reflejo', 'type': 'circle', 'source': 'sensores-alerta', 'paint': { 'circle-radius': 1.8, 'circle-color': 'transparent', 'circle-opacity': 0.7, 'circle-translate': [-1.2, -1.2] } });
        }
        if (!mapUltimo.getSource('ondas')) {
            mapUltimo.addSource('ondas', { 'type': 'geojson', 'data': { 'type': 'FeatureCollection', 'features': [] } });
            mapUltimo.addLayer({
                'id': 'layer-ondas', 
                'type': 'fill', 
                'source': 'ondas',
                'paint': {
                    'fill-color': ['case', ['==', ['get', 'tipo'], 'P'], '#ffffff', ['get', 'color']],
                    'fill-opacity': ['case', ['==', ['get', 'tipo'], 'P'], 0.1, 0.3],
                    'fill-outline-color': ['case', ['==', ['get', 'tipo'], 'P'], '#ffffff', ['get', 'color']]
                }
            });
        }
        if (window.MIS_SENSORES) {
            const sensoresChiapasOffline = ["CH08", "CH09", "CH10", "CH11", "CH12", "CH13"];
            const featuresBase = window.MIS_SENSORES.map((s, index) => {
                const idCorto = (s.id || "").trim().toUpperCase();
                if (sensoresChiapasOffline.includes(idCorto)) {
                    s.activo = false;
                } else {
                    const estadoGuardado = localStorage.getItem(`sasepa_sensor_${idCorto}`);
                    if (estadoGuardado === 'false') {
                        s.activo = false;
                    }
                }

                const colorInicial = (s.activo === false) ? '#a1a1a1' : '#00ff00'; 
                return { 
                    'type': 'Feature', 
                    'id': index,
                    'properties': { 'nombre': s.nombre, 'color': colorInicial }, 
                    'geometry': { 'type': 'Point', 'coordinates': [parseFloat(s.lon), parseFloat(s.lat)] }
                };
            });
            mapUltimo.getSource('sensores-alerta').setData({ 'type': 'FeatureCollection', 'features': featuresBase });
        }
        if (typeof mostrarStatusServidorv8 === 'function') mostrarStatusServidorv8();
        if (typeof mostrarUbicacionUsuario === 'function') mostrarUbicacionUsuario();
    };
    mapUltimo.on('style.load', cargarTodo);
    if (mapUltimo.isStyleLoaded()) cargarTodo();
}

function reporteMasivoCiudades(tiempoLimpieza = 10000) {
    if (!mapUltimo) return;
    const featuresCiudades = ciudadesSasmexBase.map(c => ({
        'type': 'Feature',
        'id': c.id, 
        'properties': { 
            'nombre': c.nombre, 
            'idTicker': c.idTicker,
            'esRepetidora': c.esRepetidora === true 
        }, 
        'geometry': { 'type': 'Point', 'coordinates': [c.lon, c.lat] }
    }));
    const geojsonData = { 'type': 'FeatureCollection', 'features': featuresCiudades };
    if (mapUltimo.getSource('ciudades-telemetria')) {
        mapUltimo.getSource('ciudades-telemetria').setData(geojsonData);
    } else {
        mapUltimo.addSource('ciudades-telemetria', { 'type': 'geojson', 'data': geojsonData });
        mapUltimo.addLayer({
            'id': 'layer-telemetria-circulo',
            'type': 'circle',
            'source': 'ciudades-telemetria',
            'paint': {
                'circle-radius': ['case', ['boolean', ['get', 'esRepetidora'], false], 6, 11],
                'circle-color': ['case', 
                    ['boolean', ['feature-state', 'reportando'], false],
                    ['case', ['boolean', ['get', 'esRepetidora'], false], 'rgba(135, 206, 235, 0.6)', 'rgba(0, 255, 0, 0.4)'],
                    'rgba(0,0,0,0)'
                ],
                'circle-stroke-width': ['case', ['boolean', ['get', 'esRepetidora'], false], 2, 3], 
                'circle-stroke-color': ['case', 
                    ['boolean', ['feature-state', 'reportando'], false],
                    ['case', ['boolean', ['get', 'esRepetidora'], false], '#87ceeb', '#00ff00'],
                    'rgba(0,0,0,0)'
                ],
                'circle-blur': 0.1
            }
        });
    }
    if (CONFIG_AUDIOS.sensores && sonidoActivado) {
        const sRep = document.getElementById('sonidoreportesensor');
        if (sRep) {
            const clon = sRep.cloneNode();
            clon.volume = 0.5;
            clon.play().catch(() => {});
        }
    }
    ciudadesSasmexBase.forEach(c => {
        mapUltimo.setFeatureState({ source: 'ciudades-telemetria', id: c.id }, { reportando: true });
    });
    const tickerEl = document.getElementById('ticker-text');
    if (tickerEl) {
        tickerEl.setAttribute('data-actual-id', 'SISTEMA_MASIVO');
        tickerEl.innerHTML = `<span style="color: #00ff00; font-weight: bold; letter-spacing: 2px;"> [SISTEMA] REPORTE DE ESTACIONES SASMEX </span>`;
    }
    setTimeout(() => {
        if (mapUltimo) {
            ciudadesSasmexBase.forEach(c => {
                mapUltimo.setFeatureState({ source: 'ciudades-telemetria', id: c.id }, { reportando: false });
            });
            
            if (mapUltimo.getSource('ciudades-telemetria')) {
                mapUltimo.getSource('ciudades-telemetria').setData({ 'type': 'FeatureCollection', 'features': [] });
            }
            
            if (tickerEl && tickerEl.getAttribute('data-actual-id') === 'SISTEMA_MASIVO') {
                tickerEl.innerHTML = "";
                tickerEl.removeAttribute('data-actual-id');
            }
        }
    }, tiempoLimpieza);
}

function iniciarEscuchaSismos() {
    if (typeof mqtt === 'undefined') return;
    const audioReporte = new Audio('audio/sonido_reporte.mp3');
    const hostSeguro = '0d0724ae358247cfb3fc53fcabe61af3.s1.eu.hivemq.cloud'; 
    let timerTickerGlobal = null; 
    let intervaloSimulacroNacional = null;
    const opciones = {
        protocol: 'wss',
        host: hostSeguro,
        port: 8884,
        path: '/mqtt',                                                         
        clientId: 'SASEPA_Publico_' + Math.random().toString(16).substr(2, 8),
        clean: true,
        connectTimeout: 5000,
        username: 'rss.sasepa.mx',
        password: 'rss.sasepa.mx',
        rejectUnauthorized: false                                     
    };
    const clienteMQTT = mqtt.connect(opciones);
    clienteMQTT.on('connect', () => {
        clienteMQTT.subscribe('sasepa/monitor/alertas/adminv7/0398cvhhs77ehh6365g', { qos: 0 }, (err) => {
            if (!err) {
                console.log("📡 Conectado y suscrito a SASEPAv1.0.1.");
            }
        });
        clienteMQTT.subscribe('sasepa/comandos/frontend', { qos: 0 });
        clienteMQTT.subscribe('sasepa/estado/sistema/+', { qos: 1 });
        clienteMQTT.subscribe('sasepa/estado/sensores/+', { qos: 1 });
        clienteMQTT.subscribe('sasepa/tsunami/alerta', { qos: 1 });
    });
    clienteMQTT.on('message', (topic, message, packet) => {
        try {
            const rawMsg = message.toString();
            if (!rawMsg) return;
            const d = JSON.parse(rawMsg);
            const esMensajeRetenido = packet && packet.retain === true;
            if (
                topic === 'sasepa/comandos/frontend' ||
                topic.startsWith('sasepa/estado/sistema/') ||
                topic.startsWith('sasepa/estado/sensores/')
            ) {
                if (d.accion === "reporte_general") {
                    registrarLogSensor("SMAEPA", "Reporte difusión ciudades.", "conexion");
                    reporteMasivoCiudades(d.tiempo_limpieza || 10000);
                } else if (d.accion === "reset_total") {
                    resetTotalMapa();
                    ocultarConteoSimulacroNacional();
                    mostrarStatusServidorv8();
                    if (typeof cerrarAlertaTsunami === 'function') cerrarAlertaTsunami();
                    
                    if (window.MIS_SENSORES && mapUltimo) {
                        const featuresActualizadas = window.MIS_SENSORES.map((s, index) => {
                            const activoCheck = s.activo !== false && s.activo !== "false";
                            return { 
                                'type': 'Feature', 
                                'id': index, 
                                'properties': { 
                                    'nombre': s.nombre, 
                                    'color': activoCheck ? '#00ff00' : '#a1a1a1' 
                                }, 
                                'geometry': { 'type': 'Point', 'coordinates': [parseFloat(s.lon), parseFloat(s.lat)] }
                            };
                        });
                        
                        if (mapUltimo.getSource('sensores-alerta')) {
                            mapUltimo.getSource('sensores-alerta').setData({ 'type': 'FeatureCollection', 'features': featuresActualizadas });
                        }

                        window.MIS_SENSORES.forEach((sensor, index) => {
                            const activoCheck = sensor.activo !== false && sensor.activo !== "false";
                            mapUltimo.setFeatureState(
                                { source: 'sensores-alerta', id: index }, 
                                { color: activoCheck ? null : '#a1a1a1', reportando: false }
                            );
                        });
                    }

                    const tickerEl = document.getElementById('ticker-text');
                    if (tickerEl) {
                        tickerEl.innerHTML = "";
                        tickerEl.removeAttribute('data-actual-id');
                    }
                    if (timerTickerGlobal) clearTimeout(timerTickerGlobal);
                } else if (d.accion === "mostrar_simulacro") {
                    mostrarConteoSimulacroNacional();
                    registrarLogSensor("SMAEPA", "Activando cuenta regresiva 2do Simulacro Nacional 2026.", "conexion");
                } else if (d.accion === "ocultar_simulacro") {
                    ocultarConteoSimulacroNacional();
                    registrarLogSensor("SMAEPA", "Desactivando cuenta regresiva del simulacro.", "conexion");
                } else if (d.accion === "reporte_todos_sensores") {
                    audioReporte.currentTime = 0;
                    audioReporte.play().catch(err => console.warn("Audio bloqueado por el navegador:", err));
                    reporteInicialSensores();
                    mostrarStatusServidorv8();          
                    if (window.MIS_SENSORES && mapUltimo) {
                        window.MIS_SENSORES.forEach((sensor, index) => {
                            const activoCheck = sensor.activo !== false && sensor.activo !== "false";
                            mapUltimo.setFeatureState(
                                { source: 'sensores-alerta', id: index }, 
                                { color: activoCheck ? null : '#a1a1a1', reportando: false }
                            );
                        });
                    }
                } else if (d.accion === "reporte_sensor_individual") {
                    if (d.id_sensor) {
                        audioReporte.currentTime = 0;
                        audioReporte.play().catch(err => console.warn("Audio bloqueado por el navegador:", err));
                        registrarLogSensor(d.id_sensor, "Reportándose", "online");
                        animarReporteSensor(d.id_sensor, 8000); 
                    }
                } else if (d.accion === "reporte_ciudad_individual") {
                    if (d.id_ticker && mapUltimo) {
                        const tickerBuscado = d.id_ticker.trim().toUpperCase();
                        const ciudadTarget = ciudadesSasmexBase.find(c => c.idTicker === tickerBuscado || c.nombre.toUpperCase() === tickerBuscado);
                        if (ciudadTarget) {
                            if (CONFIG_AUDIOS.sensores && sonidoActivado) {
                                const sRep = document.getElementById('sonidoreportesensor');
                                if (sRep) {
                                    const clon = sRep.cloneNode();
                                    clon.volume = 0.4;
                                    clon.play().catch(() => {});
                                }
                            }
                            const esRep = ciudadTarget.esRepetidora === true;
                            const featureNueva = {
                                'type': 'Feature',
                                'id': ciudadTarget.id, 
                                'properties': { 
                                    'nombre': ciudadTarget.nombre, 
                                    'idTicker': ciudadTarget.idTicker,
                                    'esRepetidora': esRep
                                }, 
                                'geometry': { 'type': 'Point', 'coordinates': [ciudadTarget.lon, ciudadTarget.lat] }
                            };
                            if (!mapUltimo.getSource('ciudades-telemetria')) {
                                mapUltimo.addSource('ciudades-telemetria', { 
                                    'type': 'geojson', 
                                    'data': { 'type': 'FeatureCollection', 'features': [featureNueva] } 
                                });
                                mapUltimo.addLayer({
                                    'id': 'layer-telemetria-circulo', 
                                    'type': 'circle', 
                                    'source': 'ciudades-telemetria',
                                    'paint': {
                                        'circle-radius': ['case', ['boolean', ['get', 'esRepetidora'], false], 6, 11],
                                        'circle-color': ['case', 
                                            ['boolean', ['feature-state', 'reportando'], false],
                                            ['case', ['boolean', ['get', 'esRepetidora'], false], 'rgba(135, 206, 235, 0.6)', 'rgba(0, 255, 0, 0.4)'],
                                            'rgba(0,0,0,0)'
                                        ], 
                                        'circle-stroke-width': ['case', ['boolean', ['get', 'esRepetidora'], false], 2, 3], 
                                        'circle-stroke-color': ['case', 
                                            ['boolean', ['feature-state', 'reportando'], false],
                                            ['case', ['boolean', ['get', 'esRepetidora'], false], '#87ceeb', '#00ff00'],
                                            'rgba(0,0,0,0)'
                                        ], 
                                        'circle-blur': 0.1
                                    }
                                });
                            } else {
                                const dataActual = mapUltimo.getSource('ciudades-telemetria')._data;
                                const filtrados = dataActual.features.filter(f => f.id !== ciudadTarget.id);
                                filtrados.push(featureNueva);
                                mapUltimo.getSource('ciudades-telemetria').setData({
                                    'type': 'FeatureCollection',
                                    'features': filtrados
                                });
                            }
                            mapUltimo.setFeatureState({ source: 'ciudades-telemetria', id: ciudadTarget.id }, { reportando: true });
                            const tickerEl = document.getElementById('ticker-text');
                            if (tickerEl) {
                                const tipoTag = esRep ? "REPETIDORA" : "CENTRAL";
                                tickerEl.setAttribute('data-actual-id', ciudadTarget.idTicker);
                                tickerEl.innerHTML = `<span style="color: ${esRep ? '#87ceeb' : '#00ff00'}; font-weight: bold; letter-spacing: 1px;"> [${tipoTag}] ${ciudadTarget.nombre} Reportándose </span>`;
                            }
                            registrarLogSensor(ciudadTarget.idTicker, esRep ? "Antena repetidora reportándose." : "Central de difusión reportándose.", "online");
                            setTimeout(() => {
                                if (mapUltimo && mapUltimo.getSource('ciudades-telemetria')) {
                                    mapUltimo.setFeatureState({ source: 'ciudades-telemetria', id: ciudadTarget.id }, { reportando: false });
                                    const dataActual = mapUltimo.getSource('ciudades-telemetria')._data;
                                    const featuresRestantes = dataActual.features.filter(f => f.id !== ciudadTarget.id);
                                    mapUltimo.getSource('ciudades-telemetria').setData({
                                        'type': 'FeatureCollection',
                                        'features': featuresRestantes
                                    });
                                    if (tickerEl && tickerEl.getAttribute('data-actual-id') === ciudadTarget.idTicker) {
                                        tickerEl.innerHTML = "";
                                        tickerEl.removeAttribute('data-actual-id');
                                    }
                                }
                            }, 4000);
                        }
                    }
                } 
                else if (d.accion === "activar_ciudades_fuerte") {
                    registrarLogSensor("SASEPA", "Alerta Crítica a todas las ciudades de difusión", "alerta");
                    let cuadro = document.getElementById('cuadro-ciudades');
                    if (!cuadro) {
                        cuadro = document.createElement('div'); cuadro.id = 'cuadro-ciudades';
                        document.body.appendChild(cuadro);
                    }
                    cuadro.style.display = "block";
                    const leyendaCerrada = document.querySelector('.leyenda')?.classList.contains('hidden');
                    if (leyendaCerrada) {
                        cuadro.classList.add('leyenda-oculta');
                    } else {
                        cuadro.classList.remove('leyenda-oculta');
                    }
                    const dynamicFontSize = leyendaCerrada ? "12px" : "10px";
                    const ciudadesSasmex = [
                        { nombre: "Morelia", lat: 19.7006, lon: -101.1864 },
                        { nombre: "CDMX", lat: 19.4326, lon: -99.1332 },
                        { nombre: "Toluca", lat: 19.2826, lon: -99.6557 },
                        { nombre: "Puebla", lat: 19.0414, lon: -98.2063 },
                        { nombre: "Cuernavaca", lat: 18.9261, lon: -99.2307 },
                        { nombre: "Oaxaca", lat: 17.0732, lon: -96.7266 },
                        { nombre: "Chilpancingo", lat: 17.5513, lon: -99.5005 },
                        { nombre: "Acapulco", lat: 16.8531, lon: -99.8237 },
                        { nombre: "Colima", lat: 19.2433, lon: -103.7247 },
                        { nombre: "Guadalajara", lat: 20.66682, lon: -103.39182 },
                        { nombre: "Chiapas", lat: 16.75693, lon: -93.12924 }
                    ];
                    let htmlInterno = `<div style="font-size:9px; font-weight:bold; border-bottom:1px solid #444; margin-bottom:8px; padding-bottom:4px; text-align:center; color:#aaa; letter-spacing:1px;">INTENSIDAD ESTIMADA</div>`;
                    const featuresCiudades = ciudadesSasmex.map(c => {
                        htmlInterno += `
                            <div style="display:flex; justify-content:space-between; margin-bottom:4px; align-items:center; width: 100%;">
                                <span style="color:#eee; font-size:${dynamicFontSize}; font-weight:500;">${c.nombre}</span>
                                <span style="color:#ff0000; font-size:${dynamicFontSize}; font-weight:900;">Fuerte 🔴</span>
                            </div>`;
                        return {
                            'type': 'Feature',
                            'properties': { 'nombre': c.nombre, 'color': '#ff0000' },
                            'geometry': { 'type': 'Point', 'coordinates': [c.lon, c.lat] }
                        };
                    });
                    cuadro.innerHTML = htmlInterno;
                    const geojsonData = { 'type': 'FeatureCollection', 'features': featuresCiudades };
                    if (mapUltimo) {
                        if (mapUltimo.getSource('ciudades-difusion')) {
                            mapUltimo.getSource('ciudades-difusion').setData(geojsonData);
                        } else {
                            mapUltimo.addSource('ciudades-difusion', { 'type': 'geojson', 'data': geojsonData });
                            mapUltimo.addLayer({
                                'id': 'layer-ciudades-circulo',
                                'type': 'circle',
                                'source': 'ciudades-difusion',
                                'paint': {
                                    'circle-radius': 9,
                                    'circle-color': 'rgba(0,0,0,0)', 
                                    'circle-stroke-width': 3, 
                                    'circle-stroke-color': ['get', 'color'],
                                    'circle-blur': 0.1
                                }
                            });
                        }

                        if (window.intervaloAnimacionCiudades) clearInterval(window.intervaloAnimacionCiudades);
                        let radioCreciendo = true;
                        window.intervaloAnimacionCiudades = setInterval(() => {
                            if (!mapUltimo || !mapUltimo.getLayer('layer-ciudades-circulo')) return;
                            try {
                                let radioActual = mapUltimo.getPaintProperty('layer-ciudades-circulo', 'circle-radius') || 9;
                                if (radioCreciendo) {
                                    radioActual += 0.5;
                                    if (radioActual >= 15) radioCreciendo = false;
                                } else {
                                    radioActual -= 0.5;
                                    if (radioActual <= 7) radioCreciendo = true;
                                }
                                mapUltimo.setPaintProperty('layer-ciudades-circulo', 'circle-radius', radioActual);
                            } catch (e) {}
                        }, 60);
                    }
                    if (sonidoActivado) {
                        const sFuerteAudio = document.getElementById('sonidointensidadfuerte');
                        const sGralFuerte = document.getElementById('sonidoEventoFuerte');
                        if (CONFIG_AUDIOS.intensidades && sFuerteAudio) {
                            sFuerteAudio.loop = false;
                            sFuerteAudio.currentTime = 0;
                            sFuerteAudio.play().catch(e => {});
                        }
                        if (CONFIG_AUDIOS.alertas && sGralFuerte) {
                            setTimeout(() => {
                                sGralFuerte.loop = false;
                                sGralFuerte.currentTime = 0;
                                sGralFuerte.play().catch(e => {});
                            }, 800);
                        }
                    }
                    const banner = document.getElementById('alert-container');
                    const bannerBg = document.getElementById('banner-bg');
                    const titleEl = document.getElementById('alert-title');
                    const zoneEl = document.getElementById('alert-zone');
                    const magEl = document.getElementById('alert-mag');
                    if (bannerBg) {
                        bannerBg.style.background = "linear-gradient(180deg, #dd1313 0%, #ff0000 100%)";
                        bannerBg.classList.add('fuerte-glow');
                    }
                    if (titleEl) titleEl.textContent = "SISMO DETECTADO";
                    if (zoneEl) zoneEl.textContent = "DISPARO EASAS";
                    if (magEl) { 
                        magEl.textContent = "Alerta Crítica"; 
                        magEl.style.color = "#ff0000"; 
                    }
                    if (banner) banner.style.display = 'block';

                    if (window.timeoutCierreCiudadesFuerte) clearTimeout(window.timeoutCierreCiudadesFuerte);
                    window.timeoutCierreCiudadesFuerte = setTimeout(() => {
                        if (banner) banner.style.display = 'none';
                        if (bannerBg) bannerBg.classList.remove('fuerte-glow', 'moderado-glow');
                        if (cuadro) cuadro.style.display = 'none';
                        if (window.intervaloAnimacionCiudades) {
                            clearInterval(window.intervaloAnimacionCiudades);
                            window.intervaloAnimacionCiudades = null;
                        }
                        if (mapUltimo && mapUltimo.getSource('ciudades-difusion')) {
                            mapUltimo.getSource('ciudades-difusion').setData({ 'type': 'FeatureCollection', 'features': [] });
                        }
                        registrarLogSensor("SASEPA", "Finalizó el tiempo de la activación general de ciudades.", "conexion");
                    }, 600000);
                } else if (d.accion === "mensaje_personalizado") {
                    if (d.id && d.texto) {
                        const idLimpio = d.id.trim().toUpperCase();
                        const textoLimpio = d.texto.trim();
                        const tickerEl = document.getElementById('ticker-text');
                        if (tickerEl) {
                            tickerEl.setAttribute('data-actual-id', `CUSTOM_${idLimpio}`);
                            tickerEl.innerHTML = `<span style="color: #00ff00; font-weight: bold; letter-spacing: 1px;"> ${idLimpio}: ${textoLimpio} </span>`;
                        }
                        registrarLogSensor(idLimpio, textoLimpio, "conexion");
                        setTimeout(() => {
                            if (tickerEl && tickerEl.getAttribute('data-actual-id') === `CUSTOM_${idLimpio}`) {
                                tickerEl.innerHTML = "";
                                tickerEl.removeAttribute('data-actual-id');
                            }
                        }, 4000);
                    }
                } else if (d.accion === "cambiar_estado_sensor") {
                    if (d.id_sensor && window.MIS_SENSORES) {
                        const idBuscado = d.id_sensor.trim().toUpperCase();
                        const idx = window.MIS_SENSORES.findIndex(s => (s.id || "").trim().toUpperCase() === idBuscado);
                        if (idx !== -1) {
                            window.MIS_SENSORES[idx].activo = d.activo;
                            localStorage.setItem(`sasepa_sensor_${idBuscado}`, d.activo);

                            if (d.activo === false) {
                                registrarLogSensor(idBuscado, "FUERA DE SERVICIO", "desconectado");
                            } else {
                                registrarLogSensor(idBuscado, "EN SERVICIO.", "online");
                            }

                            if (!esMensajeRetenido) {
                                const tickerEl = document.getElementById('ticker-text');
                                if (tickerEl) {
                                    if (timerTickerGlobal) clearTimeout(timerTickerGlobal);
                                    if (d.activo === false) {
                                        tickerEl.innerHTML = `<span style="color: #a1a1a1; font-weight: bold; letter-spacing: 1px;">${idBuscado}: FUERA DE SERVICIO</span>`;
                                    } else {
                                        tickerEl.innerHTML = `<span style="color: #00ff00; font-weight: bold; letter-spacing: 1px;">${idBuscado}: EN SERVICIO</span>`;
                                    }
                                    timerTickerGlobal = setTimeout(() => { tickerEl.innerHTML = ""; }, 10000);
                                }
                            }

                            if (mapUltimo && mapUltimo.getSource('sensores-alerta')) {
                                const featuresActualizadas = window.MIS_SENSORES.map((s, index) => {
                                    const activoCheck = s.activo !== false && s.activo !== "false";
                                    const colorInicial = activoCheck ? '#00ff00' : '#a1a1a1';
                                    return { 
                                        'type': 'Feature', 
                                        'id': index, 
                                        'properties': { 'nombre': s.nombre, 'color': colorInicial }, 
                                        'geometry': { 'type': 'Point', 'coordinates': [parseFloat(s.lon), parseFloat(s.lat)] }
                                    };
                                });
                                mapUltimo.getSource('sensores-alerta').setData({ 'type': 'FeatureCollection', 'features': featuresActualizadas });
                                mapUltimo.setFeatureState(
                                    { source: 'sensores-alerta', id: idx }, 
                                    { color: d.activo ? null : '#a1a1a1', reportando: false }
                                );
                            }
                        }
                    }
                } else if (d.accion === "sistema_offline") {
                    const regionObjetivo = d.region ? d.region.trim().toUpperCase() : "TODOS";
                    const tickerEl = document.getElementById('ticker-text');
                    
                    if (regionObjetivo === "TODOS") {
                        if (tickerEl) tickerEl.innerHTML = '<span style="color: red; font-weight: bold; letter-spacing: 2px;">SYSTEM OFFLINE</span>';
                        registrarLogSensor("sasepa.net.v8", "El servidor remoto reporta desconexión global.", "desconectado");
                    } else {
                        if (tickerEl && !esMensajeRetenido) {
                            tickerEl.innerHTML = `<span style="color: red; font-weight: bold; letter-spacing: 2px;">OFFLINE: REGIÓN ${regionObjetivo}</span>`;
                            setTimeout(() => { tickerEl.innerHTML = ""; }, 10000);
                        }
                        registrarLogSensor("sasepa.net.v8", `Región ${regionObjetivo} fuera de servicio.`, "desconectado");
                    }

                    if (window.MIS_SENSORES && mapUltimo) {
                        window.MIS_SENSORES.forEach((sensor) => {
                            const idSensorUpper = (sensor.id || "").trim().toUpperCase();
                            if (regionObjetivo === "TODOS" || idSensorUpper.includes(regionObjetivo)) {
                                sensor.activo = false; 
                                localStorage.setItem(`sasepa_sensor_${sensor.id}`, false);
                            }
                        });

                        const featuresActualizadas = window.MIS_SENSORES.map((s, index) => {
                            const activoCheck = s.activo !== false && s.activo !== "false";
                            const colorInic = activoCheck ? '#00ff00' : '#a1a1a1';
                            return {
                                'type': 'Feature', 
                                'id': index, 
                                'properties': { 'nombre': s.nombre, 'color': colorInic }, 
                                'geometry': { 'type': 'Point', 'coordinates': [parseFloat(s.lon), parseFloat(s.lat)] }
                            };
                        });
                        
                        mapUltimo.getSource('sensores-alerta').setData({ 
                            'type': 'FeatureCollection', 
                            'features': featuresActualizadas 
                        });

                        window.MIS_SENSORES.forEach((sensor, index) => {
                            const idSensorUpper = (sensor.id || "").trim().toUpperCase();
                            if (regionObjetivo === "TODOS" || idSensorUpper.includes(regionObjetivo)) {
                                mapUltimo.setFeatureState({ source: 'sensores-alerta', id: index }, { color: '#a1a1a1', reportando: false });
                            }
                        });
                    }
                } else if (d.accion === "sistema_online") {
                    const regionObjetivo = d.region ? d.region.trim().toUpperCase() : "TODOS";
                    const tickerEl = document.getElementById('ticker-text');
                    const sensoresChiapasOffline = ["CH07", "CH08", "CH09", "CH10", "CH11", "CH12", "CH13"];
                    
                    if (tickerEl) tickerEl.innerHTML = "";
                    if (timerTickerGlobal) clearTimeout(timerTickerGlobal);
                    registrarLogSensor("sasepa.net.v8", `Restableciendo servicio para: ${regionObjetivo}...`, "conexion");

                    if (window.MIS_SENSORES && mapUltimo) {
                        window.MIS_SENSORES.forEach((sensor) => {
                            const idSensorUpper = (sensor.id || "").trim().toUpperCase();
                            if (regionObjetivo === "TODOS" || idSensorUpper.includes(regionObjetivo)) {
                                const esChiapasOffline = sensoresChiapasOffline.includes(idSensorUpper);
                                sensor.activo = !esChiapasOffline; 
                                localStorage.setItem(`sasepa_sensor_${sensor.id}`, sensor.activo);
                            }
                        });

                        const featuresActualizadas = window.MIS_SENSORES.map((s, index) => {
                            const activoCheck = s.activo !== false && s.activo !== "false";
                            const colorInic = activoCheck ? '#00ff00' : '#a1a1a1';
                            return {
                                'type': 'Feature', 
                                'id': index, 
                                'properties': { 'nombre': s.nombre, 'color': colorInic }, 
                                'geometry': { 'type': 'Point', 'coordinates': [parseFloat(s.lon), parseFloat(s.lat)] }
                            };
                        });
                        
                        mapUltimo.getSource('sensores-alerta').setData({ 
                            'type': 'FeatureCollection', 
                            'features': featuresActualizadas 
                        });

                        window.MIS_SENSORES.forEach((sensor, index) => {
                            const idSensorUpper = (sensor.id || "").trim().toUpperCase();
                            if (regionObjetivo === "TODOS" || idSensorUpper.includes(regionObjetivo)) {
                                const activoCheck = sensor.activo !== false && sensor.activo !== "false";
                                mapUltimo.setFeatureState({ source: 'sensores-alerta', id: index }, { color: activoCheck ? null : '#a1a1a1', reportando: false });
                            }
                        });
                    }

                    if (!esMensajeRetenido) {
                        audioReporte.currentTime = 0;
                        audioReporte.play().catch(err => console.warn("Audio bloqueado por el navegador:", err));
                        reporteInicialSensores();
                        if (typeof mostrarStatusServidorv8 === 'function') mostrarStatusServidorv8();
                    }
                }
                return; 
            }

            if (topic === 'sasepa/tsunami/alerta') {
                if (d.activa === false) {
                    cerrarAlertaTsunami();
                } else {
                    registrarLogSensor("PTWC/TSUNAMI", `${d.nivel || 'Alerta'} | Estados: ${(d.estados || []).join(', ')}`, "alerta");
                    ejecutarAlertaTsunami(d);
                }
                return;
            }
            
            if (topic === 'sasepa/monitor/alertas/adminv7/0398cvhhs77ehh6365g') {
                if (!d || !d.fecha) return;
                
                const identificadorEntrante = d.identificador || `${d.fecha}|${d.zona}`;
                const alertaAtendidaGuardada = localStorage.getItem('atendida');
                if (alertaAtendidaGuardada === identificadorEntrante || ultimaAlertaId === identificadorEntrante) {
                    return;
                }
                
                const timestampInicio = d.timestamp_inicio || new Date(d.fecha).getTime();
                const tiempoTranscurridoMs = Date.now() - timestampInicio;
                
                if (!isNaN(timestampInicio) && (tiempoTranscurridoMs > 600000)) {
                    return;
                }

                if (window.MIS_SENSORES) {
                    window.MIS_SENSORES.forEach((sensor) => {
                        const idClean = (sensor.id || "").trim().toUpperCase();
                        const estadoGuardado = localStorage.getItem(`sasepa_sensor_${idClean}`);
                        if (estadoGuardado === "false") {
                            sensor.activo = false;
                        } else if (estadoGuardado === "true") {
                            sensor.activo = true;
                        }
                    });
                }

                if (d.sensor && window.MIS_SENSORES) {
                    const idSismo = d.sensor.trim().toUpperCase();
                    if (idSismo !== "SASMEX") {
                        const sensorOrigen = window.MIS_SENSORES.find(
                            s => (s.id || "").trim().toUpperCase() === idSismo || (s.nombre || "").trim().toUpperCase() === idSismo
                        );
                        if (sensorOrigen && sensorOrigen.activo === false) {
                            console.warn(`🚫 Sismo ignorado: el sensor ${idSismo} está apagado (fuera de servicio).`);
                            return;
                        }
                    }
                }

                bloqueoPorAlerta = false;

                const datosNormalizados = {
                    lat: d.coordenadas?.latitud || d.lat || 0,
                    lon: d.coordenadas?.longitud || d.lon || 0,
                    intensidad: d.intensidad || "Evento Menor",
                    zona: d.zona || "Zona indeterminada",
                    fecha: d.fecha || new Date().toISOString(),
                    timestamp_inicio: timestampInicio,
                    esSimulacion: !!d.esSimulacion,
                    sensor: d.sensor || "SASMEX",
                    identificador: identificadorEntrante
                };
                localStorage.setItem('sasepa_sismo_activo_persistente', JSON.stringify({
                    datos: datosNormalizados,
                    timestampRecepcion: Date.now()
                }));

                if (window.MIS_SENSORES && mapUltimo) {
                    window.MIS_SENSORES.forEach((s, index) => {
                        const activoCheck = s.activo !== false && s.activo !== "false";
                        if (!activoCheck) {
                            mapUltimo.setFeatureState({ source: 'sensores-alerta', id: index }, { color: '#a1a1a1' });
                        } else {
                            mapUltimo.setFeatureState({ source: 'sensores-alerta', id: index }, { color: null });
                        }
                    });
                }

                const id = datosNormalizados.identificador;
                ultimaAlertaId = id;
                lastSyncTime = Date.now();
                registrarLogSensor(d.sensor || "#TenemosSismo", `Región: ${d.zona} | Intensidad: ${d.intensidad}`, "alerta");
                try { agregarAlHistorial(datosNormalizados); } catch (err) {}
                ejecutarNuevaAlerta(datosNormalizados, true);
            }
        } catch (error) {
            console.error("Error al procesar MQTT:", error);
        }
    });

    clienteMQTT.on('error', (err) => { console.error("MQTT Error:", err); });
    clienteMQTT.on('close', () => { console.warn("MQTT Cerrado"); });
}

function ejecutarNuevaAlerta(d, permitirAcciones = false) {
    if (window.intervaloETA) {
        clearInterval(window.intervaloETA);
        window.intervaloETA = null;
    }

    function emitirAlertaVoz(segsETA, intLocal) {
        if (!intLocal || intLocal.toUpperCase() === "IMPERCEPTIBLE") return;
        if (!('speechSynthesis' in window)) return;
        if (segsETA > 0 && segsETA < 4) return;

        let texto = "";
        if (segsETA <= 0) {
            texto = "Sismo ocurriendo ahora en tu ubicación.";
        } else if (intLocal.toUpperCase() === "ALERTA CRÍTICA") {
            texto = `Alerta sísmica. Sentirás sismo Fuerte en ${segsETA} segundos.`;
        } else {
            texto = `Sentirás el sismo en ${segsETA} segundos.`;
        }

        window.speechSynthesis.cancel();

        const mensaje = new SpeechSynthesisUtterance(texto);
        mensaje.lang = 'es-MX';
        mensaje.rate = 1.30;
        mensaje.pitch = 1.0;
        
        const voces = window.speechSynthesis.getVoices();
        const vozMX = voces.find(v => v.lang && (v.lang.includes('es-MX') || v.lang.includes('es_MX')));
        if (vozMX) mensaje.voice = vozMX;

        mensaje.onend = () => {
            window.speechSynthesis.cancel();
        };

        window.speechSynthesis.speak(mensaje);
    }

    const intInput = (d.intensidad || "").toUpperCase();
    let esSeveroVisual = (intInput.includes("SEVERE") || intInput.includes("SEVERO") || intInput.includes("ALERTA SÍSMICA"));
    let tipoAnterior = window.tipoOrigenActual || "Moderate";
    
    if (!esSeveroVisual) {
        window.sismoMenorEnProgreso = true;
    }

    if (esSeveroVisual) {
        window.tipoOrigenActual = "Severe";
    } else {
        window.tipoOrigenActual = "Moderate";
    }

    let sismoLat = 0;
    let sismoLon = 0;
    
    const nombreSensorReportado = (d.sensor || d.zona || "").trim().toUpperCase();
    if (typeof MIS_SENSORES !== 'undefined' && MIS_SENSORES.length > 0) {
        const sensorEncontrado = MIS_SENSORES.find(s => {
            const idS = (s.id || "").trim().toUpperCase();
            const nomS = (s.nombre || "").trim().toUpperCase();
            return idS === nombreSensorReportado || nomS === nombreSensorReportado || nombreSensorReportado.includes(idS);
        });

        if (sensorEncontrado && sensorEncontrado.lat && sensorEncontrado.lon) {
            sismoLat = parseFloat(sensorEncontrado.lat);
            sismoLon = parseFloat(sensorEncontrado.lon);
        }
    }

    if (sismoLat === 0 && sismoLon === 0) {
        sismoLat = parseFloat(d.lat || d.coordenadas?.latitud || 0);
        sismoLon = parseFloat(d.lon || d.coordenadas?.longitud || 0);
    }

    if (sismoLat === 0 && sismoLon === 0 && window.memoriaLat !== 0) {
        sismoLat = window.memoriaLat;
        sismoLon = window.memoriaLon;
    } else if (sismoLat !== 0 || sismoLon !== 0) {
        window.memoriaLat = sismoLat;
        window.memoriaLon = sismoLon;
    }

    let colorOndaDinamico = esSeveroVisual ? '#ff0000' : '#a9f135';
    let distanciaKM = 0;
    
    function sCoordinateMatch() { return sismoLat !== 0 && sismoLon !== 0; }

    if (userCoords && sCoordinateMatch()) {
        distanciaKM = calcularDistancia(userCoords[1], userCoords[0], sismoLat, sismoLon);
    }
    
    let intensidadLocal = "Imperceptible";
    let colorPercepcion = "#40f184";
    let distFinal = distanciaKM.toFixed(0);
    let esAlertaCritica = false;
    
    if (userCoords && sCoordinateMatch()) {
        if (esSeveroVisual) {
            if (distanciaKM < 540) {
                intensidadLocal = "Alerta Crítica";
                colorPercepcion = "#ff0000";
                esAlertaCritica = true;
            } else if (distanciaKM <= 987) {
                intensidadLocal = "Ligero/Moderado";
                colorPercepcion = "#a9f135";
            } else {
                intensidadLocal = "Imperceptible";
                colorPercepcion = "#40f184";
            }
        } else {
            if (distanciaKM < 110) {
                intensidadLocal = "Ligero/Moderado";
                colorPercepcion = "#a9f135";
            } else {
                intensidadLocal = "Imperceptible";
                colorPercepcion = "#40f184";
            }
        }
    }

    let esUbicacionFuerte = (intensidadLocal === "Alerta Crítica" || esAlertaCritica);

    function renderizarBannerVisual() {
        const banner = document.getElementById('alert-container');
        const bannerBg = document.getElementById('banner-bg');
        const titleEl = document.getElementById('alert-title');
        const zoneEl = document.getElementById('alert-zone');
        const magEl = document.getElementById('alert-mag');
        const etaEl = document.getElementById('alert-eta');
        const percepcionEl = document.getElementById('alert-percepcion');
        const alertFecha = document.getElementById('alert-fecha');
        
        if (alertFecha) {
            const ahora = new Date();
            const dia = String(ahora.getDate()).padStart(2, '0');
            const mes = String(ahora.getMonth() + 1).padStart(2, '0');
            const anio = ahora.getFullYear();
            const horas = String(ahora.getHours()).padStart(2, '0');
            const minutos = String(ahora.getMinutes()).padStart(2, '0');
            const segundos = String(ahora.getSeconds()).padStart(2, '0');
            
            alertFecha.textContent = d.fecha || `${dia}/${mes}/${anio} ${horas}:${minutos}:${segundos}`;
        }
        
        if (bannerBg) bannerBg.classList.remove('fuerte-glow', 'moderado-glow');
        
        if (!esSeveroVisual) {
            const ticker = document.getElementById('ticker-text');
            if (ticker) {
                const nombreAMostrar = d.sensor || d.zona || "SENSOR";
                ticker.innerHTML = `<b style="color: #ffffff;">${nombreAMostrar.toUpperCase()}: #TenemosSismo </b>`;
                ticker.style.opacity = "1";
            }
        }
        
        if (percepcionEl) {
            if (etaEl) {
                etaEl.style.color = colorPercepcion;
                if (etaEl.parentElement) etaEl.parentElement.style.color = colorPercepcion;
            }
            percepcionEl.innerHTML = `<span style="color: ${colorPercepcion}">Intensidad en tu ubicación: ${intensidadLocal.toUpperCase()}</span> <br>
                                    <span style="color: #bbb; font-size: 0.9em;">Distancia al epicentro: ${distFinal} km</span>`;
        }
        
        let textoFinal = esSeveroVisual ? "Alerta Crítica" : "Evento Menor";
        let colorTextoOrigen = esSeveroVisual ? "#ff0000" : "#a9f135";
        
        if (bannerBg) {
            if (esUbicacionFuerte) {
                bannerBg.style.background = "linear-gradient(180deg, #dd1313 0%, #ff0000 100%)";
                bannerBg.classList.add('fuerte-glow');
            } else {
                bannerBg.style.background = "linear-gradient(180deg, #a9f135 0%, #689621 100%)";
                bannerBg.classList.add('moderado-glow');
            }
        }
        
        if (titleEl) titleEl.textContent = d.esSimulacion ? "SIMULACION" : (esAlertaCritica ? "ALERTA CRÍTICA" : "SISMO DETECTADO");
        if (banner) banner.style.display = 'block';
        if (zoneEl) zoneEl.textContent = d.zona || '--';
        if (magEl) { magEl.textContent = textoFinal; magEl.style.color = colorTextoOrigen; }
        
        if (esUbicacionFuerte) {
            let panicOverlay = document.getElementById('panic-overlay');
            if (!panicOverlay) {
                panicOverlay = document.createElement('div');
                panicOverlay.id = 'panic-overlay';
                panicOverlay.className = 'modo-panico';
                document.getElementById('app-content').appendChild(panicOverlay);
            }
        }
    }
    let sismoActivoExistente = null;
    if (window.sismosActivos && window.sismosActivos.length > 0) {
        sismoActivoExistente = window.sismosActivos.find(s => {
            let esMismoSensorExacto = (s.zonaReporte && s.zonaReporte === d.zona);
            let tiempoTranscurridoSecs = (Date.now() - s.inicio) / 1000;
            let esSismoPrevioFuerte = (window.tipoOrigenActual === "Severe" || s.colorS === '#ff0000');
            if (esSismoPrevioFuerte && !esMismoSensorExacto) {
                return false; 
            }

            return esMismoSensorExacto && tiempoTranscurridoSecs < 15;
        });
    }

    let esMismoSismo = !!sismoActivoExistente;

    function arrancarOActualizarETA(esEscalacion = false) {
        const etaEl = document.getElementById('alert-eta');
        if (!etaEl) return;

        const coordsDestino = userCoords || [
            parseFloat(localStorage.getItem('sasepa_lon')) || -99.1332,
            parseFloat(localStorage.getItem('sasepa_lat')) || 19.4326
        ];

        if (!sCoordinateMatch()) {
            etaEl.textContent = "--";
            return;
        }

        const VELOCIDAD_ONDA_S = 3.4; 
        const ADELANTO_ONDA_MAPA = 30; 

        const dist = calcularDistancia(coordsDestino[1], coordsDestino[0], sismoLat, sismoLon);
        const tiempoViajeTotalSegs = dist / VELOCIDAD_ONDA_S;
        const inicioOndaMapaMs = Date.now() - ((tiempoDesfase + ADELANTO_ONDA_MAPA) * 1000);
        const calcularSegundosRestantes = () => {
            const transcurridoSegs = (Date.now() - inicioOndaMapaMs) / 1000;
            return Math.ceil(tiempoViajeTotalSegs - transcurridoSegs);
        };

        let segs = (esEscalacion && window.segundosRestantesETA !== undefined && window.segundosRestantesETA > 0)
            ? window.segundosRestantesETA
            : calcularSegundosRestantes();

        etaEl.textContent = segs > 0 ? segs : "0";

        if (permitirAcciones && sonidoActivado) {
            emitirAlertaVoz(segs, intensidadLocal);
        }

        let yaAnuncioLlegada = segs <= 0;
        let ultimoSegundoVoz = segs;

        if (window.intervaloETA) clearInterval(window.intervaloETA);

        window.intervaloETA = setInterval(() => {
            segs = calcularSegundosRestantes();
            window.segundosRestantesETA = segs;
            etaEl.textContent = segs > 0 ? segs : "0";

            if (segs <= 0 && !yaAnuncioLlegada) {
                yaAnuncioLlegada = true;
                if (permitirAcciones && sonidoActivado) {
                    emitirAlertaVoz(0, intensidadLocal);
                }
            } else if (segs > 0 && (ultimoSegundoVoz - segs) >= 6) {
                ultimoSegundoVoz = segs;
                if (permitirAcciones && sonidoActivado) {
                    emitirAlertaVoz(segs, intensidadLocal);
                }
            }

            if (segs < -15) {
                clearInterval(window.intervaloETA);
                window.intervaloETA = null;
                window.segundosRestantesETA = null;
            }
        }, 250);
    }
    
    let esEscalacionSevera = esMismoSismo && (tipoAnterior === "Moderate" && window.tipoOrigenActual === "Severe");
    let tiempoDesfase = 0;
    if (d.timestamp_inicio) {
        let tsInicioCorr = d.timestamp_inicio < 9999999999 ? d.timestamp_inicio * 1000 : d.timestamp_inicio;
        tiempoDesfase = (Date.now() - tsInicioCorr) / 1000;
    }
    if (tiempoDesfase < 0 || isNaN(tiempoDesfase)) tiempoDesfase = 0;

    if (esMismoSismo && sismoActivoExistente) {
        if (esSeveroVisual) {
            sismoActivoExistente.colorS = '#ff0000';
            window.colorOndaSActualPersistente = '#ff0000';
        }

        if (esUbicacionFuerte) {
            const audiosAQuitar = ['sonidoEvento', 'sonidointensidadleve', 'sonidointensidadmoderado'];
            audiosAQuitar.forEach(id => { const a = document.getElementById(id); if(a) { a.pause(); a.currentTime = 0; }});
            if (permitirAcciones && sonidoActivado) {
                const sGralFuerte = document.getElementById('sonidoEventoFuerte');
                const sIntFuerte = document.getElementById('sonidointensidadfuerte');
                const sGralDebil = document.getElementById('sonidoEvento');
                const sMod = document.getElementById('sonidointensidadmoderado');
                if (CONFIG_AUDIOS.alertas) {
                    let sonidoGral = esUbicacionFuerte ? sGralFuerte : sGralDebil;
                    if (sonidoGral && sonidoGral.paused) { sonidoGral.loop = false; sonidoGral.play().catch(e => {}); }
                }
                if (CONFIG_AUDIOS.intensidades) {
                    let sonidoInt = esUbicacionFuerte ? sIntFuerte : sMod;
                    if (sonidoInt && sonidoInt.paused) { sonidoInt.loop = false; sonidoInt.play().catch(e => {}); }
                }
            }
        }
        
        renderizarBannerVisual();
        if (esEscalacionSevera) {
            arrancarOActualizarETA(true);
        }

        requestAnimationFrame(() => {
            try {
                if (typeof actualizarMarcadorEpicentro === 'function') {
                    actualizarMarcadorEpicentro(sismoLat, sismoLon, esSeveroVisual ? "Alerta Crítica" : "Evento Menor");
                }
                if (typeof dibujarOndas === 'function') {
                    dibujarOndas(sismoLat, sismoLon, mapUltimo, colorOndaDinamico, tiempoDesfase, true, d.zona);
                }
            } catch (err) {
                console.error("Error al actualizar ondas:", err);
            }
        });
    } else {
        window.lastSismoLat = sismoLat; 
        window.lastSismoLon = sismoLon; 
        window.lastSismoZona = d.zona;

        if (window.timeoutCierre) clearTimeout(window.timeoutCierre);
        if (window.timeoutCierreSismoDos) clearTimeout(window.timeoutCierreSismoDos);
        if (window.timerTicker) clearTimeout(window.timerTicker);
        
        if (window.sensoresQueYaSonaron) window.sensoresQueYaSonaron.clear();
        else window.sensoresQueYaSonaron = new Set();
        
        const canalesAudio = ['sonidoEvento', 'sonidoEventoFuerte', 'sonidointensidadleve', 'sonidointensidadmoderado', 'sonidointensidadfuerte'];
        canalesAudio.forEach(id => {
            const audioNode = document.getElementById(id);
            if (audioNode) { audioNode.pause(); audioNode.currentTime = 0; audioNode.loop = false; }
        });
        
        const oldPanic = document.getElementById('panic-overlay');
        if (oldPanic) oldPanic.remove();
        
        if (userCoords) {
            let miEstadoCalculado = "DESCONOCIDO";
            const uLon = userCoords[0]; const uLat = userCoords[1];
            
            if (uLon >= -99.4 && uLon <= -98.9 && uLat >= 19.0 && uLat <= 19.6) {
                miEstadoCalculado = "CDMX";
            } else if (uLon >= -98.8 && uLon <= -97.3 && uLat >= 17.9 && uLat <= 19.5) {
                miEstadoCalculado = "Puebla";
            } else if (uLon >= -100.6 && uLon <= -98.6 && uLat >= 18.3 && uLat <= 20.3) {
                miEstadoCalculado = "Edomex";
            } else if (uLon < -104.0 && uLat > 19.5) {
                miEstadoCalculado = "Jalisco";
            } else if (uLon < -103.4 && uLat >= 18.7 && uLat <= 19.5) {
                miEstadoCalculado = "Colima";
            } else if (uLon >= -103.4 && uLon <= -102.0 && uLat <= 19.0) {
                miEstadoCalculado = "Michoacán";
            } else if (uLon >= -102.0 && uLon <= -98.5 && uLat >= 16.2 && uLat <= 18.4) {
                miEstadoCalculado = "Guerrero";
            } else if (uLon > -98.5 && uLon <= -94.0 && uLat <= 18.0) {
                miEstadoCalculado = "Oaxaca";
            } else if (uLon >= -99.4 && uLon <= -98.9 && uLat >= 18.5 && uLat <= 19.1) {
                miEstadoCalculado = "Morelos";
            }
            
            if (!d.esSimulacion && d.estados_permitidos) {
                let estadosPermitidosStr = String(d.estados_permitidos).toUpperCase();
                
                if (!estadosPermitidosStr.includes("TODOS")) {
                    let estaIncluido = false;
                    
                    if (estadosPermitidosStr.includes("CDMX") && miEstadoCalculado === "CDMX") estaIncluido = true;
                    if ((estadosPermitidosStr.includes("EDOMEX") || estadosPermitidosStr.includes("ESTADO DE MEXICO")) && miEstadoCalculado === "Edomex") estaIncluido = true;
                    if (estadosPermitidosStr.includes("PUEBLA") && miEstadoCalculado === "Puebla") estaIncluido = true;

                    if (!estaIncluido) {
                        return;
                    }
                }
            }
        }
        
        if (permitirAcciones && sonidoActivado) {
            const sMod = document.getElementById('sonidointensidadmoderado');
            const sFuerteAudio = document.getElementById('sonidointensidadfuerte');
            const sGralDebil = document.getElementById('sonidoEvento');
            const sGralFuerte = document.getElementById('sonidoEventoFuerte');
            enviarNotificacionPush(d);
            
            if (CONFIG_AUDIOS.intensidades) {
                let sonidoSensor = esUbicacionFuerte ? sFuerteAudio : sMod;
                if (sonidoSensor) { sonidoSensor.loop = false; sonidoSensor.currentTime = 0; sonidoSensor.play().catch(e => {}); }
            }
            if (CONFIG_AUDIOS.alertas) {
                let sonidoGral = esUbicacionFuerte ? sGralFuerte : sGralDebil;
                setTimeout(() => { if (sonidoGral) { sonidoGral.loop = false; sonidoGral.currentTime = 0; sonidoGral.play().catch(e => {}); } }, 800);
            }
        }
        bloqueoPorAlerta = true;
        limpiarReportesDeSensoresParaAlerta();
        renderizarBannerVisual();
        arrancarOActualizarETA(false);

        requestAnimationFrame(() => {
            try {
                if (typeof actualizarMarcadorEpicentro === 'function') {
                    actualizarMarcadorEpicentro(sismoLat, sismoLon, esSeveroVisual ? "Alerta Crítica" : "Evento Menor");
                }
                if (typeof dibujarOndas === 'function') {
                    dibujarOndas(sismoLat, sismoLon, mapUltimo, colorOndaDinamico, tiempoDesfase, false, d.zona);
                }
            } catch (err) {
                console.error("Error crítico al dibujar:", err);
            }
        });
    }
    
    if (typeof actualizarCirculosCiudades === 'function') {
        actualizarCirculosCiudades(sismoLat, sismoLon, window.tipoOrigenActual);
    }

    const estadoGuardable = {
    datos: d,
    timestampRecepcion: Date.now()
};
localStorage.setItem('sasepa_sismo_en_curso', JSON.stringify(estadoGuardable));
    
    if (window.timeoutCierre) clearTimeout(window.timeoutCierre);
    if (window.timeoutCierreSismoDos) clearTimeout(window.timeoutCierreSismoDos);
    window.timeoutCierre = setTimeout(() => { 
        detenerAlerta(); 
        window.intervaloETA = null; 
        window.segundosRestantesETA = null; 
        window.sismoMenorEnProgreso = false; 
        localStorage.removeItem('sasepa_sismo_activo_persistente');
    }, 500000);
    window.timeoutCierreSismoDos = setTimeout(() => { resetearSensores(); window.sismoMenorEnProgreso = false; }, 500000);
}

function dibujarOndas(lat, lon, mapaParam, colorS, desfase = 0, esActualizacion = false, zonaReporte = "") {
    const mapaActual = mapaParam || mapUltimo;
    if (!mapaActual) return;

    let colorOndaSActualPersistente = colorS || 'rgba(30, 188, 236, 0.9)';
    let desfaseSegs = parseFloat(desfase);
    if (isNaN(desfaseSegs) || desfaseSegs > 200 || desfaseSegs < 0) {
        desfaseSegs = 0; 
    }

    if (!window.sismosActivos) {
        window.sismosActivos = [];
    }

    if (esActualizacion) {
        if (window.sismosActivos.length > 0) {
            let sismoObjetivo = window.sismosActivos.find(s => {
                let tiempoTranscurrido = (Date.now() - s.inicio) / 1000;
                return (s.zonaReporte && s.zonaReporte === zonaReporte) && tiempoTranscurrido < 15;
            }) || window.sismosActivos[window.sismosActivos.length - 1];

            if (sismoObjetivo) {
                sismoObjetivo.colorS = colorOndaSActualPersistente;
            }
        }
    } else {
        const inicio = Date.now() - ((desfaseSegs + 30) * 1000);
        const idSismoUnico = `${lat}_${lon}_${Date.now()}`;
        let sensoresConEstado = MIS_SENSORES.filter(s => s.lat && s.lon).map((s, index) => {
            const idCorto = (s.id || "").trim().toUpperCase();
            const estadoGuardado = localStorage.getItem(`sasepa_sensor_${idCorto}`);
            if (estadoGuardado === 'false') {
                s.activo = false;
            }
            return {
                ...s,
                idOriginal: index, 
                dist: calcularDistancia(lat, lon, parseFloat(s.lat), parseFloat(s.lon)),
                colorPersistente: (s.activo === false) ? '#a1a1a1' : '#00ff00',
                yaSonado: false
            };
        }).sort((a, b) => a.dist - b.dist);

        const nuevoSismoActivo = {
            id: idSismoUnico,
            lat: lat,
            lon: lon,
            inicio: inicio,
            colorS: colorOndaSActualPersistente,
            zonaReporte: zonaReporte,
            sensores: sensoresConEstado
        };

        window.sismosActivos.push(nuevoSismoActivo);
    }

    if (window.intervaloOndasGlobal) {
        return; 
    }

    window.intervaloOndasGlobal = setInterval(() => {
        try {
            const mTarget = window.mapUltimo || mapaActual;
            if (window.estaReseteando || !window.sismosActivos || window.sismosActivos.length === 0) {
                clearInterval(window.intervaloOndasGlobal);
                window.intervaloOndasGlobal = null;
                window.sismosActivos = [];
                if (mTarget && mTarget.getSource && mTarget.getSource('ondas')) {
                    mTarget.getSource('ondas').setData({ 'type': 'FeatureCollection', 'features': [] });
                }
                if (mTarget && mTarget.getSource && mTarget.getSource('lineas-sensores')) {
                    mTarget.getSource('lineas-sensores').setData({ 'type': 'FeatureCollection', 'features': [] });
                }
                return;
            }

            const ahora = Date.now();
            let todosFeaturesOndas = [];
            let lineasFeatures = [];
            let featuresSensoresMap = [];
            
            window.sismosActivos = window.sismosActivos.filter(sismo => {
                const segs = (ahora - sismo.inicio) / 1000;
                return segs <= 240;
            });

            if (window.sismosActivos.length === 0) {
                clearInterval(window.intervaloOndasGlobal);
                window.intervaloOndasGlobal = null;
                if (mTarget && mTarget.getSource && mTarget.getSource('ondas')) {
                    mTarget.getSource('ondas').setData({ 'type': 'FeatureCollection', 'features': [] });
                }
                if (mTarget && mTarget.getSource && mTarget.getSource('lineas-sensores')) {
                    mTarget.getSource('lineas-sensores').setData({ 'type': 'FeatureCollection', 'features': [] });
                }
                return;
            }

            window.sismosActivos.forEach(sismo => {
                const segs = (ahora - sismo.inicio) / 1000;
                const rP = segs * 6.0;
                const rS = segs * 3.4;

                const circuloP = crearCirculo([sismo.lon, sismo.lat], rP);
                const circuloS = crearCirculo([sismo.lon, sismo.lat], rS);

                todosFeaturesOndas.push(
                    { 'type': 'Feature', 'properties': { 'tipo': 'P', 'idSismo': sismo.id }, 'geometry': { 'type': 'Polygon', 'coordinates': circuloP } },
                    { 'type': 'Feature', 'properties': { 'tipo': 'S', 'color': sismo.colorS, 'idSismo': sismo.id }, 'geometry': { 'type': 'Polygon', 'coordinates': circuloS } }
                );

                const origenActual = window.tipoOrigenActual || "Moderate";
                let topeMaximo = (origenActual === "Severe") ? 26 : 10;
                let aplicarMultiSensor = (origenActual !== "Severe" || window.sismoMenorEnProgreso);

                sismo.sensores.forEach((s, index) => {
                    const idSensor = s.nombre || s.id || "S";
                    let colorActual = s.colorPersistente;

                    if (s.activo === false) {
                        featuresSensoresMap.push({
                            'type': 'Feature',
                            'id': s.idOriginal,
                            'properties': { 'color': '#a1a1a1', 'nombre': s.nombre },
                            'geometry': { 'type': 'Point', 'coordinates': [parseFloat(s.lon), parseFloat(s.lat)] }
                        });
                        return;
                    }

                    if (index < topeMaximo && rP >= s.dist && aplicarMultiSensor) {
                        if (!s.yaSonado && typeof sonidoActivado !== 'undefined' && sonidoActivado) {
                            s.yaSonado = true;
                            let intensidadLogTexto = (origenActual === "Severe" && s.dist < 450) ? "Alerta Crítica" : "Evento Menor";
                            registrarLogSensor(idSensor, `#TenemosSismo - detección ${intensidadLogTexto}`, "alerta");
                            
                            let idAudio = (origenActual === "Severe") ? 'sonidointensidadfuerte' : 'sonidointensidadmoderado';
                            const sonidoBase = document.getElementById(idAudio);
                            if (sonidoBase) {
                                const clonSonido = sonidoBase.cloneNode();
                                clonSonido.volume = (idAudio === 'sonidointensidadfuerte') ? 0.8 : 0.5;
                                clonSonido.play().catch(e => {});
                            }
                        }

                        colorActual = (origenActual === "Severe" && index < 8) ? '#ff0000' : '#a9f135';
                        s.colorPersistente = colorActual;

                        const yaTieneLinea = lineasFeatures.some(l => l.properties.id === idSensor && l.properties.idSismo === sismo.id);
                        if (!yaTieneLinea) {
                            lineasFeatures.push({
                                'type': 'Feature',
                                'properties': { 'id': idSensor, 'idSismo': sismo.id },
                                'geometry': {
                                    'type': 'LineString',
                                    'coordinates': [[sismo.lon, sismo.lat], [parseFloat(s.lon), parseFloat(s.lat)]]
                                }
                            });
                        }
                    }

                    featuresSensoresMap.push({
                        'type': 'Feature',
                        'id': s.idOriginal,
                        'properties': { 'color': colorActual, 'nombre': s.nombre },
                        'geometry': { 'type': 'Point', 'coordinates': [parseFloat(s.lon), parseFloat(s.lat)] }
                    });
                });
            });

            if (mTarget && mTarget.getSource) {
                if (mTarget.getSource('ondas')) {
                    mTarget.getSource('ondas').setData({
                        'type': 'FeatureCollection',
                        'features': todosFeaturesOndas
                    });
                }
                if (mTarget.getSource('lineas-sensores')) {
                    mTarget.getSource('lineas-sensores').setData({
                        'type': 'FeatureCollection',
                        'features': lineasFeatures
                    });
                }
                const sourceSensoresId = mTarget.getSource('sensores-alerta') ? 'sensores-alerta' : 'epicenter-history';
                if (mTarget.getSource(sourceSensoresId) && featuresSensoresMap.length > 0) {
                    mTarget.getSource(sourceSensoresId).setData({
                        'type': 'FeatureCollection',
                        'features': featuresSensoresMap
                    });
                }
            }
        } catch (error) {
            console.error("Error en intervalo global multi-ondas:", error);
        }
    }, 100);
}

function detenerAlerta() {
    const banner = document.getElementById('alert-container');
    const bannerBg = document.getElementById('banner-bg');
    if (window.timeoutCierre) clearTimeout(window.timeoutCierre);
    if (window.intervaloETA) clearInterval(window.intervaloETA);

    if (banner) banner.style.display = 'none';
    
    if (bannerBg) {
        bannerBg.classList.remove('fuerte-glow', 'moderado-glow');
    }

    [document.getElementById('sonidoEvento'), document.getElementById('sonidoEventoFuerte')].forEach(s => {
        if(s) {
            s.pause();
            s.currentTime = 0;
            s.loop = false;
        }
    });

    if (ultimaAlertaId) {
        localStorage.setItem('atendida', ultimaAlertaId);
    }

    const panicOverlay = document.getElementById('panic-overlay');
    if (panicOverlay) panicOverlay.remove();

    localStorage.removeItem('sasepa_sismo_en_curso');
    localStorage.removeItem('atendida');
}

function verificarEstadosSistemaAlCargar() {
    if (localStorage.getItem('sasepa_simulacro_activo') === 'true') {
        console.log("🔄 Restaurando cuenta regresiva del simulacro...");
        ocultarConteoSimulacroNacional();
    }
    const ciudadesFuerteStr = localStorage.getItem('sasepa_ciudades_fuerte_persistente');
    if (ciudadesFuerteStr) {
        try {
            const item = JSON.parse(ciudadesFuerteStr);
            const transcurrido = (Date.now() - item.timestampRecepcion) / 1000;
            if (transcurrido < 600) {
                console.log("🔄 Restaurando estado de ciudades en alerta fuerte...");
            } else {
                localStorage.removeItem('sasepa_ciudades_fuerte_persistente');
            }
        } catch (e) {
            localStorage.removeItem('sasepa_ciudades_fuerte_persistente');
        }
    }
}

function lanzarPruebaSasepa() {
    const menuViejo = document.getElementById('sasepa-sim-menu');
    if (menuViejo) menuViejo.remove();
    const menuHTML = document.createElement('div');
    menuHTML.id = 'sasepa-sim-menu';
    menuHTML.style.position = 'absolute';
    menuHTML.style.top = '20px';
    menuHTML.style.left = '50%';
    menuHTML.style.transform = 'translateX(-50%)';
    menuHTML.style.zIndex = '99999';
    menuHTML.style.backgroundColor = 'rgba(15, 15, 20, 0.95)';
    menuHTML.style.backdropFilter = 'blur(10px)';
    menuHTML.style.border = '1px solid rgba(255, 255, 255, 0.1)';
    menuHTML.style.borderRadius = '12px';
    menuHTML.style.padding = '16px 24px';
    menuHTML.style.fontFamily = "'Segoe UI', Roboto, sans-serif";
    menuHTML.style.color = '#ffffff';
    menuHTML.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.7)';
    menuHTML.style.textAlign = 'center';
    menuHTML.style.minWidth = '320px';
    menuHTML.innerHTML = `
        <h4 style="margin: 0 0 8px 0; font-size: 16px; color: #00bcff; text-transform: uppercase; letter-spacing: 1px;">Simulación SASEPA</h4>
        <p style="margin: 0 0 14px 0; font-size: 13px; color: #cccccc;">Selecciona el tipo de evento que deseas simular:</p>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
            <button id="btn-modo-sismo" style="background: #0284c7; border: none; color: #fff; padding: 10px; border-radius: 6px; font-weight: bold; cursor: pointer; font-size: 12px;">🌋 Sismo</button>
            <button id="btn-modo-tsunami" style="background: #0d9488; border: none; color: #fff; padding: 10px; border-radius: 6px; font-weight: bold; cursor: pointer; font-size: 12px;">🌊 Tsunami</button>
        </div>
        <button id="btn-cancelar-sim" style="margin-top: 14px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #aaa; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-size: 11px;">Cancelar</button>
    `;
    document.body.appendChild(menuHTML);
    document.getElementById('btn-cancelar-sim').onclick = () => {
        mapUltimo.getCanvas().style.cursor = '';
        menuHTML.remove();
    };
    document.getElementById('btn-modo-tsunami').onclick = () => {
        menuHTML.innerHTML = `
            <h4 style="margin: 0 0 6px 0; font-size: 15px; color: #38bdf8; text-transform: uppercase; letter-spacing: 1px;">Simulación de Tsunami</h4>
            <p style="margin: 0 0 12px 0; font-size: 12px; color: #cbd5e1;">Elige el nivel de alertamiento costero:</p>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
                <button id="btn-tsu-verde" style="background: #22c55e; border: none; color: #000; padding: 9px; border-radius: 6px; font-weight: 800; cursor: pointer; font-size: 11px;">Informativo</button>
                <button id="btn-tsu-amarillo" style="background: #facc15; border: none; color: #000; padding: 9px; border-radius: 6px; font-weight: 800; cursor: pointer; font-size: 11px;">Advertencia</button>
                <button id="btn-tsu-naranja" style="background: #ff6b00; border: none; color: #fff; padding: 9px; border-radius: 6px; font-weight: 800; cursor: pointer; font-size: 11px;">Alerta</button>
                <button id="btn-tsu-rojo" style="background: #ff0000; border: none; color: #fff; padding: 9px; border-radius: 6px; font-weight: 800; cursor: pointer; font-size: 11px;">Alarma</button>
            </div>
            <button id="btn-abortar-tsu" style="margin-top: 6px; background: transparent; border: none; color: #888; cursor: pointer; font-size: 11px; text-decoration: underline;">Cancelar Simulación</button>
        `;
        const dispararTsunamiSim = (nivel, estados, altura, eta) => {
            menuHTML.remove();
            if (typeof ejecutarAlertaTsunami === 'function') {
                ejecutarAlertaTsunami({
                    id: `SIM_TSUNAMI_${Date.now()}`,
                    nivel: nivel,
                    estados: estados,
                    altura: altura,
                    eta: eta,
                    esSimulacion: true
                });
            }
        };
        document.getElementById('btn-tsu-verde').onclick = () =>
            dispararTsunamiSim("INFORMATIVO DE TSUNAMI", ["Guerrero", "Oaxaca", "Chiapas"], "Sin oleaje significativo", "Evaluado");
        document.getElementById('btn-tsu-amarillo').onclick = () =>
            dispararTsunamiSim("ADVERTENCIA DE TSUNAMI", ["Jalisco", "Colima", "Michoacán", "Guerrero"], "< 0.5 m", "35 min");
        document.getElementById('btn-tsu-naranja').onclick = () =>
            dispararTsunamiSim("ALERTA DE TSUNAMI", ["Guerrero", "Oaxaca", "Michoacán", "Chiapas"], "0.8 m - 1.5 m", "22 min");
        document.getElementById('btn-tsu-rojo').onclick = () =>
            dispararTsunamiSim("ALARMA DE TSUNAMI", ["Guerrero", "Oaxaca", "Michoacán", "Colima", "Chiapas"], "2.0 m - 3.5 m", "15 min");
        document.getElementById('btn-abortar-tsu').onclick = () => menuHTML.remove();
    };
    document.getElementById('btn-modo-sismo').onclick = () => {
        menuHTML.innerHTML = `
            <h4 style="margin: 0 0 8px 0; font-size: 16px; color: #00bcff; text-transform: uppercase; letter-spacing: 1px;">Simulación SASEPA</h4>
            <p id="sim-instruccion" style="margin: 0; font-size: 13px; color: #cccccc;">📡 Selecciona un <b>sensor</b> activo en el mapa para usarlo como origen.</p>
            <button id="btn-cancelar-sim-sismo" style="margin-top: 12px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #aaa; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-size: 11px;">Cancelar</button>
        `;
        mapUltimo.getCanvas().style.cursor = 'crosshair';
        const cancelarClickSismo = () => {
            mapUltimo.getCanvas().style.cursor = '';
            menuHTML.remove();
        };
        document.getElementById('btn-cancelar-sim-sismo').onclick = cancelarClickSismo;
        mapUltimo.once('click', (e) => {
            if (!document.getElementById('sasepa-sim-menu')) return;
            const { lng, lat } = e.lngLat;
            if (!window.MIS_SENSORES || window.MIS_SENSORES.length === 0) {
                console.error("No se encontró el array de sensores.");
                mapUltimo.getCanvas().style.cursor = '';
                menuHTML.remove();
                return;
            }
            let sensorMasCercano = null;
            let distanciaMinima = Infinity;
            window.MIS_SENSORES.forEach(sensor => {
                const R = 6371; 
                const dLat = (sensor.lat - lat) * Math.PI / 180;
                const dLon = (sensor.lon - lng) * Math.PI / 180;
                const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                          Math.cos(lat * Math.PI / 180) * Math.cos(sensor.lat * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
                const distancia = R * c; 
                if (distancia < distanciaMinima) {
                    distanciaMinima = distancia;
                    sensorMasCercano = sensor;
                }
            });
            const kmTolerancia = 15;
            if (distanciaMinima > kmTolerancia) {
                mapUltimo.getCanvas().style.cursor = '';
                const instruccion = document.getElementById('sim-instruccion');
                if (instruccion) {
                    instruccion.innerHTML = `⚠️ <span style="color: #ff3333;">ERROR: Debes seleccionar un sensor.</span><br>Por favor, selecciona un sensor o cancela la simulación.`;
                }
                setTimeout(() => { lanzarPruebaSasepa(); }, 1500);
                return;
            }
            mapUltimo.getCanvas().style.cursor = '';
            const obtenerZonaDinamica = (nombreEstacion) => {
                if (!nombreEstacion) return "Zona de Cobertura Interna";
                const nombreUpper = nombreEstacion.toUpperCase();
                if (nombreUpper.includes("JL") || nombreUpper.includes("JALISCO")) return "Costa de Jalisco";
                if (nombreUpper.includes("CL") || nombreUpper.includes("COLIMA")) return "Costa de Colima";
                if (nombreUpper.includes("MC") || nombreUpper.includes("MICHOACÁN") || nombreUpper.includes("MICHOACAN")) return "Costa/Zona de Michoacán";
                if (nombreUpper.includes("GR") || nombreUpper.includes("GUERRERO")) return "Costa/Zona de Guerrero";
                if (nombreUpper.includes("PB") || nombreUpper.includes("PUEBLA")) return "Puebla";
                if (nombreUpper.includes("OX") || nombreUpper.includes("OAXACA")) return "Costa/Zona de Oaxaca";
                return "Zona de Cobertura Interna"; 
            };
            const zonaIdentificada = obtenerZonaDinamica(sensorMasCercano.nombre);
            menuHTML.innerHTML = `
                <h4 style="margin: 0 0 6px 0; font-size: 14px; color: #00bcff; text-transform: uppercase; letter-spacing: 1px;">Estación Detectada</h4>
                <div style="background: rgba(255,255,255,0.03); border-radius: 8px; padding: 10px; margin-bottom: 14px; border: 1px solid rgba(255,255,255,0.05); font-size: 12px; text-align: left;">
                    <div style="margin-bottom: 4px;"><span style="color: #888;">Sensor:</span> <b style="color: #fff;">${sensorMasCercano.nombre}</b></div>
                    <div style="margin-bottom: 4px;"><span style="color: #888;">Región:</span> <span style="color: #fff;">${zonaIdentificada}</span></div>
                    <div><span style="color: #888;">Coord:</span> <span style="color: #00ffaa;">${sensorMasCercano.lat.toFixed(4)}, ${sensorMasCercano.lon.toFixed(4)}</span></div>
                </div>
                
                <p style="margin: 0 0 8px 0; font-size: 11px; color: #aaa; text-align: left; font-weight: bold;">Selecciona Intensidad de Origen:</p>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; justify-content: center;">
                    <button id="btn-sim-severe" style="background: #ff2244; border: none; color: #fff; padding: 10px; border-radius: 6px; font-weight: bold; cursor: pointer; font-size: 11px; transition: transform 0.1s; box-shadow: 0 4px 10px rgba(255,34,68,0.3);">Alerta Crítica</button>
                    <button id="btn-sim-moderate" style="background: #3de66f; border: none; color: #333; padding: 10px; border-radius: 6px; font-weight: bold; cursor: pointer; font-size: 11px; transition: transform 0.1s; box-shadow: 0 4px 10px rgba(255,255,0,0.2);">Evento Menor</button>
                </div>
                <button id="btn-abortar-sim" style="margin-top: 16px; background: transparent; border: none; color: #666; cursor: pointer; font-size: 11px; text-decoration: underline;"> Cancelar Simulación</button>
            `;
            const botones = menuHTML.querySelectorAll('button');
            botones.forEach(b => {
                b.onmouseenter = () => b.style.transform = 'scale(1.03)';
                b.onmouseleave = () => b.style.transform = 'scale(1)';
            });
            document.getElementById('btn-sim-severe').onclick = () => disparar("Severe");
            document.getElementById('btn-sim-moderate').onclick = () => disparar("Moderate");
            document.getElementById('btn-abortar-sim').onclick = () => menuHTML.remove();
            function disparar(intensidadTipo) {
                const avisoStr = (intensidadTipo === "Severe") ? "Alerta Crítica" : "Sismo Detectado";
                const datosSimulados = {
                    aviso: avisoStr,
                    intensidad: intensidadTipo, 
                    zona: zonaIdentificada, 
                    sensor: sensorMasCercano.nombre,
                    lat: sensorMasCercano.lat,     
                    lon: sensorMasCercano.lon,
                    fecha: new Date().toLocaleString('es-MX'),
                    esSimulacion: true
                };
                menuHTML.remove();
                ejecutarNuevaAlerta(datosSimulados, true);
            }
        });
    };
}

function mostrarConteoSimulacroNacional() {
        const contenedor = document.getElementById('simulacro-nacional-container');
        if (!contenedor) return;
        contenedor.style.display = 'block';

        if (intervaloSimulacroNacional) clearInterval(intervaloSimulacroNacional);

        const fechaObjetivo = new Date('2026-09-19T12:00:00-06:00').getTime();

        intervaloSimulacroNacional = setInterval(() => {
            const ahora = Date.now();
            const diferencia = fechaObjetivo - ahora;
            const relojEl = document.getElementById('simulacro-nacional-reloj');

            if (!relojEl) return;

            if (diferencia <= 0) {
                relojEl.textContent = "¡SIMULACRO EN DESARROLLO!";
                return;
            }

            const dias = Math.floor(diferencia / (1000 * 60 * 60 * 24));
            const horas = Math.floor((diferencia % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutos = Math.floor((diferencia % (1000 * 60 * 60)) / (1000 * 60));
            const segundos = Math.floor((diferencia % (1000 * 60)) / 1000);

            relojEl.textContent = `${dias}d ${String(horas).padStart(2, '0')}h ${String(minutos).padStart(2, '0')}m ${String(segundos).padStart(2, '0')}s`;
        }, 1000);
}

function ocultarConteoSimulacroNacional() {
        const contenedor = document.getElementById('simulacro-nacional-container');
        if (contenedor) contenedor.style.display = 'none';
        if (intervaloSimulacroNacional) {
            clearInterval(intervaloSimulacroNacional);
            intervaloSimulacroNacional = null;
        }
}

function mostrarRecomendacionesProteccionCivil() {
    if (document.getElementById('modal-proteccion-civil')) return;

    const modal = document.createElement('div');
    modal.id = 'modal-proteccion-civil';
    Object.assign(modal.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(5px)',
        zIndex: '99999',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
    });

    modal.innerHTML = `
        <div style="background: #0f1928; border: 2px solid #ffcc00; border-radius: 12px; padding: 25px; width: 90%; max-width: 450px; color: #fff; box-shadow: 0 0 25px rgba(255, 204, 0, 0.3); position: relative;">
            <button onclick="cerrarRecomendacionesPC()" style="position: absolute; top: 12px; right: 15px; background: transparent; border: none; color: #ffcc00; font-size: 18px; font-weight: bold; cursor: pointer;">&times;</button>
            
            <h3 style="margin: 0 0 15px 0; color: #ffcc00; font-size: 16px; text-align: center; letter-spacing: 1px; text-transform: uppercase;">
                <i class="fas fa-shield-alt"></i> Protocolo de Protección Civil
            </h3>
            
            <div style="font-size: 13px; line-height: 1.6; color: #ddd; text-align: left;">
                <p style="margin: 0 0 10px 0;">🛡️ <b>Antes del simulacro:</b> Identifica las zonas de menor riesgo, rutas de evacuación y salidas de emergencia.</p>
                <p style="margin: 0 0 10px 0;">🛑 <b>Durante el evento:</b> Conserva la calma. <b>No corro, no empujo, no grito</b> y dirígete a la zona de seguridad establecida.</p>
                <p style="margin: 0 0 10px 0;">⚡ <b>Acciones clave:</b> Si estás en una zona segura asignada, aléjate de ventanas, repisas, vidrios o postes y cables de luz.</p>
                <p style="margin: 0;">✅ <b>Después del sismo:</b> Revisa si hay daños en tu inmueble, no enciendas cerillos o velas hasta descartar fuga de gas, y sigue las indicaciones de las autoridades.</p>
            </div>
            
            <div style="text-align: center; margin-top: 20px;">
                <button onclick="cerrarRecomendacionesPC()" style="background: #ffcc00; color: #0f1928; border: none; padding: 8px 20px; border-radius: 6px; font-weight: bold; cursor: pointer; font-size: 12px;">ENTENDIDO</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
}

function cerrarRecomendacionesPC() {
    const modal = document.getElementById('modal-proteccion-civil');
    if (modal) modal.remove();
}

function reinstalarCapasOndas() {
    if (!mapUltimo) return;
    if (!mapUltimo.getSource('ondas')) {
        mapUltimo.addSource('ondas', { 
            'type': 'geojson', 
            'data': { 'type': 'FeatureCollection', 'features': [] } 
        });
        mapUltimo.addLayer({ 
            'id': 'ondaS', 
            'type': 'fill', 
            'source': 'ondas', 
            'paint': { 'fill-color': ['get', 'color'], 'fill-opacity': 0.3 }, 
            'filter': ['==', 'tipo', 'S'] 
        });
        mapUltimo.addLayer({ 
            'id': 'ondaP', 
            'type': 'line', 
            'source': 'ondas', 
            'paint': { 'line-color': '#facc15', 'line-width': 2 }, 
            'filter': ['==', 'tipo', 'P'] 
        });
       
        mapUltimo.off('click');

        mapUltimo.on('click', async () => {
            if (!audioContext) {
                audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioContext.state === 'suspended' || audioContext.state === 'interrupted') {
                await audioContext.resume();
            }
        });
    }
}

function cambiarEstiloMapa(nuevoEstiloURL) {
    if (!mapUltimo) return;
    mapUltimo.setStyle(nuevoEstiloURL);
    mapUltimo.once('style.load', () => {
        inicializarCapasMapa(); 
        if (window.MIS_SENSORES) {
            resetearSensores(); 
        }
    });
}

function crearCirculo(centro, radioKm) {
    const puntos = 64; 
    const kmEnGrados = 1 / 110.574; 
    const ret = [];
    for (let i = 0; i < puntos; i++) {
        const angulo = (i / puntos) * (Math.PI * 2);
        const lat = centro[1] + (radioKm * kmEnGrados) * Math.cos(angulo);
        const lng = centro[0] + (radioKm * kmEnGrados / Math.cos(centro[1] * Math.PI / 180)) * Math.sin(angulo);
        ret.push([lng, lat]);
    }
    ret.push(ret[0]);
    return [ret];
}

function calcularDistancia(lat1, lon1, lat2, lon2) {
    if (lat1 === 0 || lon1 === 0 || lat2 === 0 || lon2 === 0) {
        return 999999;
    }

    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function float(val) {
    const n = parseFloat(val);
    return isNaN(n) ? 0 : n;
}

function toggleLeyenda() {
    const leyenda = document.querySelector('.leyenda');
    const btn = document.getElementById('btn-leyenda');
    const cuadroCiudades = document.getElementById('cuadro-ciudades');
    
    if (!leyenda) return;

    leyenda.classList.toggle('hidden');
    const estaOculto = leyenda.classList.contains('hidden');
    
    if (btn) {
        if (estaOculto) {
            btn.style.color = "#888";
            btn.style.borderColor = "rgba(255, 255, 255, 0.1)";
        } else {
            btn.style.color = "white";
            btn.style.borderColor = "var(--green-alert)";
        }
    }

    if (cuadroCiudades) {
        cuadroCiudades.style.cssText = ""; 
        if (estaOculto) {
            cuadroCiudades.classList.add('leyenda-oculta');
        } else {
            cuadroCiudades.classList.remove('leyenda-oculta');
        }

        const spans = cuadroCiudades.querySelectorAll('span');
        spans.forEach(s => s.style.fontSize = estaOculto ? "12px" : "10px");
    }
}

function actualizarCirculosCiudades(latEpi, lonEpi, intensidadGeneral) {
    if (!mapUltimo) return;
    let cuadro = document.getElementById('cuadro-ciudades');
    if (!cuadro) {
        cuadro = document.createElement('div'); cuadro.id = 'cuadro-ciudades';
        document.body.appendChild(cuadro);
    }
    cuadro.style.display = "block";
    const leyendaCerrada = document.querySelector('.leyenda')?.classList.contains('hidden');
    if (leyendaCerrada) {
        cuadro.classList.add('leyenda-oculta');
    } else {
        cuadro.classList.remove('leyenda-oculta');
    }
    const dynamicFontSize = leyendaCerrada ? "12px" : "10px";
    const ciudadesSasmex = [
        { nombre: "Morelia", lat: 19.7006, lon: -101.1864 },
        { nombre: "CDMX", lat: 19.4326, lon: -99.1332 },
        { nombre: "Toluca", lat: 19.2826, lon: -99.6557 },
        { nombre: "Puebla", lat: 19.0414, lon: -98.2063 },
        { nombre: "Cuernavaca", lat: 18.9261, lon: -99.2307 },
        { nombre: "Oaxaca", lat: 17.0732, lon: -96.7266 },
        { nombre: "Chilpancingo", lat: 17.5513, lon: -99.5005 },
        { nombre: "Acapulco", lat: 16.8531, lon: -99.8237 },
        { nombre: "Colima", lat: 19.2433, lon: -103.7247 },
        { nombre: "Guadalajara", lat: 20.66682, lon: -103.39182 },
        { nombre: "Chiapas", lat: 16.75693, lon: -93.12924 }
    ];
    let htmlInterno = `<div style="font-size:9px; font-weight:bold; border-bottom:1px solid #444; margin-bottom:8px; padding-bottom:4px; text-align:center; color:#aaa; letter-spacing:1px;">INTENSIDAD ESTIMADA</div>`;
    const featuresCiudades = ciudadesSasmex.map(c => {
        const dist = calcularDistancia(latEpi, lonEpi, c.lat, c.lon); 
        let colorTxt = "#40f184"; 
        let etiqueta = "Imperceptible 🟢";
        const intUpper = (intensidadGeneral || "").toUpperCase();
        let esSevere = intUpper.includes("SEVERE") || intUpper.includes("SEVERO") || intUpper.includes("FUERTE");
        if (esSevere) {
            if (dist < 540) {
                colorTxt = "#ff0000"; 
                etiqueta = "Fuerte 🔴";
            } else if (dist <= 987) {
                colorTxt = "#a9f135"; 
                etiqueta = "Ligero / Moderado 🟡";
            } else {
                colorTxt = "#40f184";
                etiqueta = "Imperceptible 🟢";
            }
        } else {
            if (dist < 70) {
                colorTxt = "#a9f135"; 
                etiqueta = "Ligero / Moderado 🟡";
            } else {
                colorTxt = "#40f184";
                etiqueta = "Imperceptible 🟢";
            }
        }

        htmlInterno += `
            <div style="display:flex; justify-content:space-between; margin-bottom:4px; align-items:center; width: 100%;">
                <span style="color:#eee; font-size:${dynamicFontSize}; font-weight:500;">${c.nombre}</span>
                <span style="color:${colorTxt}; font-size:${dynamicFontSize}; font-weight:900;">${etiqueta}</span>
            </div>`;
            
        return {
            'type': 'Feature',
            'properties': { 'nombre': c.nombre, 'color': colorTxt },
            'geometry': { 'type': 'Point', 'coordinates': [c.lon, c.lat] }
        };
    });
    cuadro.innerHTML = htmlInterno;
    const geojsonData = { 'type': 'FeatureCollection', 'features': featuresCiudades };
    if (mapUltimo.getSource('ciudades-difusion')) {
        mapUltimo.getSource('ciudades-difusion').setData(geojsonData);
    } else {
        mapUltimo.addSource('ciudades-difusion', { 'type': 'geojson', 'data': geojsonData });
        mapUltimo.addLayer({
            'id': 'layer-ciudades-circulo',
            'type': 'circle',
            'source': 'ciudades-difusion',
            'paint': {
                'circle-radius': 9,
                'circle-color': 'rgba(0,0,0,0)', 
                'circle-stroke-width': 3, 
                'circle-stroke-color': ['get', 'color'],
                'circle-blur': 0.1
            }
        });
    }
    if (window.intervaloAnimacionCiudades) clearInterval(window.intervaloAnimacionCiudades);
    let radioCreciendo = true;
    window.intervaloAnimacionCiudades = setInterval(() => {
        if (!mapUltimo || !mapUltimo.getLayer('layer-ciudades-circulo')) return;
        try {
            let radioActual = mapUltimo.getPaintProperty('layer-ciudades-circulo', 'circle-radius') || 9;
            if (radioCreciendo) {
                radioActual += 0.5;
                if (radioActual >= 15) radioCreciendo = false;
            } else {
                radioActual -= 0.5;
                if (radioActual <= 7) radioCreciendo = true;
            }
            mapUltimo.setPaintProperty('layer-ciudades-circulo', 'circle-radius', radioActual);
        } catch (e) {}
    }, 60);
    if (window.tCuadro) clearTimeout(window.tCuadro);
    window.tCuadro = setTimeout(() => { 
        if (cuadro) cuadro.style.display = "none"; 
        if (window.intervaloAnimacionCiudades) {
            clearInterval(window.intervaloAnimacionCiudades);
            window.intervaloAnimacionCiudades = null;
        }
        if (mapUltimo && mapUltimo.getSource('ciudades-difusion')) {
            mapUltimo.getSource('ciudades-difusion').setData({ 'type': 'FeatureCollection', 'features': [] });
        }
    }, 400000);
}

function toggleUI() {
    const barraControles = document.querySelector('.contenedor-controles-manuales');
    const contenedorLogos = document.querySelector('.contenedor-logos-fondo');
    const iconoOjo = document.getElementById('icono-ojo');
    const leyenda = document.querySelector('.leyenda');
    const contador = document.getElementById('cuenta-regresiva');

    if (!barraControles || !iconoOjo) return;

    const estaOculto = barraControles.classList.toggle('ui-hidden-bottom');

    if (estaOculto) {
        cerrarPromptExe();
    }

    if (contenedorLogos) {
        contenedorLogos.style.opacity = estaOculto ? "0" : "0.3";
        contenedorLogos.style.transform = estaOculto ? "translateX(-50%) translateY(40px)" : "translateX(-50%) translateY(0)";
    }

    if (estaOculto) {
        iconoOjo.className = "fas fa-eye-slash"; 
    } else {
        iconoOjo.className = "fas fa-eye";      
    }

    if (leyenda) leyenda.classList.toggle('hidden', estaOculto);
    if (contador) {
        contador.style.transform = estaOculto ? "translateX(-50%) translateY(-150%)" : "translateX(-50%) translateY(0)";
        contador.style.opacity = estaOculto ? "0" : "1";
    }
}

function agregarAlHistorial(ev) {
    if (!Array.isArray(listaHistorial)) {
        listaHistorial = [];
    }

    const nuevaEntrada = {
        fecha: ev.fecha || new Date().toLocaleString(),
        zona: ev.zona || "Zona Desconocida",
        intensidad: ev.intensidad || "DESCONOCIDA",
        lat: ev.lat || 16.85, 
        lon: ev.lon || -99.90 
    };

    listaHistorial.unshift(nuevaEntrada);
    if (listaHistorial.length > 15) listaHistorial.pop();
    
    try {
        localStorage.setItem('sasepa_historial', JSON.stringify(listaHistorial));
    } catch(e) { console.error("Error guardando local:", e); }
    
    renderizarHistorial();
}

function togglePuntosHistorial() {
    if (!mapUltimo) return;

    const btn = document.getElementById('btn-historial-mapa');
    mostrandoHistorialMapa = !mostrandoHistorialMapa;

    if (mostrandoHistorialMapa) {
        if (btn) btn.style.backgroundColor = "#ff4d4d";

        if (!window.listaHistorial || window.listaHistorial.length === 0) {
            const guardado = localStorage.getItem('sasepa_historial');
            if (guardado) {
                window.listaHistorial = JSON.parse(guardado);
            }
        }

        if (!mapUltimo.getSource('historial-sismos')) {
            mapUltimo.addSource('historial-sismos', {
                'type': 'geojson',
                'data': { 'type': 'FeatureCollection', 'features': [] }
            });

            mapUltimo.addLayer({
                'id': 'layer-historial-puntos',
                'type': 'circle',
                'source': 'historial-sismos',
                'paint': {
                    'circle-radius': 8, 
                    'circle-color': ['get', 'color'],
                    'circle-stroke-width': 0, 
                    'circle-blur': 0.5,       
                    'circle-opacity': 0.8  
                }
            });

            let ascending = false;
            if (window.intervalHistorial) clearInterval(window.intervalHistorial);
            window.intervalHistorial = setInterval(() => {
                if (!mostrandoHistorialMapa) return;
                try {
                    let currOp = mapUltimo.getPaintProperty('layer-historial-puntos', 'circle-opacity');
                    if (ascending) {
                        currOp += 0.03;
                        if (currOp >= 0.8) ascending = false;
                    } else {
                        currOp -= 0.03;
                        if (currOp <= 0.2) ascending = true;
                    }
                    mapUltimo.setPaintProperty('layer-historial-puntos', 'circle-opacity', currOp);
                } catch (e) {}
            }, 80); 
        }

        const features = (window.listaHistorial || []).map(s => {
            const lon = parseFloat(s.lon || s.longitud);
            const lat = parseFloat(s.lat || s.latitud);
            if (isNaN(lon) || isNaN(lat)) return null;

            let colorPunto = '#192a8b'; 
            const intStr = (s.intensidad || "").toUpperCase();
            
            if (intStr.includes("FUERTE") || intStr.includes("SEVERE")) {
                colorPunto = '#ff0000'; 
            }

            return {
                'type': 'Feature',
                'properties': { 'color': colorPunto },
                'geometry': { 'type': 'Point', 'coordinates': [lon, lat] }
            };
        }).filter(f => f !== null);

        if (features.length > 0) {
            mapUltimo.getSource('historial-sismos').setData({
                'type': 'FeatureCollection',
                'features': features
            });
            mapUltimo.setLayoutProperty('layer-historial-puntos', 'visibility', 'visible');
            mapUltimo.moveLayer('layer-historial-puntos');
        }
    } else {
        if (btn) btn.style.backgroundColor = "";
        if (mapUltimo.getLayer('layer-historial-puntos')) {
            mapUltimo.setLayoutProperty('layer-historial-puntos', 'visibility', 'none');
            if (window.intervalHistorial) clearInterval(window.intervalHistorial);
        }
    }
}

async function monitoreoServicio() {
    setInterval(async () => {
        const latEl = document.getElementById('latencia-valor');
        if (latEl) {
            if (!navigator.onLine) {
                latEl.textContent = 'OFFLINE 🔴';
                latEl.style.color = '#ff3d00';
                return;
            }
            const tiempoInicio = performance.now();
            try {
                await fetch("https://sasepa-mapa-default-rtdb.firebaseio.com/estadisticas/.json?shallow=true", { 
                    method: "GET", 
                    cache: "no-store" 
                });
                const tiempoFin = performance.now();
                const latenciaMs = Math.round(tiempoFin - tiempoInicio);
                latEl.textContent = `${latenciaMs} ms 🟢`;
                latEl.style.color = '#00e676';
            } catch (err) {
                latEl.textContent = 'OFFLINE 🔴';
                latEl.style.color = '#ff3d00';
            }
        }
    }, 2000);
}

function animarReporteSensor(idSensor, duracion = 10000) { 
    if (!mapUltimo || bloqueoPorAlerta) return; 

    const index = MIS_SENSORES.findIndex(s => s.nombre === idSensor || s.id === idSensor);
    if (index === -1) return;

    mapUltimo.setFeatureState(
        { source: 'sensores-alerta', id: index },
        { reportando: true }
    );

    const tickerEl = document.getElementById('ticker-text');
    if (tickerEl) {
        tickerEl.innerHTML = `<span style="color: #929292; font-weight: bold;"> ${idSensor.toUpperCase()} Reportándose </span>`;
    }

    if (window.timerTicker) clearTimeout(window.timerTicker);
    window.timerTicker = setTimeout(() => {
        if (tickerEl) tickerEl.innerHTML = "";
    }, 6000); 

    setTimeout(() => {
        if (!bloqueoPorAlerta) { 
            mapUltimo.setFeatureState(
                { source: 'sensores-alerta', id: index },
                { reportando: false }
            );
        }
    }, duracion); 
}

function reporteInicialSensores() {
    if (!window.MIS_SENSORES || window.MIS_SENSORES.length === 0) return;
    registrarLogSensor("sasepa.net.v8", "conectado al servidor", "conexion");
    if (mapUltimo) {
        window.MIS_SENSORES.forEach((sensor, index) => {
            const estadoGuardado = localStorage.getItem(`sasepa_sensor_${sensor.id}`);
            if (estadoGuardado === 'false') {
                sensor.activo = false;
            }
            if (sensor.activo === false) return;
            mapUltimo.setFeatureState(
                { source: 'sensores-alerta', id: index },
                { reportando: false }
            );
        });
    }
    window.MIS_SENSORES.forEach((sensor, index) => {
        if (sensor.activo === false) {
            const idSensor = sensor.id || "NODO";
            const nombreSensor = sensor.nombre || "Sin Nombre";
            registrarLogSensor(idSensor, `Sin Reporte`, "desconectado");
            return; 
        }
        setTimeout(() => {
            if (!bloqueoPorAlerta) {
                registrarLogSensor(sensor.nombre || sensor.id, `Reportándose`, "online");
                animarReporteSensor(sensor.nombre || sensor.id, 800); 
            }
        }, index * 150); 
    });
}

function limpiarReportesDeSensoresParaAlerta() {
    if (window.timerReporteGlobal) {
        clearTimeout(window.timerReporteGlobal);
        window.timerReporteGlobal = null;
    }
    if (typeof timersSensores !== 'undefined' && timersSensores !== null) {
        Object.keys(timersSensores).forEach((key) => {
            if (timersSensores[key]) {
                clearTimeout(timersSensores[key]);
            }
        });
        timersSensores = {}; 
    }
    if (window.MIS_SENSORES && mapUltimo) {
        window.MIS_SENSORES.forEach((sensor, index) => {
            mapUltimo.setFeatureState(
                { source: 'sensores-alerta', id: index },
                { reportando: false }
            );
        });
    }
    if (mapUltimo) {
        try {
            if (mapUltimo.getLayer('layer-ciudades-circulo')) {
                mapUltimo.removeLayer('layer-ciudades-circulo');
            }
            if (mapUltimo.getSource('ciudades-difusion')) {
                mapUltimo.removeSource('ciudades-difusion');
            }
        } catch (e) {}
    }
    const tickerEl = document.getElementById('ticker-text');
    if (tickerEl) tickerEl.innerHTML = "";
}

async function mostrarAppMonitor() {
    const app = document.getElementById('app-content');
    if (app) app.style.display = 'block';
    const login = document.getElementById('login-screen');
    if (login) login.style.display = 'none';

    inicializarMapa(); 
    iniciarEscuchaSismos();
    ocultarConteoSimulacroNacional();
    inicializarClimaSASEPA();
    cargarPlacasTectonicas();
    
    setTimeout(() => { 
        if(mapUltimo) mapUltimo.resize(); 
    }, 1000);
}

function inicializarClimaSASEPA() {
    let lat = parseFloat(localStorage.getItem('sasepa_lat'));
    let lon = parseFloat(localStorage.getItem('sasepa_lon'));
    const latDefault = 19.42847;
    const lonDefault = -99.12766;
    if (!isNaN(lat) && !isNaN(lon)) {
        cargarDatosClima(lat, lon);
    } else if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const userLat = position.coords.latitude;
                const userLon = position.coords.longitude;
                cargarDatosClima(userLat, userLon);
                localStorage.setItem('sasepa_lat', userLat);
                localStorage.setItem('sasepa_lon', userLon);
            },
            (error) => {
                console.warn("Geolocalización denegada o no disponible. Usando ubicación por defecto (CDMX):", error);
                cargarDatosClima(latDefault, lonDefault);
            },
            { timeout: 10000, enableHighAccuracy: false }
        );
    } else {
        cargarDatosClima(latDefault, lonDefault);
    }
    setInterval(() => {
        let currentLat = parseFloat(localStorage.getItem('sasepa_lat')) || latDefault;
        let currentLon = parseFloat(localStorage.getItem('sasepa_lon')) || lonDefault;
        cargarDatosClima(currentLat, currentLon);
    }, 1200000);
}

async function cargarDatosClima(lat, lon) {
    const urlClima = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`;
    try {
        const respuesta = await fetch(urlClima);
        const datos = await respuesta.json();
        if (datos && datos.current) {
            const temperatura = Math.round(datos.current.temperature_2m);
            const codigoClima = datos.current.weather_code;
            const textoClima = traducirCodigoClima(codigoClima);
            const tempEl = document.getElementById('temp-clima');
            const descEl = document.getElementById('desc-clima');
            if (tempEl) tempEl.textContent = `${temperatura}°C`;
            if (descEl) descEl.textContent = textoClima;
        }
    } catch (error) {
        console.error("Error al obtener los datos del clima:", error);
    }
}

function traducirCodigoClima(code) {
    const mapaClima = {
        0: "Despejado",
        1: "Mayormente despejado",
        2: "Parcialmente nublado",
        3: "Nublado",
        45: "Neblina",
        48: "Neblina con escarcha",
        51: "Llovizna ligera",
        53: "Llovizna",
        55: "Llovizna densa",
        61: "Lluvia ligera",
        63: "Lluvia moderada",
        65: "Lluvia fuerte",
        80: "Chubascos",
        95: "Tormenta eléctrica"
    };
    return mapaClima[code] !== undefined ? mapaClima[code] : "Estable";
}

function actualizarClimaInstantaneo(lat, lon) {
    if (!isNaN(lat) && !isNaN(lon)) {
        localStorage.setItem('sasepa_lat', lat);
        localStorage.setItem('sasepa_lon', lon);
        cargarDatosClima(lat, lon); 
    }
}

function mostrarUbicacionUsuario() {
    if (!mapUltimo) return;
    navigator.geolocation.getCurrentPosition(pos => {
        userCoords = [pos.coords.longitude, pos.coords.latitude];
        if (window.userMarkerUltimo) window.userMarkerUltimo.remove();
        const el = document.createElement('div');
        el.className = 'mapboxgl-user-location-dot';
        el.style.backgroundImage = "url('img/ubicacion.png')";
        el.style.backgroundSize = "cover";
        el.style.width = "40px";   
        el.style.height = "40px";  
        window.userMarkerUltimo = new mapboxgl.Marker(el).setLngLat(userCoords).addTo(mapUltimo);
        actualizarClimaInstantaneo(pos.coords.latitude, pos.coords.longitude);
    }, () => {
        establecerUbicacionDefault();
    }, { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 });
}

function establecerUbicacionDefault() {
    if (!mapUltimo) return;
    userCoords = [-99.1332, 19.4326]; 
    if (window.userMarkerUltimo) window.userMarkerUltimo.remove();
    const el = document.createElement('div');
    el.className = 'mapboxgl-user-location-dot';
    el.style.backgroundImage = "url('img/ubicacion.png')";
    el.style.backgroundSize = "cover";
    el.style.width = "40px";   
    el.style.height = "40px";  
    window.userMarkerUltimo = new mapboxgl.Marker(el).setLngLat(userCoords).addTo(mapUltimo);
    actualizarClimaInstantaneo(19.4326, -99.1332);
    const tickerEl = document.getElementById('ticker-text');
    if (tickerEl) {
        tickerEl.innerHTML = "<span style='color: #ffcc00;'>UBICACIÓN PREDETERMINADA: CIUDAD DE MÉXICO</span>";
        if (window.timerTicker) clearTimeout(window.timerTicker);
        window.timerTicker = setTimeout(() => { tickerEl.innerHTML = ""; }, 5000);
    }
}

function cambiarUbicacionManual() {
    if (!mapUltimo || bloqueoPorAlerta) return;
    const msg = ">>\nIngrese destino de monitoreo (Ciudad, Estado):";
    try {
        let ciudad = prompt(msg);
        if (ciudad !== undefined && ciudad !== null) {
            if (ciudad.trim() !== "") continuarGeocodingSasepa(ciudad);
            return;
        }
    } catch(e) {}
    if (!document.getElementById('sasepa-prompt-container')) {
        let contenedor = document.createElement('div');
        contenedor.id = 'sasepa-prompt-container';
        contenedor.style = "position:absolute;bottom:70px;left:50%;transform:translateX(-50%);background:#0c0c0c;border:2px solid #00ffff;padding:25px;z-index:99999;font-family:monospace;color:#fff;box-shadow:0 0 25px rgba(0,255,255,0.4);border-radius:4px;min-width:320px;box-sizing:border-box;";
        contenedor.innerHTML = `
            <p style="color:#ffff00;margin:0 0 12px 0;font-weight:bold;letter-spacing:1px;font-size:12px;">${msg.replace('\n','<br>')}</p>
            <input type="text" id="prompt-exe-input" style="width:100%;background:#000;border:1px solid #00ffff;color:#fff;padding:8px;margin-bottom:15px;font-family:monospace;outline:none;box-sizing:border-box;" autofocus>
            <div style="text-align:right;">
                <button onclick="cerrarPromptExe()" style="background:#222;color:#aaa;border:1px solid #444;padding:6px 12px;margin-right:8px;cursor:pointer;font-family:monospace;font-size:11px;">CANCELAR</button>
                <button onclick="procesarUbicacionExe()" style="background:#00ffff;color:#000;border:none;padding:6px 15px;font-weight:bold;cursor:pointer;font-family:monospace;font-size:11px;">ACEPTAR</button>
            </div>
        `;
        const padre = document.querySelector('.contenedor-controles-manuales') || document.body;
        padre.appendChild(contenedor);
        const input = document.getElementById('prompt-exe-input');
        input.focus();
        input.onkeydown = (e) => { 
            if (e.key === 'Enter') procesarUbicacionExe(); 
            if (e.key === 'Escape') cerrarPromptExe();
        };
    }
}

function procesarUbicacionExe() {
    const input = document.getElementById('prompt-exe-input');
    if (input) {
        const valor = input.value;
        cerrarPromptExe();
        if (valor && valor.trim() !== "") {
            ejecutarGeocodingDirecto(valor);
        }
    }
}

function ejecutarGeocodingDirecto(query) {
    if (!mapUltimo) return;
    const token = mapboxgl.accessToken;
    if (!token) return;

    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${token}&limit=1&country=MX`;

    fetch(url)
        .then(response => response.json())
        .then(data => {
            if (data && data.features && data.features.length > 0) {
                const coordinates = data.features[0].center; 
                userCoords = coordinates;
                
                const lon = coordinates[0];
                const lat = coordinates[1];

                if (window.userMarkerUltimo) window.userMarkerUltimo.remove();
                
                const el = document.createElement('div');
                el.className = 'mapboxgl-user-location-dot';
                el.style.backgroundImage = "url('img/ubicacion.png')";
                el.style.backgroundSize = "cover";
                el.style.width = "40px";    
                el.style.height = "40px";  
                window.userMarkerUltimo = new mapboxgl.Marker(el)
                    .setLngLat(userCoords)
                    .addTo(mapUltimo);
                actualizarClimaInstantaneo(lat, lon);
            }
        })
        .catch(err => {});
}

function verificarTerminos() {
    const modalTerminos = document.getElementById('modal-terminos');
    if (localStorage.getItem('terminos_aceptados') === 'true') {
        if (modalTerminos) {
            modalTerminos.style.display = 'none';
        }
        mostrarAppMonitor();
    } else {
        mostrarAppMonitor();
        if (modalTerminos) {
            modalTerminos.style.display = 'flex';
        } else {
        }
    }
}

async function aceptarTerminos() {
    localStorage.setItem('terminos_aceptados', 'true');
    const modalTerminos = document.getElementById('modal-terminos');
    if (modalTerminos) {
        modalTerminos.style.display = 'none';
    }
    if (typeof audioContext === 'undefined' || !audioContext) {
        window.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (window.audioContext && window.audioContext.state === 'suspended') {
        await window.audioContext.resume();
    }
    if (window.mapUltimo) {
        window.mapUltimo.resize();
    }
}

async function limpiarAudios() {
    if (window.audioContext && window.audioContext.state !== 'closed') {
        await window.audioContext.suspend(); 
    }
    const todosLosAudios = document.querySelectorAll('audio');
    todosLosAudios.forEach(audio => {
        audio.pause();
        audio.currentTime = 0;
    });
}

function resetTotalMapa() {
    window.estaReseteando = true;
    if (window.audioContext && window.audioContext.state !== 'closed') {
        window.audioContext.suspend();
    }
    document.querySelectorAll('audio').forEach(audio => {
        audio.pause();
        audio.currentTime = 0;
    });
    if (window.intervaloOndasGlobal) {
        clearInterval(window.intervaloOndasGlobal);
        window.intervaloOndasGlobal = null;
    }
    if (window.intervaloETA) {
        clearInterval(window.intervaloETA);
        window.intervaloETA = null;
    }
    if (window.timerTicker) {
        clearTimeout(window.timerTicker);
        window.timerTicker = null;
    }
    if (window.timeoutCierre) {
        clearTimeout(window.timeoutCierre);
        window.timeoutCierre = null;
    }
    window.sismosActivos = [];
    const tickerEl = document.getElementById('ticker-text');
    if (tickerEl) {
        tickerEl.innerHTML = "";
        tickerEl.removeAttribute('data-actual-id');
    }
    const banner = document.getElementById('alert-container');
    if (banner) banner.style.display = 'none';
    const panicOverlay = document.getElementById('panic-overlay');
    if (panicOverlay) panicOverlay.remove();
    const cuadroCiudades = document.getElementById('cuadro-ciudades');
    if (cuadroCiudades) cuadroCiudades.style.display = 'none';
    if (mapUltimo) {
        ['ondas', 'lineas-sensores', 'epicentro', 'ciudades-telemetria', 'ciudades-difusion'].forEach(f => {
            if (mapUltimo.getSource(f)) {
                mapUltimo.getSource(f).setData({ 'type': 'FeatureCollection', 'features': [] });
            }
        });
    }
    setTimeout(() => {
        window.estaReseteando = false;
    }, 300);
}

async function resetearSensores() {
    if (typeof ultimaAlertaId !== 'undefined') {
        ultimaAlertaId = null; 
    }
    localStorage.removeItem('atendida');
    const canalesAudio = ['sonidoEvento', 'sonidoEventoFuerte', 'sonidointensidadleve', 'sonidointensidadmoderado', 'sonidointensidadfuerte'];
    canalesAudio.forEach(id => {
        const audioNode = document.getElementById(id);
        if (audioNode) { 
            audioNode.pause(); 
            audioNode.currentTime = 0; 
            audioNode.loop = false; 
        }
    });
    if (window.audioContext && window.audioContext.state !== 'closed') {
        await window.audioContext.suspend(); 
    }
    if (window.intervaloOndas) clearInterval(window.intervaloOndas);
    if (window.intervaloOndasGlobal) clearInterval(window.intervaloOndasGlobal);
    if (window.intervaloETA) clearInterval(window.intervaloETA);
    if (window.timerTicker) clearTimeout(window.timerTicker); 
    if (window.timeoutCierre) clearTimeout(window.timeoutCierre);
    if (window.timeoutCierreSismoDos) clearTimeout(window.timeoutCierreSismoDos);
    if (window.timeoutCiudades) clearTimeout(window.timeoutCiudades);
    window.intervaloOndas = null; 
    window.intervaloOndasGlobal = null;
    if (window.sismosActivos) window.sismosActivos = [];
    window.lastSismoLat = 0;
    window.lastSismoLon = 0;
    window.lastSismoZona = "";
    window.segundosRestantesETA = null;
    const tickerEl = document.getElementById('ticker-text');
    if (tickerEl) tickerEl.innerHTML = "";
    const banner = document.getElementById('alert-container');
    const bannerBg = document.getElementById('banner-bg');
    if (banner) banner.style.display = 'none';
    if (bannerBg) bannerBg.classList.remove('fuerte-glow', 'moderado-glow');
    const panicOverlay = document.getElementById('panic-overlay');
    if (panicOverlay) panicOverlay.remove();
    const cuadroCiudades = document.getElementById('cuadro-ciudades');
    if (cuadroCiudades) {
        cuadroCiudades.style.display = 'none';
    }
    if (mapUltimo) {
        ['ondas', 'lineas-sensores', 'epicentro', 'ciudades-difusion'].forEach(f => {
            const source = mapUltimo.getSource(f);
            if (source) {
                source.setData({ 'type': 'FeatureCollection', 'features': [] });
            }
        });
        if (mapUltimo.getLayer('layer-sensores-puntos')) {
            mapUltimo.setPaintProperty('layer-sensores-puntos', 'circle-color', '#00ff00');
        }
        if (window.MIS_SENSORES && mapUltimo.getSource('sensores-alerta')) {
            const featuresBase = window.MIS_SENSORES.map((s, index) => {
                const idCorto = (s.id || "").trim().toUpperCase();
                const estadoGuardado = localStorage.getItem(`sasepa_sensor_${idCorto}`);
                if (estadoGuardado === 'false') {
                    s.activo = false;
                }
                const colorFinal = (s.activo === false) ? '#a1a1a1' : '#00ff00';
                const colorEstadoMapbox = (s.activo === false) ? '#a1a1a1' : null;
                mapUltimo.setFeatureState(
                    { source: 'sensores-alerta', id: index },
                    { color: colorEstadoMapbox, reportando: false }
                );
                return {
                    'type': 'Feature',
                    'id': index,
                    'properties': { 
                        'color': colorFinal,
                        'nombre': s.nombre 
                    },
                    'geometry': { 
                        'type': 'Point', 
                        'coordinates': [parseFloat(s.lon), parseFloat(s.lat)] 
                    }
                };
            });
            mapUltimo.getSource('sensores-alerta').setData({ 'type': 'FeatureCollection', 'features': featuresBase });
            bloqueoPorAlerta = false; 
            reporteInicialSensores();
        }
    }
}

function CapturarPantalla() {
    if (typeof html2canvas === 'undefined') {
        const script = document.createElement('script');
        script.src = "https://html2canvas.hertzen.com/dist/html2canvas.min.js";
        script.onload = () => ejecutarCapture();
        document.head.appendChild(script);
    } else {
        ejecutarCapture();
    }

    function ejecutarCapture() {
        const bentoControl = document.querySelector('.contenedor-controles-manuales');
        if (bentoControl) bentoControl.style.opacity = '0';

        html2canvas(document.body, {
            useCORS: true,        
            allowTaint: true,
            backgroundColor: '#0c0c10' 
        }).then(canvas => {
            if (bentoControl) bentoControl.style.opacity = '1';
            const imagenData = canvas.toDataURL('image/png');
            const ahora = new Date();
            const fechaFormato = ahora.toISOString().slice(0,10);
            const horaFormato = ahora.toTimeString().slice(0,8).replace(/:/g, '-');
            const nombreArchivo = `SASEPA_Reporte_${fechaFormato}_${horaFormato}.png`;
            const enlaceDescarga = document.createElement('a');
            enlaceDescarga.href = imagenData;
            enlaceDescarga.download = nombreArchivo;
            document.body.appendChild(enlaceDescarga);
            enlaceDescarga.click();
            document.body.removeChild(enlaceDescarga);
        }).catch(err => {
            if (bentoControl) bentoControl.style.opacity = '1';
        });
    }
}

function abrirConfiguracion() {
    const leyenda = document.querySelector('.leyenda');
    if (leyenda) {
        leyenda.classList.toggle('hidden');

        const estaOculto = leyenda.classList.contains('hidden');
        const cuadroCiudades = document.getElementById('cuadro-ciudades');

        if (cuadroCiudades && cuadroCiudades.style.display !== "none") {
            cuadroCiudades.style.left = estaOculto ? "25px" : "260px";
            cuadroCiudades.style.width = estaOculto ? "220px" : "150px";
            const spans = cuadroCiudades.querySelectorAll('span');
            spans.forEach(s => {
                s.style.fontSize = estaOculto ? "12px" : "10px";
            });
        }
    }
}

function renderizarHistorial() {
    const target = document.getElementById('lista-historial-content');
    if (!target) return;
    target.innerHTML = "";

    if (!listaHistorial || listaHistorial.length === 0) {
        target.innerHTML = "<div style='color: #888; text-align: center; padding: 20px;'>Sin eventos recientes</div>";
        return;
    }

    listaHistorial.forEach(ev => {
        const item = document.createElement('div');
        const intensidad = (ev.intensidad || "").toUpperCase();
        let claseColor = "";
        
        if (intensidad.includes("FUERTE") || intensidad.includes("SEVERE")) claseColor = "hist-fuerte";
        else if (intensidad.includes("MODERADO") || intensidad.includes("MODERATE")) claseColor = "hist-mod";
        else claseColor = "hist-ligero";

        item.className = `historial-item ${claseColor}`;
        item.innerHTML = `
            <div class="historial-header">
                <span class="historial-zona">${ev.zona}</span>
                <span class="historial-tag">${intensidad}</span>
            </div>
            <div class="historial-fecha">
                <i class="far fa-calendar-alt"></i> ${ev.fecha}
            </div>
            <div class="historial-footer">Historial Eventos SASEPA</div>
        `;
        target.appendChild(item);
    });
}

function iniciarReloj() {
    let ultimoSegundo = -1;

    function actualizar() {
        const ahora = new Date();
        const segundoActual = ahora.getSeconds(); 
        if (segundoActual !== ultimoSegundo) {
            ultimoSegundo = segundoActual;
            const h = ahora.toLocaleTimeString('es-MX', { 
                timeZone: 'America/Mexico_City', 
                hour: '2-digit', 
                minute: '2-digit', 
                second: '2-digit', 
                hour12: false 
            });
            const f = ahora.toLocaleDateString('es-MX', { 
                timeZone: 'America/Mexico_City',
                year: 'numeric', 
                month: '2-digit', 
                day: '2-digit' 
            });
            const hEl = document.getElementById('hora-cdmx');
            const fEl = document.getElementById('fecha-cdmx');
            if(hEl) hEl.textContent = h;
            if(fEl) fEl.textContent = f;
        }
    }
    setInterval(actualizar, 100);
    actualizar();
}

function cerrarHistorial() {
    const capa = document.getElementById('capa-lista-historial');
    if (capa) capa.style.display = 'none';
    if (mapUltimo) mapUltimo.resize();
}

function cerrarPromptExe() {
    const el = document.getElementById('sasepa-prompt-container');
    if (el) el.remove();
}

function generarSonidoSasepa(tipo) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (tipo === 'FUERTE') osc.frequency.value = 250;
    else if (tipo === 'MODERADO') osc.frequency.value = 600;
    else osc.frequency.value = 1100;

    osc.type = 'triangle'; 

    const ahora = ctx.currentTime;
    gain.gain.setValueAtTime(0.5, ahora); 
    gain.gain.exponentialRampToValueAtTime(0.0001, ahora + 3); 

    osc.start(ahora);
    osc.stop(ahora + 3);
}

function sincronizarOndas(epicentroCoords, timestampInicio) {
    const ahora = Date.now(); 
    const tiempoTranscurrido = (ahora - timestampInicio) / 1000; 

    if (tiempoTranscurrido > 120) return; 

    let radioP = tiempoTranscurrido * VELOCIDAD_P;
    let radioS = tiempoTranscurrido * VELOCIDAD_S;

    animarOndasDesde(epicentroCoords, radioP, radioS, tiempoTranscurrido);
}

function animarOndasDesde(coords, rP, rS, t) {
    let frames = 0;
    function actualizar() {
        if (!bloqueoPorAlerta || frames > 18000) return; 
        rP += VELOCIDAD_P / 60;
        rS += VELOCIDAD_S / 60;
        if (mapUltimo.getSource('ondaP')) mapUltimo.getSource('ondaP').setData(crearCirculo(coords, rP));
        if (mapUltimo.getSource('ondaS')) mapUltimo.getSource('ondaS').setData(crearCirculo(coords, rS));
        frames++;
        requestAnimationFrame(actualizar);
    }
    actualizar();
}

function solicitarPermisoNotificaciones() {
    if (!("Notification" in window)) {
        console.log("Este navegador no soporta notificaciones de escritorio.");
        return;
    }

    if (Notification.permission !== "granted" && Notification.permission !== "denied") {
        Notification.requestPermission();
    }
}

function enviarNotificacionPush(datos) {
    if (Notification.permission === "granted") {
        const titulo = datos.intensidad.includes("SEVERE") ? "⚠️ ALERTA CRÍTICA ⚠️" : "🔔 SISMO DETECTADO";
        const opciones = {
            body: `Zona: ${datos.zona}\nIntensidad: ${datos.intensidad}\nFecha: ${datos.fecha}`,
            icon: 'img/SASEPA.png', 
            vibrate: [200, 100, 200],
            tag: 'SASEPA', 
            renotify: true
        };

        const notification = new Notification(titulo, opciones);

        notification.onclick = function() {
            window.focus();
            this.close();
        };
    }
}

function mostrarStatusServidorv8() {
    const statusv8 = document.createElement('div');
    statusv8.id = 'status-v8-temporal';

    Object.assign(statusv8.style, {
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: '9999',
        color: '#99bb79', 
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
        fontSize: '1.8em',
        fontWeight: 'bold',
        textShadow: '2px 2px 10px rgba(0,0,0,0.8)',
        pointerEvents: 'none',
        textAlign: 'center',
        opacity: '0',
        transition: 'opacity 1s ease-in-out',
        letterSpacing: '1.5px',
        width: '100%'
    });

    statusv8.innerHTML = 'conectado al servidor: sasepa.net.v8';

    document.body.appendChild(statusv8);

    setTimeout(() => {
        statusv8.style.opacity = '1';
    }, 100);

    setTimeout(() => {
        statusv8.style.opacity = '0';
        setTimeout(() => {
            if (statusv8.parentNode) {
                statusv8.parentNode.removeChild(statusv8);
            }
        }, 1000);
    }, 10000); 
}

function toggleSasepaPanel(event) {
    if (event) event.stopPropagation();
    const panel = document.getElementById('sasepaLayerPanel');
    if (panel) {
        panel.classList.toggle('hidden');
    }
}

function cerrarSasepaPanel() {
    const panel = document.getElementById('sasepaLayerPanel');
    if (panel) {
        panel.classList.add('hidden');
    }
}

function cambiarCapaMapbox(tipo, activo) {
    const visibility = activo ? 'visible' : 'none';
    if (tipo === 'ssn') {
        if (typeof mapUltimo !== 'undefined' && mapUltimo && mapUltimo.getLayer('sismos-ssn-layer')) {
            mapUltimo.setLayoutProperty('sismos-ssn-layer', 'visibility', visibility);
            if (mapUltimo.getLayer('sismos-ssn-layer-glow')) {
                mapUltimo.setLayoutProperty('sismos-ssn-layer-glow', 'visibility', visibility);
            }
            sismosSSNActivosEnMapa = activo;
        } else if (activo) {
            consultarUltimosSismosSSN(false);
        }
        return;
    }
    const mapLayers = {
        'placas': 'placas-layer-id',        
        'sensores': 'layer-sensores-alerta',
        'ondas': 'layer-ondas'             
    };
    const layerId = mapLayers[tipo];
    if (typeof mapUltimo !== 'undefined' && mapUltimo && layerId) {
        if (mapUltimo.getLayer(layerId)) {
            mapUltimo.setLayoutProperty(layerId, 'visibility', visibility);
        } else if (tipo === 'placas' && activo) {
            cargarPlacasTectonicas();
            setTimeout(() => {
                if (mapUltimo.getLayer(layerId)) {
                    mapUltimo.setLayoutProperty(layerId, 'visibility', visibility);
                }
            }, 500);
        }
    }
}

function cargarPlacasTectonicas() {
    if (!mapUltimo || !mapUltimo.isStyleLoaded()) return;
    const urlPlacas = 'https://raw.githubusercontent.com/fraxen/tectonicplates/master/GeoJSON/PB2002_boundaries.json';
    if (!mapUltimo.getSource('placas-source')) {
        mapUltimo.addSource('placas-source', {
            type: 'geojson',
            data: urlPlacas
        });
    }
    if (!mapUltimo.getLayer('placas-layer-id')) {
        mapUltimo.addLayer({
            id: 'placas-layer-id',
            type: 'line',
            source: 'placas-source',
            layout: {
                'visibility': 'none',
                'line-join': 'round',
                'line-cap': 'round'
            },
            paint: {
                'line-color': '#ff7800',
                'line-width': 1.5,
                'line-opacity': 0.7
            }
        });
    }
}

function togglePanelLogs() {
    const panel = document.getElementById('panel-lateral-logs');
    if (!panel) return;
    if (panel.classList.contains('panel-cerrado')) {
        panel.classList.remove('panel-cerrado');
        panel.classList.add('panel-abierto');
    } else {
        panel.classList.remove('panel-abierto');
        panel.classList.add('panel-cerrado');
    }
}

function registrarLogSensor(sensor, mensaje, tipo = 'online') {
    const contenedor = document.getElementById('contenedor-consola-logs');
    if (!contenedor) return;
    const ahora = new Date();
    const horaString = ahora.toTimeString().split(' ')[0];
    const nuevaLinea = document.createElement('div');
    nuevaLinea.classList.add('log-linea', `log-${tipo}`);
    nuevaLinea.setAttribute('data-tipo', tipo);
    let icono = '🟢';
    if (tipo === 'conexion') icono = '🔵';
    if (tipo === 'alerta') icono = '🚨';
    if (tipo === 'desconectado') icono = '🔴';
    nuevaLinea.innerHTML = `[${horaString}] ${icono} <strong>${sensor}</strong>: ${mensaje}`;
    contenedor.appendChild(nuevaLinea);
    if (!usuarioHaciendoScroll) {
        contenedor.scrollTop = contenedor.scrollHeight;
    }
    if (tipo === 'online') {
        contadorPingsTotales++;
        const elPings = document.getElementById('reporte-pings');
        if (elPings) elPings.textContent = contadorPingsTotales;
    }
    if (window.MIS_SENSORES && window.MIS_SENSORES.length > 0) {
        const activos = window.MIS_SENSORES.filter(s => s.activo === true || s.activo === undefined || s.activo === 'true').length;
        const inactivos = window.MIS_SENSORES.filter(s => s.activo === false || s.activo === 'false').length;
        const elOnline = document.getElementById('reporte-online');
        const elOffline = document.getElementById('reporte-offline');
        if (elOnline) elOnline.textContent = activos;
        if (elOffline) elOffline.textContent = inactivos;
    }
}

function filtrarLogs(tipoFiltro) {
const botones = document.querySelectorAll('.filtro-btn');botones.forEach(btn => btn.classList.remove('activo'));const botonActivo = Array.from(botones).find(btn => btn.getAttribute('onclick').includes(`'${tipoFiltro}'`));if (botonActivo) botonActivo.classList.add('activo');
const lineas = document.querySelectorAll('.log-linea');lineas.forEach(linea => {
if (tipoFiltro === 'todos') {
    linea.style.display = 'block';
} else {
    const tipoLinea = linea.getAttribute('data-tipo');
    linea.style.display = (tipoLinea === tipoFiltro) ? 'block' : 'none';
 }
});
}

function limpiarLogs() {
    const contenedor = document.getElementById('contenedor-consola-logs');
    if (contenedor) contenedor.innerHTML = '';
}

function calcularMercalliYColor(mag, profundidad) {
    let profEfectiva = Math.max(profundidad, 5); 
    let intensidadAprox = (1.5 * mag) - (2.2 * Math.log10(profEfectiva)) + 1.0;
    let val = Math.round(intensidadAprox);
    
    if (val < 1) val = 1;
    if (val > 12) val = 12;

    const tablaMercalli = {
        1:  { romano: "I", desc: "No perceptible", color: "#ffffff", efecto: "Microsismos / sismógrafos" },
        2:  { romano: "II", desc: "Muy débil", color: "#b0c4de", efecto: "Sentido en reposo" },
        3:  { romano: "III", desc: "Débil", color: "#778899", efecto: "Sentido en edificios" },
        4:  { romano: "IV", desc: "Ligero", color: "#00ced1", efecto: "Sentido fuera de edificios" },
        5:  { romano: "V", desc: "Moderado", color: "#2ecc71", efecto: "Sentido por casi todos" },
        6:  { romano: "VI", desc: "Fuerte", color: "#f1c40f", efecto: "Sentido por todos" },
        7:  { romano: "VII", desc: "Muy fuerte", color: "#f39c12", efecto: "Daño moderado en estructuras" },
        8:  { romano: "VIII", desc: "Severo", color: "#e67e22", efecto: "Daño considerable en estructuras" },
        9:  { romano: "IX", desc: "Severo", color: "#e74c3c", efecto: "Daño grave y pánico" },
        10: { romano: "X", desc: "Destructivo", color: "#c0392b", efecto: "Daños graves en construcciones resistentes" },
        11: { romano: "XI", desc: "Destructivo", color: "#8e44ad", efecto: "Casi todo derrumbado" },
        12: { romano: "XII", desc: "Destructivo", color: "#111111", efecto: "Destrucción total" }
    };

    return tablaMercalli[val] || tablaMercalli[5];
}

async function consultarUltimosSismosSSN(esVerificacionAutomatica = false) {
    const tickerEl = document.getElementById('ticker-text');
    if (
        typeof sismosSSNActivosEnMapa !== 'undefined' &&
        sismosSSNActivosEnMapa &&
        !esVerificacionAutomatica
    ) {
        sismosSSNActivosEnMapa = false;
        if (typeof popupSSNActual !== 'undefined' && popupSSNActual) {
            popupSSNActual.remove();
            popupSSNActual = null;
        }
        if (typeof mapUltimo !== 'undefined' && mapUltimo) {
            if (mapUltimo.getLayer('sismos-ssn-layer-glow')) {
                mapUltimo.removeLayer('sismos-ssn-layer-glow');
            }
            if (mapUltimo.getLayer('sismos-ssn-layer')) {
                mapUltimo.removeLayer('sismos-ssn-layer');
            }
            if (mapUltimo.getSource('sismos-ssn-source')) {
                mapUltimo.removeSource('sismos-ssn-source');
            }
        }
        if (tickerEl) {
            tickerEl.innerHTML =
                `<span style="color:#ffcc00;font-weight:bold;">
                [SSN] Capa desactivada.
                </span>`;
            setTimeout(() => {
                if (tickerEl) tickerEl.innerHTML = "";
            }, 3000);
        }
        return;
    }
    if (tickerEl && !esVerificacionAutomatica) {
        tickerEl.innerHTML =
            `<span style="color:#00d4ff;font-weight:bold;">
            [SSN] Sincronizando sismos del día...
            </span>`;
    }
    try {
        const rssUrl = 'https://www.ssn.unam.mx/rss/ultimos-sismos.xml';
        const proxies = [
            {
                url: `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(rssUrl)}`,
                esJsonWrapper: false
            },
            {
                url: `https://api.allorigins.win/get?url=${encodeURIComponent(rssUrl)}&_=${Date.now()}`,
                esJsonWrapper: true
            }
        ];
        let xmlText = "";
        for (const proxy of proxies) {
            try {
                const controller = new AbortController();
                const timeout = setTimeout(() => {
                    controller.abort();
                }, 12000);
                const res = await fetch(proxy.url, {
                    method: 'GET',
                    cache: 'no-store',
                    signal: controller.signal,
                    headers: {
                        'Accept': 'application/rss+xml, application/xml, text/xml, */*'
                    }
                });
                clearTimeout(timeout);
                if (!res.ok) {
                    console.warn(
                        `[SSN] Proxy respondió HTTP ${res.status}`
                    );
                    continue;
                }
                let texto = "";
                if (proxy.esJsonWrapper) {
                    const jsonData = await res.json();
                    texto = jsonData.contents || "";
                } else {
                    texto = await res.text();
                }
                if (
                    texto &&
                    texto.includes('<') &&
                    texto.toLowerCase().includes('<item')
                ) {
                    xmlText = texto;
                    break;
                }
            } catch (errProxy) {
                console.warn(
                    "[SSN] Proxy falló, intentando respaldo...",
                    errProxy
                );
            }
        }
        if (!xmlText) {
            throw new Error(
                "No se pudo descargar el RSS del SSN mediante los proxies."
            );
        }
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, "text/xml");
        if (xmlDoc.querySelector('parsererror')) {
            throw new Error("El RSS del SSN contiene XML inválido.");
        }
        const items = xmlDoc.getElementsByTagName('item');
        if (!items || items.length === 0) {
            throw new Error("El RSS no contiene eventos.");
        }
        const partesFecha = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Mexico_City',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).formatToParts(new Date());
        const obtenerParte = (tipo) =>
            partesFecha.find(p => p.type === tipo)?.value || "";
        const fechaCDMX =
            `${obtenerParte('year')}-${obtenerParte('month')}-${obtenerParte('day')}`;

        let geojsonFeatures = [];
        for (const item of items) {
            const titulo =
                item.querySelector('title')?.textContent?.trim() || "";
            const desc =
                item.querySelector('description')?.textContent || "";
            const comaIndex = titulo.indexOf(',');
            if (comaIndex === -1) continue;
            const mag = parseFloat(
                titulo.substring(0, comaIndex).trim()
            );
            const localizacion =
                titulo.substring(comaIndex + 1).trim();
            if (!Number.isFinite(mag)) continue;
            const fechaMatch = desc.match(
                /Fecha:\s*(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2})/i
            );
            let fechaHoraText = "";
            if (fechaMatch) {
                fechaHoraText =
                    `${fechaMatch[1]} ${fechaMatch[2]}`;
            } else {
                const fechaAlternativa = desc.match(
                    /\b(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})\b/
                );
                if (fechaAlternativa) {
                    fechaHoraText = fechaAlternativa[1];
                }
            }
            if (!fechaHoraText) continue;
            const fechaEvento = fechaHoraText.substring(0, 10);
            if (fechaEvento !== fechaCDMX) continue;
            let lat = NaN;
            let lon = NaN;
            const nodosLat = item.getElementsByTagNameNS(
                '*',
                'lat'
            );
            const nodosLon = item.getElementsByTagNameNS(
                '*',
                'long'
            );
            if (nodosLat.length > 0 && nodosLon.length > 0) {
                lat = parseFloat(nodosLat[0].textContent);
                lon = parseFloat(nodosLon[0].textContent);
            }
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
                const coordsMatch = desc.match(
                    /Lat\/Lon:\s*(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)/i
                );
                if (coordsMatch) {
                    lat = parseFloat(coordsMatch[1]);
                    lon = parseFloat(coordsMatch[2]);
                }
            }
            if (
                !Number.isFinite(lat) ||
                !Number.isFinite(lon) ||
                lat < -90 ||
                lat > 90 ||
                lon < -180 ||
                lon > 180
            ) {
                continue;
            }
            const profMatch = desc.match(
                /Profundidad:\s*([\d.]+)/i
            );
            const prof = profMatch
                ? parseFloat(profMatch[1])
                : 10;
            const mercalliInfo =
                typeof calcularMercalliYColor === 'function'
                    ? calcularMercalliYColor(mag, prof)
                    : {
                        color: '#ffcc00',
                        romano: 'IV',
                        desc: 'Moderado',
                        efecto: 'Percibido'
                    };
            geojsonFeatures.push({
                type: 'Feature',
                geometry: {
                    type: 'Point',
                    coordinates: [lon, lat]
                },
                properties: {
                    magnitud: mag.toFixed(1),
                    localizacion: localizacion,
                    profundidad: prof.toFixed(1) + " km",
                    fecha: fechaHoraText,
                    color: mercalliInfo.color,
                    mercalliRomano: mercalliInfo.romano,
                    mercalliDesc: mercalliInfo.desc,
                    efecto: mercalliInfo.efecto
                }
            });
        }
        geojsonFeatures.sort((a, b) => {
            return new Date(b.properties.fecha.replace(' ', 'T')) -
                   new Date(a.properties.fecha.replace(' ', 'T'));
        });
        if (geojsonFeatures.length > 0) {
            const sismoMasReciente = geojsonFeatures[0];
            const identificadorActual =
                `${sismoMasReciente.properties.fecha}-` +
                `${sismoMasReciente.properties.magnitud}-` +
                `${sismoMasReciente.properties.localizacion}`;
            if (
                esVerificacionAutomatica &&
                typeof ultimoSismoSSNRegistrado !== 'undefined' &&
                ultimoSismoSSNRegistrado !== null &&
                ultimoSismoSSNRegistrado !== identificadorActual
            ) {
                if (
                    typeof sonidoActivado === 'undefined' ||
                    sonidoActivado
                ) {
                    const audioSSN =
                        document.getElementById('sonidoreportessn');
                    if (audioSSN) {
                        audioSSN.currentTime = 0;
                        audioSSN.play().catch(err => {
                            console.warn(
                                err
                            );
                        });
                    }
                }
                if (tickerEl) {
                    tickerEl.innerHTML = `
                        <div style="
                            background:rgba(0,212,255,0.2);
                            border-left:4px solid #00d4ff;
                            padding:5px 10px;
                            color:#00d4ff;
                            font-weight:bold;
                            font-family:monospace;
                            border-radius:4px;
                        ">
                            <i class="fas fa-exclamation-circle"></i>
                            [SSN] ¡NUEVO SISMO REGISTRADO!
                            M${sismoMasReciente.properties.magnitud}
                            ${sismoMasReciente.properties.localizacion}
                        </div>
                    `;
                    setTimeout(() => {
                        if (tickerEl) tickerEl.innerHTML = "";
                    }, 10000);
                }
            }
            ultimoSismoSSNRegistrado = identificadorActual;
        }
        const pintarEnMapaSSN = () => {
            if (
                geojsonFeatures.length === 0 ||
                typeof mapUltimo === 'undefined' ||
                !mapUltimo ||
                !mapUltimo.isStyleLoaded()
            ) {
                return;
            }
            sismosSSNActivosEnMapa = true;
            const datosGeoJSON = {
                type: 'FeatureCollection',
                features: geojsonFeatures
            };
            let source = mapUltimo.getSource('sismos-ssn-source');
            if (source) {
                source.setData(datosGeoJSON);
            } else {
                mapUltimo.addSource('sismos-ssn-source', {
                    type: 'geojson',
                    data: datosGeoJSON
                });
            }
            if (!mapUltimo.getLayer('sismos-ssn-layer-glow')) {
                mapUltimo.addLayer({
                    id: 'sismos-ssn-layer-glow',
                    type: 'circle',
                    source: 'sismos-ssn-source',
                    paint: {
                        'circle-radius': 10,
                        'circle-color': ['get', 'color'],
                        'circle-opacity': 0.5,
                        'circle-blur': 0.5
                    }
                });
            }
            if (!mapUltimo.getLayer('sismos-ssn-layer')) {
                mapUltimo.addLayer({
                    id: 'sismos-ssn-layer',
                    type: 'circle',
                    source: 'sismos-ssn-source',
                    paint: {
                        'circle-radius': 4.5,
                        'circle-color': ['get', 'color'],
                        'circle-stroke-width': 1.5,
                        'circle-stroke-color': '#ffffff'
                    }
                });
            }
            if (!mapUltimo.__ssnClickHandler) {
                mapUltimo.__ssnClickHandler = (e) => {
                    if (!e.features || !e.features.length) return;
                    const p = e.features[0].properties;
                    if (
                        typeof popupSSNActual !== 'undefined' &&
                        popupSSNActual
                    ) {
                        popupSSNActual.remove();
                    }
                    const htmlChingon = `
                        <div style="
                            padding:0;
                            margin:-10px;
                            border-radius:10px;
                            overflow:hidden;
                            background:#0b1120;
                            border:1px solid #38bdf8;
                            box-shadow:0 10px 25px rgba(0,0,0,0.5);
                        ">
                            <div style="
                                background:linear-gradient(90deg,#0284c7,#0f172a);
                                padding:8px 12px;
                                color:white;
                                font-weight:bold;
                                text-transform:uppercase;
                                font-size:10px;
                                letter-spacing:1px;
                            ">
                                <i class="fas fa-wave-square"></i>
                                REPORTE OFICIAL SSN (HOY)
                            </div>

                            <div style="padding:12px;">

                                <div style="
                                    display:flex;
                                    align-items:center;
                                    margin-bottom:8px;
                                ">
                                    <div style="
                                        font-size:18px;
                                        color:#fbbf24;
                                        margin-right:10px;
                                        font-weight:800;
                                    ">
                                        M ${p.magnitud}
                                    </div>

                                    <div>
                                        <div style="
                                            color:#94a3b8;
                                            font-size:9px;
                                            text-transform:uppercase;
                                        ">
                                            Intensidad Mercalli
                                        </div>

                                        <div style="
                                            color:${p.color};
                                            font-weight:bold;
                                            font-size:11px;
                                        ">
                                            ${p.mercalliRomano}
                                            ${p.mercalliDesc}
                                        </div>
                                    </div>
                                </div>

                                <div style="
                                    color:#f1f5f9;
                                    font-size:11px;
                                    margin-bottom:8px;
                                    line-height:1.3;
                                ">
                                    ${p.localizacion}
                                </div>

                                <div style="
                                    display:flex;
                                    justify-content:space-between;
                                    border-top:1px solid #1e293b;
                                    padding-top:8px;
                                ">
                                    <div style="
                                        color:#38bdf8;
                                        font-size:9px;
                                    ">
                                        PROF:
                                        <span style="color:#fff">
                                            ${p.profundidad}
                                        </span>
                                    </div>

                                    <div style="
                                        color:#38bdf8;
                                        font-size:9px;
                                    ">
                                        FECHA:
                                        <span style="color:#fff">
                                            ${p.fecha}
                                        </span>
                                    </div>
                                </div>

                            </div>
                        </div>
                    `;

                    popupSSNActual = new mapboxgl.Popup({
                        className: 'popup-ssn-custom'
                    })
                        .setLngLat(e.lngLat)
                        .setHTML(htmlChingon)
                        .addTo(mapUltimo);
                };

                mapUltimo.on(
                    'click',
                    'sismos-ssn-layer',
                    mapUltimo.__ssnClickHandler
                );
            }
        };

        if (geojsonFeatures.length > 0) {

            if (
                typeof mapUltimo !== 'undefined' &&
                mapUltimo &&
                mapUltimo.isStyleLoaded()
            ) {
                pintarEnMapaSSN();

            } else if (
                typeof mapUltimo !== 'undefined' &&
                mapUltimo
            ) {

                if (!window.__ssnMapWaitTimer) {

                    window.__ssnMapWaitTimer = setInterval(() => {

                        if (
                            typeof mapUltimo !== 'undefined' &&
                            mapUltimo &&
                            mapUltimo.isStyleLoaded()
                        ) {

                            clearInterval(window.__ssnMapWaitTimer);
                            window.__ssnMapWaitTimer = null;

                            pintarEnMapaSSN();
                        }

                    }, 400);

                    setTimeout(() => {

                        if (window.__ssnMapWaitTimer) {
                            clearInterval(window.__ssnMapWaitTimer);
                            window.__ssnMapWaitTimer = null;
                        }

                    }, 30000);
                }
            }

            if (tickerEl && !esVerificacionAutomatica) {

                tickerEl.innerHTML = `
                    <div style="
                        background:rgba(0,212,255,0.1);
                        border-left:4px solid #00d4ff;
                        padding:5px 10px;
                        color:#00d4ff;
                        font-weight:bold;
                        font-family:monospace;
                        border-radius:4px;
                    ">
                        <i class="fas fa-satellite-dish"></i>
                        [SSN] ${geojsonFeatures.length} SISMOS CARGADOS
                    </div>
                `;

                setTimeout(() => {
                    if (tickerEl) tickerEl.innerHTML = "";
                }, 10000);
            }

        } else {

            if (tickerEl && !esVerificacionAutomatica) {

                tickerEl.innerHTML = `
                    <span style="color:#ffcc00;">
                        No hay sismos registrados para el día de hoy.
                    </span>
                `;

                setTimeout(() => {
                    if (tickerEl) tickerEl.innerHTML = "";
                }, 10000);
            }
        }

    } catch (e) {

        console.error("[SSN] Error:", e);

        if (tickerEl && !esVerificacionAutomatica) {

            tickerEl.innerHTML = `
                <span style="color:#ff3333;">
                    Error al conectar con el SSN.
                    Vuelve a intentar.
                </span>
            `;

            setTimeout(() => {
                if (tickerEl) tickerEl.innerHTML = "";
            }, 10000);
        }
    }
}

function iniciarProgramadorSSN() {
    if (window.__ssnProgramadorIniciado) {
        return;
    }

    window.__ssnProgramadorIniciado = true;

    console.log("[SSN] Programador automático iniciado.");

    setTimeout(() => {
        consultarUltimosSismosSSN(false);
    }, 2000);

    setInterval(() => {
        consultarUltimosSismosSSN(true);
    }, 600000);
}

function iniciarCicloAudioYVozTsunami(mensajeVoz) {
    detenerAudioYVozTsunami();
    if (typeof sonidoActivado !== 'undefined' && !sonidoActivado) return;

    const audioTsunami = document.getElementById('sonidoTsunami');
    if (!audioTsunami) return;

    bucleTsunamiActivo = true;
    const tiempoFinBucle = Date.now() + 125000;

    timerFinAudioTsunami = setTimeout(() => {
        detenerAudioYVozTsunami();
    }, 125000);

    const reproducirPasoSonido = () => {
        if (!bucleTsunamiActivo || Date.now() >= tiempoFinBucle) {
            detenerAudioYVozTsunami();
            return;
        }
        audioTsunami.loop = false;
        audioTsunami.currentTime = 0;
        audioTsunami.onended = () => {
            if (!bucleTsunamiActivo || Date.now() >= tiempoFinBucle) {
                detenerAudioYVozTsunami();
                return;
            }
            reproducirPasoVoz();
        };
        audioTsunami.play().catch(() => {
            if (bucleTsunamiActivo && Date.now() < tiempoFinBucle) {
                reproducirPasoVoz();
            }
        });
    };

    const reproducirPasoVoz = () => {
        if (!bucleTsunamiActivo || Date.now() >= tiempoFinBucle) {
            detenerAudioYVozTsunami();
            return;
        }
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const msg = new SpeechSynthesisUtterance(mensajeVoz);
            msg.lang = 'es-MX';
            msg.rate = 1.15;
            msg.onend = () => {
                if (bucleTsunamiActivo && Date.now() < tiempoFinBucle) {
                    setTimeout(reproducirPasoSonido, 400);
                } else {
                    detenerAudioYVozTsunami();
                }
            };
            msg.onerror = () => {
                if (bucleTsunamiActivo && Date.now() < tiempoFinBucle) {
                    setTimeout(reproducirPasoSonido, 1000);
                }
            };
            window.speechSynthesis.speak(msg);
        } else {
            setTimeout(reproducirPasoSonido, 1000);
        }
    };

    reproducirPasoSonido();
}

function detenerAudioYVozTsunami() {
    bucleTsunamiActivo = false;
    if (timerFinAudioTsunami) {
        clearTimeout(timerFinAudioTsunami);
        timerFinAudioTsunami = null;
    }
    const audioTsunami = document.getElementById('sonidoTsunami');
    if (audioTsunami) {
        audioTsunami.onended = null;
        audioTsunami.pause();
        audioTsunami.currentTime = 0;
    }
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
    }
}

async function obtenerCostasExactasMexico() {
    if (costasExactasMexicoCache) return costasExactasMexicoCache;
    const url = 'https://raw.githubusercontent.com/angelnmara/geojson/master/mexicoHigh.json';
    const res = await fetch(url);
    if (!res.ok) throw new Error("No se pudo cargar el GeoJSON oficial de México");
    const mexicoGeoJSON = await res.json();
    const conteoPuntos = new Map();
    const claveCoord = (coord) => `${coord[0].toFixed(4)},${coord[1].toFixed(4)}`;
    mexicoGeoJSON.features.forEach(f => {
        const vistosEnEstado = new Set();
        const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
        polys.forEach(poly => {
            poly[0].forEach(coord => {
                const k = claveCoord(coord);
                if (!vistosEnEstado.has(k)) {
                    vistosEnEstado.add(k);
                    conteoPuntos.set(k, (conteoPuntos.get(k) || 0) + 1);
                }
            });
        });
    });
    const featuresCosta = [];
    mexicoGeoJSON.features.forEach(f => {
        const nombreEstado = (f.properties.name || f.properties.ESTADO || "").toUpperCase();
        const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
        polys.forEach(poly => {
            const anillo = poly[0];
            let tramoActual = [];
            for (let i = 0; i < anillo.length; i++) {
                const c = anillo[i];
                const esUnicoDeEsteEstado = conteoPuntos.get(claveCoord(c)) === 1;
                const esFronteraNorte = c[1] > 31.32 && c[0] > -114.8 && c[0] < -97.14;
                const esFronteraSur = c[1] < 17.85 && c[0] > -92.25 && c[0] < -88.25;
                if (esUnicoDeEsteEstado && !esFronteraNorte && !esFronteraSur) {
                    tramoActual.push(c);
                } else {
                    if (tramoActual.length >= 2) {
                        featuresCosta.push({
                            type: "Feature",
                            properties: { name: nombreEstado },
                            geometry: { type: "LineString", coordinates: tramoActual }
                        });
                    }
                    tramoActual = [];
                }
            }
            if (tramoActual.length >= 2) {
                featuresCosta.push({
                    type: "Feature",
                    properties: { name: nombreEstado },
                    geometry: { type: "LineString", coordinates: tramoActual }
                });
            }
        });
    });
    costasExactasMexicoCache = { type: "FeatureCollection", features: featuresCosta };
    return costasExactasMexicoCache;
}

async function ejecutarAlertaTsunami(d) {
    const container = document.getElementById('tsunami-minibanner');
    const cardBg = document.getElementById('tsunami-minibanner-bg');
    const badgeEl = document.getElementById('tsunami-mini-badge');
    const infoEl = document.getElementById('tsunami-mini-info');
    const estadosEl = document.getElementById('tsunami-mini-estados');
    const lineaEstadosLabel = document.querySelector('.tsunami-mini-estados-linea strong');
    if (!container) return;

    const nivelUpper = (d.nivel || "ADVERTENCIA DE TSUNAMI").toUpperCase();
    let colorCosta = "#facc15";
    let badgeBg = "#facc15";
    let badgeText = "#000000";
    let claseFondo = "tsunami-mini-amarillo";
    let colorEtiquetaEstados = "#fde047";

    if (nivelUpper.includes("ALARMA") || nivelUpper.includes("EVACUACIÓN") || nivelUpper.includes("WARNING")) {
        colorCosta = "#ff0000";
        badgeBg = "#ff0000";
        badgeText = "#ffffff";
        claseFondo = "tsunami-mini-rojo";
        colorEtiquetaEstados = "#ff6b6b";
    } else if (nivelUpper.includes("ALERTA") || nivelUpper.includes("ADVISORY")) {
        colorCosta = "#ff6b00";
        badgeBg = "#ff6b00";
        badgeText = "#ffffff";
        claseFondo = "tsunami-mini-naranja";
        colorEtiquetaEstados = "#ffa94d";
    } else if (nivelUpper.includes("INFORMATIVO") || nivelUpper.includes("BOLETÍN")) {
        colorCosta = "#22c55e";
        badgeBg = "#22c55e";
        badgeText = "#000000";
        claseFondo = "tsunami-mini-verde";
        colorEtiquetaEstados = "#4ade80";
    }
    cardBg.classList.remove('tsunami-mini-verde', 'tsunami-mini-amarillo', 'tsunami-mini-naranja', 'tsunami-mini-rojo');
    cardBg.classList.add(claseFondo);
    badgeEl.textContent = nivelUpper;
    badgeEl.style.background = badgeBg;
    badgeEl.style.color = badgeText;
    if (lineaEstadosLabel) lineaEstadosLabel.style.color = colorEtiquetaEstados;
    const fallbackEstados = typeof ESTADOS_COSTEROS_MEXICO !== 'undefined' ? ESTADOS_COSTEROS_MEXICO : [];
    const listaEstados = Array.isArray(d.estados) && d.estados.length > 0
        ? d.estados.map(e => e.toUpperCase())
        : fallbackEstados;
    infoEl.textContent = `Oleaje: ${d.altura || "Por evaluar"} • Arribo (ETA): ${d.eta || "En cálculo"}`;
    estadosEl.textContent = listaEstados.join(" • ");
    container.style.display = 'block';
    if (timerAutoCierreTsunami) clearTimeout(timerAutoCierreTsunami);
    timerAutoCierreTsunami = setTimeout(() => {
        cerrarAlertaTsunami();
    }, 600000);
    try {
        const costasGeoJSON = await obtenerCostasExactasMexico();
        const featuresFiltrados = costasGeoJSON.features.filter(f => {
            const nombreEstado = (f.properties.name || "")
                .toUpperCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "");
            return listaEstados.some(est => {
                const estNorm = est.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                if (estNorm === "BAJA CALIFORNIA" && nombreEstado.includes("SUR")) return false;
                return nombreEstado.includes(estNorm) || estNorm.includes(nombreEstado);
            });
        });
        const geojsonFinal = { type: "FeatureCollection", features: featuresFiltrados };
        if (typeof mapUltimo !== 'undefined' && mapUltimo && mapUltimo.isStyleLoaded()) {
            if (!mapUltimo.getSource('tsunami-costa-source')) {
                mapUltimo.addSource('tsunami-costa-source', { type: 'geojson', data: geojsonFinal });
                mapUltimo.addLayer({
                    id: 'tsunami-costa-glow',
                    type: 'line',
                    source: 'tsunami-costa-source',
                    layout: { 'line-join': 'round', 'line-cap': 'round' },
                    paint: {
                        'line-color': colorCosta,
                        'line-width': 10,
                        'line-opacity': 0.5,
                        'line-blur': 5
                    }
                });
                mapUltimo.addLayer({
                    id: 'tsunami-costa-core',
                    type: 'line',
                    source: 'tsunami-costa-source',
                    layout: { 'line-join': 'round', 'line-cap': 'round' },
                    paint: {
                        'line-color': colorCosta,
                        'line-width': 3,
                        'line-opacity': 0.95
                    }
                });
            } else {
                mapUltimo.getSource('tsunami-costa-source').setData(geojsonFinal);
                mapUltimo.setPaintProperty('tsunami-costa-glow', 'line-color', colorCosta);
                mapUltimo.setPaintProperty('tsunami-costa-core', 'line-color', colorCosta);
                mapUltimo.setLayoutProperty('tsunami-costa-glow', 'visibility', 'visible');
                mapUltimo.setLayoutProperty('tsunami-costa-core', 'visibility', 'visible');
            }
        }
    } catch (errGeo) {
        console.warn("[TSUNAMI] Error dibujando línea costera:", errGeo);
    }
    const claveNotificacion = `${d.id || 'manual'}_${nivelUpper}`;
    if (ultimoIdTsunamiSonado !== claveNotificacion) {
        ultimoIdTsunamiSonado = claveNotificacion;
        const textoVoz = `Atención. ${nivelUpper} emitida para las costas de ${listaEstados.join(', ')}.`;
        iniciarCicloAudioYVozTsunami(textoVoz);
    }
}

function cerrarAlertaTsunami() {
    detenerAudioYVozTsunami();
    if (timerAutoCierreTsunami) {
        clearTimeout(timerAutoCierreTsunami);
        timerAutoCierreTsunami = null;
    }
    const container = document.getElementById('tsunami-minibanner');
    if (container) container.style.display = 'none';
    if (typeof mapUltimo !== 'undefined' && mapUltimo) {
        ['tsunami-costa-glow', 'tsunami-costa-core'].forEach(layerId => {
            if (mapUltimo.getLayer(layerId)) {
                mapUltimo.setLayoutProperty(layerId, 'visibility', 'none');
            }
        });
    }
}

function desbloquearAudioGlobal() {
    const audios = document.querySelectorAll('audio');
    audios.forEach(audio => {
        audio.play().then(() => {
            audio.pause();
            audio.currentTime = 0;
        }).catch(e => {});
    });
    window.sonidoActivado = true;
    if (typeof sonidoActivado !== 'undefined') sonidoActivado = true;
    localStorage.setItem('sasepa_audio_desbloqueado', 'true');
    const btn = document.getElementById('btn-desbloquear-audio');
    if (btn) {
        btn.style.display = 'none';
    }
    console.log("🔊 Audio desbloqueado por el usuario.");
}

document.addEventListener('DOMContentLoaded', () => {
    if(typeof generarRepetidorasSasmex === 'function') window.REPETIDORAS_SASMEX = generarRepetidorasSasmex();
    if(typeof solicitarPermisoNotificaciones === 'function') solicitarPermisoNotificaciones();
    if(typeof iniciarReloj === 'function') iniciarReloj();
    if(typeof monitoreoServicio === 'function') monitoreoServicio();
    iniciarProgramadorSSN();
    const loginEl = document.getElementById('login-screen');
    const app = document.getElementById('app-content');
    if (loginEl) loginEl.style.display = 'none';
    if (app) app.style.display = 'block';
    if (localStorage.getItem('sasepa_audio_desbloqueado') === 'true') {
        const btn = document.getElementById('btn-desbloquear-audio');
        if (btn) btn.style.display = 'none';
    }
    const s = document.createElement('script');
    s.src = "js/sensores.js?v=" + Date.now();
    s.onload = () => {
        if(typeof verificarTerminos === 'function') verificarTerminos();
        if(typeof ocultarConteoSimulacroNacional === 'function') ocultarConteoSimulacroNacional(); 
    };
    document.head.appendChild(s);
});

document.addEventListener('click', (e) => {
    const panel = document.getElementById('sasepaLayerPanel');
    const btn = document.getElementById('btnToggleLayers');
    if (panel && btn && !panel.contains(e.target) && !btn.contains(e.target)) {
        panel.classList.add('hidden');
    }
});