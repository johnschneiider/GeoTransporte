# SPEC.md - RouteOptimizer Pro

## 1. Stack Tecnológico

**Elección: Node.js + Express**

Justificación:
- Mejor integración con APIs de mapas en tiempo real (Google Maps, OSRM)
- JSON nativo para intercambio de datos
- Excelente para aplicaciones real-time
- Gran ecosistema de paquetes para геocodificación y routing
- Mobile-first: JavaScript compartido con frontend

## 2. Arquitectura

```
├── backend/
│   ├── src/
│   │   ├── index.js          # Servidor Express
│   │   ├── routes/
│   │   │   └── routes.js     # Endpoints API
│   │   ├── services/
│   │   │   ├── geocoding.js  # Geocodificación
│   │   │   ├── optimizer.js   # Algoritmo TSP
│   │   │   └── router.js      # Cálculo de rutas
│   │   └── utils/
│   │       └── cache.js       # Caché de rutas
│   └── package.json
│
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── index.js
    │   ├── styles.css
    │   └── app.js
    └── package.json
```

## 3. APIs Externas

**Primaria: OpenStreetMap + OSRM (Open Source)**
- OSRM Demo Server para routing
- Nominatim para geocodificación
- Sin costo

**Fallback: Google Maps API** (configurable)

## 4. Algoritmo de Optimización

### TSP - Traveling Salesman Problem

**Implementación híbrida:**
1. Nearest Neighbor (inicialización rápida)
2. 2-opt (mejora iterativa)
3. Considera tiempo y distancia

## 5. Funcionalidades

### 5.1 Entrada de Datos
- Input manual de direcciones
- Editar/eliminar puntos
- Geocodificación automática
- Validación de direcciones

### 5.2 Ubicación Actual
- GPS del navegador (Geolocation API)
- Input manual como fallback

### 5.3 Motor de Optimización
- Algoritmo TSP con heurística
- API OSRM para cálculo de rutas reales
- Optimización por distancia/tiempo

### 5.4 Visualización
- Mapa Leaflet (OpenStreetMap)
- Marcadores: inicio (verde), entregas (azul)
- Polyline de ruta optimizada
- Info popups

### 5.5 Modo Copiloto
- siguiente parada highlighted
- distancia restante
- tiempo estimado
- botón "entrega completada"
- recalculardinámicamente

### 5.6 Reoptimización Dinámica
- Detectar cambios de ubicación
- Recalcular al agregar/eliminar direcciones
- Animación de transición de ruta

## 6. Endpoints API

```
POST /api/optimize
  Body: { addresses: [...], startLocation: {...} }
  Response: { route: [...], totalDistance, totalTime }

POST /api/geocode
  Body: { address: "..." }
  Response: { lat, lng }

POST /api/route
  Body: { points: [...] }
  Response: { geometry, distance, duration }
```

## 7. UI/UX

### Diseño Mobile-First
- Vista optimizada para móvil (375px+)
- Touch-friendly: botones grandes
- Modo oscuro por defecto
- Feedback visual instantáneo

### Colores
- Primary: #2563eb (azul)
- Success: #16a34a (verde)
- Background: #0f172a (dark)
- Surface: #1e293b
- Text: #f1f5f9

### Layout
- Header: título + acciones
- Mapa (60% altura)
- Panel de direcciones (scrollable)
- Botón flotante "Optimizar"

## 8. Escalabilidad

- Estructura de proyecto modular
- Backend separado del frontend
- Cache Redis-ready (interfaz preparada)
- Preparado para múltiples repartidores
