function calculateDistance(point1, point2) {
  const R = 6371;
  const dLat = toRad(point2.lat - point1.lat);
  const dLng = toRad(point2.lng - point1.lng);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(point1.lat)) * Math.cos(toRad(point2.lat)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

function nearestNeighbor(points, startIndex = 0) {
  if (points.length <= 1) return [0];

  const visited = new Set();
  const route = [startIndex];
  visited.add(startIndex);

  let current = points[startIndex];

  while (route.length < points.length) {
    let nearestIdx = -1;
    let nearestDist = Infinity;

    for (let i = 0; i < points.length; i++) {
      if (!visited.has(i)) {
        const dist = calculateDistance(current, points[i]);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestIdx = i;
        }
      }
    }

    if (nearestIdx !== -1) {
      route.push(nearestIdx);
      visited.add(nearestIdx);
      current = points[nearestIdx];
    }
  }

  return route;
}

function twoOpt(route, points) {
  let improved = true;
  let bestRoute = [...route];
  let bestDistance = calculateTotalDistance(bestRoute, points);

  while (improved) {
    improved = false;
    for (let i = 1; i < bestRoute.length - 1; i++) {
      for (let j = i + 1; j < bestRoute.length; j++) {
        const newRoute = twoOptSwap(bestRoute, i, j);
        const newDistance = calculateTotalDistance(newRoute, points);

        if (newDistance < bestDistance) {
          bestRoute = newRoute;
          bestDistance = newDistance;
          improved = true;
        }
      }
    }
  }

  return bestRoute;
}

function twoOptSwap(route, i, j) {
  const newRoute = route.slice(0, i);
  const reversed = route.slice(i, j + 1).reverse();
  return newRoute.concat(reversed, route.slice(j + 1));
}

function calculateTotalDistance(route, points) {
  let total = 0;
  for (let i = 0; i < route.length - 1; i++) {
    total += calculateDistance(points[route[i]], points[route[i + 1]]);
  }
  return total;
}

function optimizeRoute(points) {
  if (points.length === 0) return [];
  if (points.length === 1) return [0];

  let bestRoute = nearestNeighbor(0);
  bestRoute = twoOpt(bestRoute, points);

  const distances = [];
  for (let i = 0; i < points.length; i++) {
    const routeFromI = nearestNeighbor(i);
    const optimizedRoute = twoOpt(routeFromI, points);
    const dist = calculateTotalDistance(optimizedRoute, points);
    distances.push({ route: optimizedRoute, distance: dist });
  }

  distances.sort((a, b) => a.distance - b.distance);
  return distances[0].route;
}

module.exports = { optimizeRoute, calculateDistance, calculateTotalDistance };
