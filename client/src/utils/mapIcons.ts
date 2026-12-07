import L from "leaflet";

const createPinHtml = (bg: string, ring: string, svgPath: string, label?: string) => `
  <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);pointer-events:auto;">
    ${
        label
            ? `<div style="background:#ffffff;color:#18181b;font-size:10px;font-weight:700;padding:2px 6px;border-radius:6px;box-shadow:0 2px 6px rgba(0,0,0,0.18);border:1px solid ${ring};margin-bottom:3px;white-space:nowrap;">${label}</div>`
            : ""
    }
    <div style="width:34px;height:34px;border-radius:9999px;background:${bg};border:2.5px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.28),0 0 0 3px ${ring};display:flex;align-items:center;justify-content:center;">
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${svgPath}</svg>
    </div>
    <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${bg};margin-top:-2px;"></div>
  </div>
`;

const STORE_SVG = `<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/>`;
const CUSTOMER_SVG = `<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>`;
const RIDER_SVG = `<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>`;

export const sellerMapIcon = (label = "Seller") =>
    L.divIcon({
        className: "kisanko-custom-marker",
        html: createPinHtml("#166534", "rgba(22,101,52,0.28)", STORE_SVG, label),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        popupAnchor: [0, -44],
    });

export const customerMapIcon = (label = "Customer") =>
    L.divIcon({
        className: "kisanko-custom-marker",
        html: createPinHtml("#ea580c", "rgba(234,88,12,0.28)", CUSTOMER_SVG, label),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        popupAnchor: [0, -44],
    });

export const riderMapIcon = (label?: string, selected = false) =>
    L.divIcon({
        className: "kisanko-custom-marker",
        html: createPinHtml(
            selected ? "#0f766e" : "#2563eb",
            selected ? "rgba(15,118,110,0.45)" : "rgba(37,99,235,0.28)",
            RIDER_SVG,
            label
        ),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        popupAnchor: [0, -44],
    });

export const calculateDistanceKm = (
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
): number => {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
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
