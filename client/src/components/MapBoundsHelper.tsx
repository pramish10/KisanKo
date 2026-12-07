import { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";

interface MapBoundsHelperProps {
    points: [number, number][];
    maxZoom?: number;
}

export default function MapBoundsHelper({ points, maxZoom = 15 }: MapBoundsHelperProps) {
    const map = useMap();

    const pointsKey = points.map((p) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`).join("|");

    useEffect(() => {
        const timer = window.setTimeout(() => {
            map.invalidateSize();
            if (points.length === 1) {
                map.setView(points[0], Math.min(maxZoom, 14));
            } else if (points.length > 1) {
                const bounds = L.latLngBounds(points);
                if (bounds.isValid()) {
                    map.fitBounds(bounds, { padding: [44, 44], maxZoom });
                }
            }
        }, 120);

        return () => window.clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, pointsKey, maxZoom]);

    return null;
}
