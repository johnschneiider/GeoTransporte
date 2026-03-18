const express = require('express');
const cors = require('cors');
const { GeolocationAgent } = require('./agents/geolocation');
const { RouteOptimizationAgent } = require('./agents/routeOptimization');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const geolocationAgent = new GeolocationAgent();
const routeAgent = new RouteOptimizationAgent();

function log(msg) {
  console.log(`[${new Date().toISOString()}] ${msg}`);
}

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 3) {
      return res.json({ suggestions: [] });
    }

    const result = await geolocationAgent.geocodeAddress(q);
    const suggestions = result.success ? [{
      address: result.address,
      lat: result.lat,
      lng: result.lng,
      city: result.city
    }] : [];

    res.json({ suggestions });
  } catch (error) {
    res.json({ suggestions: [], error: error.message });
  }
});

app.post('/api/geolocate', async (req, res) => {
  const { lat, lng } = req.body;
  if (lat && lng) {
    const verified = await geolocationAgent.verifyLocation(lat, lng);
    geolocationAgent.setLocation({ lat, lng });
    return res.json(verified);
  }
  res.json({ error: 'Coordenadas requeridas' });
});

app.post('/api/optimize', async (req, res) => {
  try {
    const { addresses, startLocation } = req.body;

    if (!addresses || !Array.isArray(addresses) || addresses.length === 0) {
      return res.status(400).json({ error: 'Se requieren direcciones' });
    }

    if (!startLocation || !startLocation.lat || !startLocation.lng) {
      return res.status(400).json({ error: 'Se requiere ubicación del usuario' });
    }

    log(`Optimizando ${addresses.length} direcciones desde (${startLocation.lat}, ${startLocation.lng})`);

    const result = await routeAgent.optimizeRoute(startLocation, addresses);

    const optimization = routeAgent.getLastOptimization();
    log(`Optimización completada: ${optimization.totalDistance}m, ${optimization.totalTime}s, ${optimization.numStops} paradas`);

    res.json(result);
  } catch (error) {
    log(`Error en optimización: ${error.message}`);
    res.status(500).json({ error: error.message });
  }
});

app.use(express.static('public'));

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.listen(PORT, () => {
  log(`Server running on port ${PORT}`);
  log(`Agentes cargados: GeolocationAgent, RouteOptimizationAgent`);
});
