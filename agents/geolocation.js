/**
 * AGENTE DE GEOLOCALIZACIÓN
 * Encargado de obtener, verificar y mantener la ubicación real del usuario
 */

const axios = require('axios');

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'RouteOptimizer/2.0';

class GeolocationAgent {
  constructor() {
    this.location = null;
    this.verified = false;
    this.accuracy = null;
    this.lastUpdate = null;
    this.watchId = null;
  }

  async reverseGeocode(lat, lng) {
    try {
      const response = await axios.get(`${NOMINATIM_URL}/reverse`, {
        params: { lat, lon: lng, format: 'json', addressdetails: 1 },
        headers: { 'User-Agent': USER_AGENT },
        timeout: 5000
      });
      return response.data;
    } catch (error) {
      return null;
    }
  }

  async verifyLocation(lat, lng) {
    const geoData = await this.reverseGeocode(lat, lng);
    return {
      lat,
      lng,
      address: geoData?.display_name || `${lat}, ${lng}`,
      city: geoData?.address?.city || geoData?.address?.town || geoData?.address?.municipality || 'Desconocido',
      accuracy: this.accuracy,
      verified: true,
      timestamp: Date.now()
    };
  }

  setLocation(pos) {
    this.location = {
      lat: pos.latitude || pos.lat,
      lng: pos.longitude || pos.lng,
      accuracy: pos.accuracy || null,
      timestamp: Date.now()
    };
    this.accuracy = this.location.accuracy;
    return this.location;
  }

  getLocation() {
    return this.location;
  }

  isVerified() {
    return this.verified;
  }

  async geocodeAddress(address) {
    try {
      const response = await axios.get(`${NOMINATIM_URL}/search`, {
        params: { q: address, format: 'json', limit: 1, addressdetails: 1 },
        headers: { 'User-Agent': USER_AGENT },
        timeout: 5000
      });

      if (response.data && response.data.length > 0) {
        const r = response.data[0];
        return {
          success: true,
          lat: parseFloat(r.lat),
          lng: parseFloat(r.lon),
          address: r.display_name,
          city: r.address?.city || r.address?.town || 'Desconocido'
        };
      }
      return { success: false, address };
    } catch (error) {
      return { success: false, address, error: error.message };
    }
  }

  calculateDistance(p1, p2) {
    const R = 6371;
    const dLat = (p2.lat - p1.lat) * Math.PI / 180;
    const dLng = (p2.lng - p1.lng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(p1.lat * Math.PI / 180) * Math.cos(p2.lat * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  getDistanceToAddress(addressLat, addressLng) {
    if (!this.location) return null;
    return this.calculateDistance(this.location, { lat: addressLat, lng: addressLng });
  }

  startWatching(callback) {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      this.watchId = navigator.geolocation.watchPosition(
        (pos) => {
          this.setLocation({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy
          });
          if (callback) callback(this.location);
        },
        (error) => console.log('Watch error:', error.message),
        { enableHighAccuracy: true, maximumAge: 10000 }
      );
    }
  }

  stopWatching() {
    if (this.watchId !== null && typeof navigator !== 'undefined') {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }
}

module.exports = { GeolocationAgent };
