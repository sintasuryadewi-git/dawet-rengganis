/**
 * Haversine formula — calculates the great-circle distance between two GPS coordinates.
 * Returns distance in kilometers.
 */
export function calculateDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightDistance = R * c;

  // Apply a standard city routing multiplier factor (1.3) to estimate actual driving/road distance
  return straightDistance * 1.3;
}

/**
 * Calculate delivery cost based on distance.
 * @param distanceKm - Distance in km
 * @param costPerKm - Cost per km in Rupiah
 * @param minCost - Minimum delivery cost in Rupiah
 * @returns Delivery cost in Rupiah (rounded up to nearest km)
 */
export function calculateDeliveryCost(
  distanceKm: number,
  costPerKm: number,
  minCost: number
): number {
  const cost = Math.ceil(distanceKm) * costPerKm;
  return Math.max(minCost, cost);
}
