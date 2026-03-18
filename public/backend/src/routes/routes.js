const express = require('express');
const router = express.Router();
const { geocode, geocodeAddresses, searchSuggestions } = require('../services/geocoding');
const { optimizeRoute } = require('../services/optimizer');
const { getRoute } = require('../services/router');

router.get('/geocode', async (req, res) => {
  try {
    const { address } = req.query;
    if (!address) {
      return res.status(400).json({ error: 'Se requiere dirección' });
    }

    const suggestions = await searchSuggestions(address);
    res.json({ suggestions });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/geocode', async (req, res) => {
  try {
    const { address } = req.body;
    if (!address) {
      return res.status(400).json({ error: 'Se requiere dirección' });
    }

    const result = await geocode(address);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/optimize', async (req, res) => {
  try {
    let { addresses, startLocation } = req.body;
    
    console.log('[OPTIMIZE] Raw:', JSON.stringify(req.body).substring(0, 100));
    console.log('[OPTIMIZE] Addresses:', addresses);
    
    if (!addresses || !Array.isArray(addresses)) {
      addresses = [addresses];
    }

    if (!addresses || addresses.length === 0) {
      return res.status(400).json({ error: 'Se requieren direcciones' });
    }

    const deliveryPoints = await geocodeAddresses(addresses);
    console.log('[OPTIMIZE] Geocoded:', deliveryPoints.length);

    if (deliveryPoints.length === 0) {
      return res.status(400).json({ error: 'No se pudieron geocodificar las direcciones' });
    }

    let allPoints;
    if (startLocation && startLocation.lat && startLocation.lng) {
      allPoints = [startLocation, ...deliveryPoints];
    } else {
      allPoints = deliveryPoints;
    }

    console.log('[OPTIMIZE] All points:', allPoints.length);

    const optimizedIndices = optimizeRoute(allPoints);

    const orderedPoints = optimizedIndices.map(i => allPoints[i]);
    console.log('[OPTIMIZE] Ordered:', orderedPoints.length);

    const routeData = await getRoute(orderedPoints);
    console.log('[OPTIMIZE] Done, distance:', routeData.distance);

    res.json({
      route: orderedPoints.map((p, i) => ({
        lat: p.lat,
        lng: p.lng,
        address: p.address || p.displayName || '',
        order: i,
        isStart: i === 0
      })),
      totalDistance: routeData.distance,
      totalTime: routeData.duration,
      geometry: routeData.geometry
    });
  } catch (error) {
    console.log('[OPTIMIZE ERROR]', error.message);
    res.status(400).json({ error: error.message });
  }
});

router.post('/reoptimize', async (req, res) => {
  try {
    const { points, completedIndices } = req.body;

    if (!points || points.length === 0) {
      return res.status(400).json({ error: 'Se requieren puntos' });
    }

    const remainingPoints = points.filter((_, i) => !completedIndices.includes(i));
    
    if (remainingPoints.length === 0) {
      return res.json({ route: [], message: 'Todas las entregas completadas' });
    }

    const remainingCoords = remainingPoints.map(p => ({ lat: p.lat, lng: p.lng }));
    const optimizedIndices = optimizeRoute(remainingCoords);

    const reorderedPoints = optimizedIndices.map(i => ({
      ...remainingPoints[i],
      order: i
    }));

    const routeData = await getRoute(reorderedPoints);

    res.json({
      route: reorderedPoints,
      totalDistance: routeData.distance,
      totalTime: routeData.duration,
      geometry: routeData.geometry
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
