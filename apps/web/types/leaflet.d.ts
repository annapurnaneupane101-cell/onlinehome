declare module "leaflet" {
  export interface LatLng {
    lat: number;
    lng: number;
  }

  export interface LatLngBounds {
    isValid(): boolean;
  }

  export interface LeafletMouseEvent {
    latlng: LatLng;
  }

  export interface LayerGroup {
    addTo(map: Map): LayerGroup;
    clearLayers(): LayerGroup;
  }

  export interface Marker {
    addTo(target: Map | LayerGroup): Marker;
    setLatLng(latlng: [number, number]): Marker;
    getLatLng(): LatLng;
    on(event: string, handler: () => void): Marker;
    bindPopup(content: string): Marker;
  }

  export interface Polyline {
    addTo(target: Map | LayerGroup): Polyline;
  }

  export interface Map {
    remove(): void;
    on(event: string, handler: (e: LeafletMouseEvent) => void): Map;
    setView(center: [number, number], zoom: number, options?: { animate?: boolean }): Map;
    fitBounds(bounds: LatLngBounds, options?: { padding?: [number, number]; maxZoom?: number }): Map;
    getZoom(): number;
  }

  export interface TileLayer {
    addTo(map: Map): TileLayer;
  }

  const L: {
    map(container: HTMLElement, options?: Record<string, unknown>): Map;
    tileLayer(urlTemplate: string, options?: Record<string, unknown>): TileLayer;
    layerGroup(): LayerGroup;
    marker(latlng: [number, number], options?: Record<string, unknown>): Marker;
    polyline(latlngs: Array<[number, number]>, options?: Record<string, unknown>): Polyline;
    latLngBounds(latlngs: Array<[number, number]>): LatLngBounds;
    divIcon(options: Record<string, unknown>): unknown;
  };

  export default L;
}
