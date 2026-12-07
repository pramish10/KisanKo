export const DEFAULT_STORE_LOCATION = {
    address: "Lazimpat Road, Kathmandu 44600",
    lat: 27.7215,
    lng: 85.3208,
};

export const DEFAULT_PARTNER_LOCATION = {
    address: "Kathmandu, Nepal",
    lat: 27.7172,
    lng: 85.324,
};

/**
 * Great-circle distance between two lat/lng coordinates in kilometers (Haversine formula).
 */
export const calculateDistanceKm = (
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
): number => {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371; // Earth radius in km
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
            Math.cos(toRad(lat2)) *
            Math.sin(dLng / 2) *
            Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Number((R * c).toFixed(2));
};

export const isValidCoord = (lat: unknown, lng: unknown): boolean => {
    const nLat = Number(lat);
    const nLng = Number(lng);
    return (
        Number.isFinite(nLat) &&
        Number.isFinite(nLng) &&
        nLat >= -90 &&
        nLat <= 90 &&
        nLng >= -180 &&
        nLng <= 180 &&
        !(nLat === 0 && nLng === 0)
    );
};
