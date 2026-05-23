const axios = require('axios');

// Usar OpenRouteService (API gratuita) ou Google Maps Directions
const ORS_API_KEY = process.env.ORS_API_KEY || '';
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || '';

async function calcularDistancia(origem, destino) {
  try {
    // Tentar OpenRouteService primeiro (gratuito)
    const response = await axios.post(
      'https://api.openrouteservice.org/v2/directions/driving-car',
      {
        coordinates: [
          [origem.lng, origem.lat],
          [destino.lng, destino.lat]
        ]
      },
      {
        headers: {
          'Authorization': ORS_API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );

    const distanciaMetros = response.data.routes[0].summary.distance;
    return parseFloat((distanciaMetros / 1000).toFixed(2));
  } catch (err) {
    console.log('ORS falhou, tentando fallback...');

    // Fallback: cálculo aproximado pela fórmula de Haversine
    const R = 6371; // Raio da Terra em km
    const dLat = (destino.lat - origem.lat) * Math.PI / 180;
    const dLon = (destino.lng - origem.lng) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(origem.lat * Math.PI / 180) * Math.cos(destino.lat * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return parseFloat((R * c).toFixed(2));
  }
}

async function geocodificarEndereco(endereco) {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(endereco)}`;
    const response = await axios.get(url, { headers: { 'User-Agent': 'SistemaOS/1.0' } });

    if (response.data && response.data.length > 0) {
      return {
        lat: parseFloat(response.data[0].lat),
        lng: parseFloat(response.data[0].lon)
      };
    }
    return null;
  } catch (err) {
    console.error('Erro na geocodificação:', err.message);
    return null;
  }
}

module.exports = { calcularDistancia, geocodificarEndereco };
