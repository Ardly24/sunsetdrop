
interface Coordinates {
  latitude: number;
  longitude: number;
}

export function getDistanceInKm(
  origin: Coordinates,
  destination: Coordinates
): number {
  const earthRadius = 6371;

  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

  const latitudeDifference = toRadians(
    destination.latitude - origin.latitude
  );

  const longitudeDifference = toRadians(
    destination.longitude - origin.longitude
  );

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(origin.latitude)) *
      Math.cos(toRadians(destination.latitude)) *
      Math.sin(longitudeDifference / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadius * c;
}
