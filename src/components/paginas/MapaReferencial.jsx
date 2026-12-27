import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import IndicacionesLlegada from './IndicacionesLlegada.jsx';
import { UBICACION_CLINICA } from '../../datos/ubicacionClinica.js';

export default function MapaReferencial() {
    const contenedorMapa = useRef(null);
    const mapaRef = useRef(null);
    const capaRecorrido = useRef(null);
    const [origen, setOrigen] = useState(null);
    const [ruta, setRuta] = useState(null);
    const [marcando, setMarcando] = useState(false);

    const cambiarOrigen = (nuevoOrigen) => {
        setOrigen(nuevoOrigen);
        setRuta(null);
    };

    useEffect(() => {
        if (!contenedorMapa.current) return;

        const coordenadas = [
            UBICACION_CLINICA.latitud,
            UBICACION_CLINICA.longitud,
        ];

        const mapa = L.map(contenedorMapa.current).setView(coordenadas, 16);

        L.tileLayer(
            'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
            {
                maxZoom: 19,
                referrerPolicy: 'strict-origin-when-cross-origin',
                attribution:
                    '&copy; OpenStreetMap contributors, Humanitarian OpenStreetMap Team, OpenStreetMap France',
            }
        ).addTo(mapa);

        const iconoClinica = L.divIcon({
            className: 'icono-pin-clinica',
            html: '<div class="pin-clinica"><span>🏥</span></div>',
            iconSize: [36, 36],
            iconAnchor: [18, 36],
            popupAnchor: [0, -34],
        });

        L.marker(coordenadas, { icon: iconoClinica })
            .addTo(mapa)
            .bindPopup(`
        <strong>Clínica NutriVida</strong>
        <p>${UBICACION_CLINICA.direccion}</p>
        <small>Ubicación referencial de la clínica.</small>
      `);

        capaRecorrido.current = L.layerGroup().addTo(mapa);
        mapaRef.current = mapa;

        return () => {
            mapaRef.current = null;
            capaRecorrido.current = null;
            mapa.remove();
        };
    }, []);

    useEffect(() => {
        const mapa = mapaRef.current;
        const capa = capaRecorrido.current;
        if (!mapa || !capa) return undefined;

        capa.clearLayers();
        const destino = [UBICACION_CLINICA.latitud, UBICACION_CLINICA.longitud];

        if (origen) {
            const iconoOrigen = L.divIcon({
                className: 'icono-pin-origen',
                html: '<div class="pin-origen"><span>●</span></div>',
                iconSize: [28, 28],
                iconAnchor: [14, 14],
            });
            L.marker([origen.latitud, origen.longitud], { icon: iconoOrigen, title: 'Punto de partida' })
                .addTo(capa)
                .bindPopup('Punto de partida');
        }

        if (ruta) {
            const linea = L.polyline(ruta.coordenadas, { color: '#1d4ed8', weight: 5, opacity: 0.85 }).addTo(capa);
            mapa.fitBounds(linea.getBounds(), { padding: [40, 40] });
        } else if (origen) {
            mapa.fitBounds(L.latLngBounds([origen.latitud, origen.longitud], destino), { padding: [40, 40] });
        } else {
            mapa.setView(destino, 16);
        }
        return undefined;
    }, [origen, ruta]);

    useEffect(() => {
        const mapa = mapaRef.current;
        if (!mapa || !marcando) return undefined;

        const contenedor = mapa.getContainer();
        contenedor.classList.add('mapa-marcando');
        const alHacerClic = (evento) => {
            setMarcando(false);
            cambiarOrigen({ latitud: evento.latlng.lat, longitud: evento.latlng.lng, fuente: 'mapa' });
        };
        mapa.on('click', alHacerClic);
        return () => {
            mapa.off('click', alHacerClic);
            contenedor.classList.remove('mapa-marcando');
        };
    }, [marcando]);

    return (
        <section
            id="ubicacion"
            className="ubicacion-contacto"
            aria-labelledby="titulo-ubicacion"
        >
            <div className="ubicacion-contacto-info">
                <h2 id="titulo-ubicacion" tabIndex="-1">¿Dónde estamos?</h2>
                <p className="ubicacion-contacto-direccion">{UBICACION_CLINICA.direccion}</p>
                <p className="ubicacion-contacto-aviso">
                    Ubicación de referencia; no corresponde a un inmueble real.
                </p>
            </div>

            <div
                ref={contenedorMapa}
                className="mapa-interactivo"
                role="region"
                aria-label="Mapa de ubicación de Clínica NutriVida"
            />

            <IndicacionesLlegada
                destino={UBICACION_CLINICA}
                origen={origen}
                onOrigen={cambiarOrigen}
                marcando={marcando}
                onMarcando={setMarcando}
                onRuta={setRuta}
            />
        </section>
    );
}
