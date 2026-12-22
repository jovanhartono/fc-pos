const EARTH_RADIUS_KM = 6371;

export interface Coordinates {
  latitude: number;
  longitude: number;
}

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

// Straight line, the same sum the POS clock-in check uses. The Directions
// button gives the real route.
export const distanceKm = (from: Coordinates, to: Coordinates) => {
  const deltaLat = toRadians(to.latitude - from.latitude);
  const deltaLon = toRadians(to.longitude - from.longitude);
  const chord =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(deltaLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(chord)));
};

export const formatDistance = (km: number) => {
  if (km < 1) {
    return "under 1 km";
  }
  return `${km < 9.95 ? km.toFixed(1) : Math.round(km)} km`;
};
