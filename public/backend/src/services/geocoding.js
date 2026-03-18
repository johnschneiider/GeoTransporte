const axios = require('axios');

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const NOMINATIM_AJAX = 'https://nominatim.openstreetmap.org/search';

async function geocode(address) {
  try {
    const response = await axios.get(NOMINATIM_URL, {
      params: {
        q: address,
        format: 'json',
        limit: 1
      },
      headers: {
        'User-Agent': 'RouteOptimizer/1.0'
      }
    });

    if (response.data.length === 0) {
      throw new Error(`Dirección no encontrada: ${address}`);
    }

    const result = response.data[0];
    return {
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      displayName: result.display_name
    };
  } catch (error) {
    throw new Error(`Error geocodificando "${address}": ${error.message}`);
  }
}

async function searchSuggestions(query) {
  if (!query || query.length < 3) {
    return [];
  }

  try {
    const response = await axios.get(NOMINATIM_AJAX, {
      params: {
        q: query,
        format: 'json',
        limit: 5,
        addressdetails: 1
      },
      headers: {
        'User-Agent': 'RouteOptimizer/1.0'
      },
      timeout: 5000
    });

    return response.data.map(result => ({
      address: result.display_name.split(',').slice(0, 4).join(', '),
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon)
    }));
  } catch (error) {
    console.log('Search suggestions error:', error.message);
    return [];
  }
}

async function geocodeAddresses(addresses) {
  const results = [];
  
  for (const addr of addresses) {
    try {
      const coords = await geocode(addr);
      results.push({ ...coords, address: addr });
    } catch (error) {
      console.log(`Error geocodificando "${addr}":`, error.message);
    }
  }
  
  return results;
}

module.exports = { geocode, geocodeAddresses, searchSuggestions };
