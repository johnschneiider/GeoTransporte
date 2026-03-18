const axios = require('axios');

async function getRoute(points) {
  if (points.length < 2) {
    return {
      geometry: { type: 'LineString', coordinates: points.map(p => [p.lng, p.lat]) },
      distance: 0,
      duration: 0,
      legs: []
    };
  }

  return calculateFallbackRoute(points);
}

function calculateFallbackRoute(points) {
  let totalDistance = 0;
  let totalDuration = 0;
  const coordinates = [];

  for (let i = 0; i < points.length; i++) {
    coordinates.push([points[i].lng, points[i].lat]);
    
    if (i > 0) {
      const R = 6371;
      const dLat = (points[i].lat - points[i-1].lat) * Math.PI / 180;
      const dLng = (points[i].lng - points[i-1].lng) * Math.PI / 180;
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(points[i-1].lat * Math.PI / 180) * Math.cos(points[i].lat * Math.PI / 180) *
        Math.sin(dLng/2) * Math.sin(dLng/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      const dist = R * c * 1000;
      totalDistance += dist;
      totalDuration += dist / 8.3;
    }
  }

  return {
    geometry: { type: 'LineString', coordinates },
    distance: totalDistance,
    duration: totalDuration,
    legs: []
  };
}

async function getRouteBetweenPoints(origin, destination) {
  return getRoute([origin, destination]);
}

module.exports = { getRoute, getRouteBetweenPoints };
