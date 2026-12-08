export interface NominatimAddress {
    house_number?: string;
    road?: string;
    pedestrian?: string;
    footway?: string;
    path?: string;
    amenity?: string;
    shop?: string;
    building?: string;
    leisure?: string;
    tourism?: string;
    neighbourhood?: string;
    suburb?: string;
    quarter?: string;
    residential?: string;
    hamlet?: string;
    village?: string;
    city_district?: string;
    city?: string;
    town?: string;
    municipality?: string;
    county?: string;
    state_district?: string;
    state?: string;
    province?: string;
    region?: string;
    postcode?: string;
}

export interface NominatimReverseResponse {
    name?: string;
    display_name?: string;
    address?: NominatimAddress;
    error?: string;
}

export interface ReverseGeocodeResult {
    address: string;
    city: string;
    state: string;
    zip: string;
    /** Specific single-line area/address name for seller pickup and delivery location inputs */
    formattedAddress: string;
}

export function parseReverseGeocode(data: NominatimReverseResponse): ReverseGeocodeResult {
    const addr = data.address ?? {};

    const city =
        addr.city ||
        addr.town ||
        addr.municipality ||
        addr.village ||
        addr.county ||
        addr.state_district ||
        "";

    const state = addr.state || addr.province || addr.region || "";
    const zip = addr.postcode || "";

    const roadPart = [
        addr.house_number,
        addr.road || addr.pedestrian || addr.footway || addr.path,
    ]
        .filter(Boolean)
        .join(" ")
        .trim();

    const areaPart =
        addr.neighbourhood ||
        addr.suburb ||
        addr.quarter ||
        addr.residential ||
        addr.hamlet ||
        addr.city_district ||
        "";

    const landmarkPart = (
        data.name ||
        addr.amenity ||
        addr.shop ||
        addr.building ||
        addr.leisure ||
        addr.tourism ||
        ""
    ).trim();

    const streetParts: string[] = [];
    const pushUniqueStreet = (val?: string) => {
        const trimmed = val?.trim();
        if (!trimmed) return;
        const lower = trimmed.toLowerCase();
        if (lower === city.toLowerCase() || lower === state.toLowerCase()) return;
        if (streetParts.some((p) => p.toLowerCase() === lower)) return;
        streetParts.push(trimmed);
    };

    if (data.name && !roadPart) {
        pushUniqueStreet(data.name);
    }
    pushUniqueStreet(roadPart);
    pushUniqueStreet(areaPart);

    let street = streetParts.join(", ");
    if (!street && data.display_name) {
        street = data.display_name
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean)
            .slice(0, 2)
            .join(", ");
    }

    const labelParts: string[] = [];
    const pushUniqueLabel = (val?: string) => {
        const trimmed = val?.trim();
        if (!trimmed) return;
        const lower = trimmed.toLowerCase();
        if (labelParts.some((p) => p.toLowerCase() === lower)) return;
        labelParts.push(trimmed);
    };

    if (landmarkPart && (!roadPart || !roadPart.toLowerCase().includes(landmarkPart.toLowerCase()))) {
        pushUniqueLabel(landmarkPart);
    }
    pushUniqueLabel(roadPart);
    pushUniqueLabel(areaPart);
    pushUniqueLabel(city);

    if (labelParts.length === 0) {
        pushUniqueLabel(state);
    } else if (labelParts.length === 1 && state) {
        pushUniqueLabel(state);
    }

    let formattedAddress = labelParts.join(", ");
    if (!formattedAddress && data.display_name) {
        formattedAddress = data.display_name
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean)
            .slice(0, 3)
            .join(", ");
    }

    return {
        address: street,
        city,
        state,
        zip,
        formattedAddress,
    };
}

export async function reverseGeocode(
    lat: number,
    lng: number,
    signal?: AbortSignal
): Promise<ReverseGeocodeResult> {
    const roundedLat = Number(lat.toFixed(5));
    const roundedLng = Number(lng.toFixed(5));

    const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${roundedLat}&lon=${roundedLng}&addressdetails=1`,
        {
            headers: {
                Accept: "application/json",
                "Accept-Language": "en",
            },
            signal,
        }
    );

    if (!response.ok) {
        throw new Error(`Reverse geocoding failed with status ${response.status}`);
    }

    const data: NominatimReverseResponse = await response.json();
    if (data.error) {
        throw new Error(data.error);
    }

    return parseReverseGeocode(data);
}
