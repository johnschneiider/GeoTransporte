/**
 * AGENTE DE OPTIMIZACIÓN DE RUTAS
 * Encargado de crear la ruta más eficiente desde la ubicación del usuario
 * Usa OSRM Trip API para optimización profesional de TSP
 */

const axios = require('axios');

const OSRM_URL = 'https://router.project-osrm.org';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'RouteOptimizer/2.0';

class RouteOptimizationAgent {
  constructor() {
    this.lastRoute = null;
    this.lastOptimization = null;
  }

  async geocodeAddress(address, contextLocation = null) {
    try {
      const params = { q: address, format: 'json', limit: 1, addressdetails: 1 };
      
      if (contextLocation) {
        params.viewbox = `${contextLocation.lng - 0.5},${contextLocation.lat + 0.5},${contextLocation.lng + 0.5},${contextLocation.lat - 0.5}`;
        params.bounded = 1;
      }
      
      const response = await axios.get(`${NOMINATIM_URL}/search`, {
        params,
        headers: { 'User-Agent': USER_AGENT },
        timeout: 8000
      });

      if (response.data && response.data.length > 0) {
        const r = response.data[0];
        
        const lat = parseFloat(r.lat);
        const lng = parseFloat(r.lon);
        
        if (contextLocation) {
          const dist = this.haversineDistance(contextLocation, { lat, lng });
          if (dist > 200) {
            console.log(`[RouteAgent] Result too far (${dist.toFixed(0)}km), retrying without context`);
            return this.geocodeAddress(address, null);
          }
        }
        
        return {
          success: true,
          lat,
          lng,
          address: r.display_name
        };
      }
      
      if (contextLocation) {
        return this.geocodeAddress(address, null);
      }
      
      return { success: false, address };
    } catch (error) {
      if (contextLocation) {
        return this.geocodeAddress(address, null);
      }
      return { success: false, address, error: error.message };
    }
  }

  haversineDistance(p1, p2) {
    const R = 6371;
    const dLat = (p2.lat - p1.lat) * Math.PI / 180;
    const dLng = (p2.lng - p1.lng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(p1.lat * Math.PI / 180) * Math.cos(p2.lat * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  /**
   * nearestInsertionTSP - Mejor algoritmo para rutas reales
   * 1. Empieza desde la ubicación del usuario
   * 2. Inserta el punto más cercano en la mejor posición
   * 3. Repite hasta incluir todos los puntos
   */
  nearestInsertionTSP(startPoint, destinations) {
    if (destinations.length === 0) return [];
    if (destinations.length === 1) return [startPoint, destinations[0]];

    const route = [startPoint];
    const remaining = [...destinations];
    const points = destinations.map(d => ({ lat: d.lat, lng: d.lng, address: d.address }));

    while (remaining.length > 0) {
      let bestInsertion = null;
      let bestCost = Infinity;
      let bestIdx = 1;

      for (const point of remaining) {
        for (let i = 1; i < route.length; i++) {
          if (!route[i]) continue;
          const cost = this.haversineDistance(route[i - 1], point) + 
                       this.haversineDistance(point, route[i]) -
                       this.haversineDistance(route[i - 1], route[i]);

          if (cost < bestCost) {
            bestCost = cost;
            bestInsertion = point;
            bestIdx = i;
          }
        }
        if (!bestInsertion && route.length > 0) {
          bestInsertion = remaining[0];
          bestIdx = route.length;
        }
      }

      if (bestInsertion) {
        route.splice(bestIdx, 0, bestInsertion);
        remaining.splice(remaining.indexOf(bestInsertion), 1);
      }
    }

    return route;
  }

  /**
   * 2-opt improvement - Optimiza la ruta existente
   */
  twoOptImprove(route, maxIterations = 100) {
    if (route.length < 4) return route;

    let improved = true;
    let iterations = 0;
    let bestRoute = [...route];

    while (improved && iterations < maxIterations) {
      improved = false;
      iterations++;

      for (let i = 0; i < bestRoute.length - 2; i++) {
        for (let j = i + 2; j < bestRoute.length; j++) {
          const delta = this.haversineDistance(bestRoute[i], bestRoute[j]) +
                        this.haversineDistance(bestRoute[i + 1], bestRoute[j + 1]) -
                        this.haversineDistance(bestRoute[i], bestRoute[i + 1]) -
                        this.haversineDistance(bestRoute[j], bestRoute[j + 1]);

          if (delta < -0.0001) {
            const newRoute = bestRoute.slice(0, i + 1)
              .concat(bestRoute.slice(i + 1, j + 1).reverse())
              .concat(bestRoute.slice(j + 1));
            bestRoute = newRoute;
            improved = true;
          }
        }
      }
    }

    return bestRoute;
  }

  async optimizeRoute(userLocation, addresses) {
    if (!addresses || addresses.length === 0) {
      throw new Error('Se requieren direcciones');
    }

    console.log(`[RouteAgent] Optimizando ${addresses.length} direcciones desde ubicación del usuario`);

    const geocoded = [];
    for (const addr of addresses) {
      const result = await this.geocodeAddress(addr, userLocation);
      if (result.success) {
        geocoded.push(result);
      }
      await new Promise(r => setTimeout(r, 200));
    }

    if (geocoded.length === 0) {
      throw new Error('No se pudieron geocodificar las direcciones');
    }

    const startPoint = {
      lat: userLocation.lat,
      lng: userLocation.lng,
      address: 'Tu ubicación'
    };

    let optimizedRoute;
    let geometry = [];
    let totalDistance = 0;
    let totalTime = 0;

    if (geocoded.length >= 2) {
      try {
        const tripResult = await this.getOSRMTrip(startPoint, geocoded);
        if (tripResult.success) {
          optimizedRoute = tripResult.route;
          geometry = tripResult.geometry;
          totalDistance = tripResult.distance;
          totalTime = tripResult.duration;
        } else {
          throw new Error('OSRM Trip falló');
        }
      } catch (err) {
        console.log('[RouteAgent] OSRM Trip falló, usando Nearest Insertion:', err.message);
        const route = this.nearestInsertionTSP(startPoint, geocoded);
        optimizedRoute = this.twoOptImprove(route);
        const geoResult = await this.getRouteGeometry(optimizedRoute);
        geometry = geoResult.geometry;
        totalDistance = geoResult.distance;
        totalTime = geoResult.duration;
      }
    } else {
      optimizedRoute = [startPoint, geocoded[0]];
      const geoResult = await this.getRouteGeometry(optimizedRoute);
      geometry = geoResult.geometry;
      totalDistance = geoResult.distance;
      totalTime = geoResult.duration;
    }

    this.lastRoute = optimizedRoute;
    this.lastOptimization = {
      totalDistance,
      totalTime,
      numStops: optimizedRoute.length,
      algorithm: 'OSRM Trip + 2-opt'
    };

    return {
      route: optimizedRoute.map((p, i) => ({ ...p, order: i })),
      totalDistance,
      totalTime,
      geometry: { type: 'LineString', coordinates: geometry }
    };
  }

  async getOSRMTrip(startPoint, destinations) {
    const allPoints = [startPoint, ...destinations];
    const coordinates = allPoints.map(p => `${p.lng},${p.lat}`).join(';');

    try {
      const response = await axios.get(`${OSRM_URL}/trip/v1/driving/${coordinates}`, {
        params: {
          roundtrip: false,
          source: 'first',
          destination: 'last',
          overview: 'full',
          geometries: 'geojson'
        },
        timeout: 20000
      });

      if (response.data.code === 'Ok' && response.data.trips?.length > 0) {
        const trip = response.data.trips[0];
        const waypoints = response.data.waypoints;

        if (!waypoints || waypoints.length === 0) {
          console.log('[RouteAgent] No waypoints returned from OSRM Trip');
          return { success: false };
        }

        const orderedRoute = waypoints
          .sort((a, b) => a.waypoint_index - b.waypoint_index)
          .map((wp, i) => {
            const originalPoint = allPoints[wp.waypoint_index] || allPoints[i] || { address: `Punto ${i}` };
            return {
              lat: wp.location[1],
              lng: wp.location[0],
              address: originalPoint.address || `Punto ${i}`
            };
          });

        return {
          success: true,
          route: orderedRoute,
          geometry: trip.geometry.coordinates,
          distance: trip.distance,
          duration: trip.duration
        };
      } else {
        console.log('[RouteAgent] OSRM Trip returned:', response.data.code);
      }
    } catch (error) {
      console.log('[RouteAgent] OSRM Trip error:', error.message);
    }

    return { success: false };
  }

  async getRouteGeometry(points) {
    if (points.length < 2) {
      return { geometry: [], distance: 0, duration: 0 };
    }

    const coordinates = points.map(p => `${p.lng},${p.lat}`).join(';');

    try {
      const response = await axios.get(`${OSRM_URL}/route/v1/driving/${coordinates}`, {
        params: { overview: 'full', geometries: 'geojson' },
        timeout: 15000
      });

      if (response.data.code === 'Ok' && response.data.routes.length > 0) {
        const route = response.data.routes[0];
        return {
          geometry: route.geometry.coordinates,
          distance: route.distance,
          duration: route.duration
        };
      }
    } catch (error) {
      console.log('[RouteAgent] OSRM Route error:', error.message);
    }

    const straightLine = points.map(p => [p.lng, p.lat]);
    const totalDist = this.calculateTotalDistance(points);

    return {
      geometry: straightLine,
      distance: totalDist * 1000,
      duration: totalDist * 720
    };
  }

  calculateTotalDistance(points) {
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
      total += this.haversineDistance(points[i], points[i + 1]);
    }
    return total;
  }

  getLastOptimization() {
    return this.lastOptimization;
  }

  getLastRoute() {
    return this.lastRoute;
  }
}

module.exports = { RouteOptimizationAgent };
