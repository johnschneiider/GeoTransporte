# GeoTransporte

Aplicación profesional de planificación de rutas de transporte, similar a Uber/Didi/Yango, diseñada para optimizar la logística de entrega y navegación multi-punto.

## Características

- **Geolocalización en tiempo real**: Ubicación del usuario con GPS de alta precisión
- **Búsqueda de direcciones**: Autocompletado con Nominatim (OpenStreetMap)
- **Optimización de rutas**: Algoritmo TSP (Traveling Salesman Problem) usando OSRM Trip API
- **Visualización en mapa**: Mapas interactivos con Leaflet y OpenStreetMap
- **Multi-paradas**: Planifica rutas con múltiples destinos
- **Ruta optimizada**: Calcula la ruta más eficiente desde tu ubicación

## Tecnologías

| Tecnología | Uso |
|------------|-----|
| **JavaScript** | Lenguaje principal |
| **Node.js** | Servidor backend |
| **Express** | Framework HTTP |
| **Leaflet** | Librería de mapas |
| **OSRM** | Enrutamiento y optimización |
| **Nominatim** | Geocodificación |

## Instalación

```bash
# Clonar el repositorio
git clone https://github.com/johnschneiider/GeoTransporte.git
cd GeoTransporte

# Instalar dependencias
npm install

# Iniciar el servidor
npm start
```

## Uso

1. Abre `http://localhost:3000` en tu navegador
2. Permite el acceso a tu ubicación
3. Agrega direcciones usando el campo de búsqueda o tocando el mapa
4. Haz clic en "Optimizar Ruta" para calcular la mejor ruta
5. Visualiza la ruta optimizada en el mapa con distancia y tiempo estimado

## API Endpoints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/search?q=` | Búsqueda de direcciones |
| POST | `/api/geolocate` | Verificar ubicación |
| POST | `/api/optimize` | Optimizar ruta TSP |

## Estructura del Proyecto

```
GeoTransporte/
├── agents/              # Agentes de IA
│   ├── geolocation.js   # Agente de geolocalización
│   └── routeOptimization.js # Agente de optimización
├── public/              # Frontend estático
│   └── index.html       # Aplicación SPA
├── server.js            # Servidor principal
└── package.json         # Dependencias
```

## Licencia

MIT License
