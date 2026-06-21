'use client';

import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet icons issues in Next.js
const createHtmlIcon = (htmlStr: string) => {
  if (typeof window === 'undefined') return null;
  return L.divIcon({
    html: htmlStr,
    className: 'custom-leaflet-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
};

interface DeliveryMapProps {
  storeLat: number;
  storeLng: number;
  customerLat: number | null;
  customerLng: number | null;
  onChange: (lat: number, lng: number) => void;
  height?: string;
  readOnly?: boolean;
  cityName?: string;
  districtName?: string;
  villageName?: string;
  defaultSearchQuery?: string;
}

// Inner helper to update map center and handle map clicks
function MapHandler({ 
  center, 
  onMapClick, 
  readOnly 
}: { 
  center: [number, number]; 
  onMapClick: (lat: number, lng: number) => void;
  readOnly?: boolean;
}) {
  const map = useMap();
  
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);

  useMapEvents({
    click(e) {
      if (!readOnly) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    }
  });

  return null;
}

export default function DeliveryMap({
  storeLat,
  storeLng,
  customerLat,
  customerLng,
  onChange,
  height = '350px',
  readOnly = false,
  cityName,
  districtName,
  villageName,
  defaultSearchQuery
}: DeliveryMapProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [mapCenter, setMapCenter] = useState<[number, number]>([storeLat, storeLng]);
  const markerRef = useRef<L.Marker | null>(null);

  // Sync searchQuery with defaultSearchQuery when it changes
  useEffect(() => {
    if (defaultSearchQuery) {
      setSearchQuery(defaultSearchQuery);
      setHasSearched(false);
    }
  }, [defaultSearchQuery]);

  // Set map center to customer position if exists, otherwise store position
  useEffect(() => {
    if (customerLat !== null && customerLng !== null) {
      setMapCenter([customerLat, customerLng]);
    } else {
      setMapCenter([storeLat, storeLng]);
    }
  }, [customerLat, customerLng, storeLat, storeLng]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setHasSearched(false);
    try {
      // 1. Try highly specific search (with village, district, city)
      let bias = '';
      if (villageName) bias += `, ${villageName}`;
      if (districtName) bias += `, ${districtName}`;
      if (cityName) {
        bias += `, ${cityName}`;
      } else {
        bias += `, Surabaya`;
      }
      bias += `, Jawa Timur, Indonesia`;

      let url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        searchQuery + bias
      )}&limit=5`;
      
      let res = await fetch(url, {
        headers: {
          'User-Agent': 'DawetRengganisApp/1.0'
        }
      });
      let data = await res.json();

      // 2. If no results, try broader search (district & city only)
      if ((!data || data.length === 0) && districtName) {
        const broadBias = `, ${districtName}, ${cityName || 'Surabaya'}, Jawa Timur, Indonesia`;
        url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery + broadBias
        )}&limit=5`;
        res = await fetch(url, { headers: { 'User-Agent': 'DawetRengganisApp/1.0' } });
        data = await res.json();
      }

      // 3. If still no results, try city only
      if (!data || data.length === 0) {
        const cityBias = `, ${cityName || 'Surabaya'}, Jawa Timur, Indonesia`;
        url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery + cityBias
        )}&limit=5`;
        res = await fetch(url, { headers: { 'User-Agent': 'DawetRengganisApp/1.0' } });
        data = await res.json();
      }

      // 4. If still no results, try general search inside East Java
      if (!data || data.length === 0) {
        url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery + ', Jawa Timur, Indonesia'
        )}&limit=5`;
        res = await fetch(url, { headers: { 'User-Agent': 'DawetRengganisApp/1.0' } });
        data = await res.json();
      }

      setSearchResults(data);
      setHasSearched(true);
    } catch (err) {
      console.error('Error geocoding:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const selectSearchResult = (item: any) => {
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);
    setMapCenter([lat, lng]);
    onChange(lat, lng);
    setSearchResults([]);
    setHasSearched(false);
    setSearchQuery(item.display_name);
  };

  const handleMapClick = (lat: number, lng: number) => {
    onChange(lat, lng);
  };

  // Event handler for dragging customer pin
  const eventHandlers = {
    dragend() {
      const marker = markerRef.current;
      if (marker != null) {
        const latLng = marker.getLatLng();
        onChange(latLng.lat, latLng.lng);
      }
    },
  };

  // SVG Icons HTML
  const storeIconHtml = `
    <div class="relative flex items-center justify-center" style="width: 40px; height: 40px;">
      <div class="absolute w-8 h-8 rounded-full bg-[#04342C]/20 animate-ping" style="animation-duration: 2s;"></div>
      <div class="relative w-10 h-10 flex items-center justify-center rounded-full bg-[#04342C] border-2 border-[#D4AF37] shadow-lg">
        <span style="font-size: 18px; line-height: 1;">🏡</span>
      </div>
    </div>
  `;

  const userIconHtml = `
    <div class="relative flex items-center justify-center" style="width: 40px; height: 40px;">
      <div class="relative w-10 h-10 flex items-center justify-center rounded-full bg-[#D4AF37] border-2 border-[#04342C] shadow-lg animate-bounce">
        <span style="font-size: 18px; line-height: 1;">📍</span>
      </div>
    </div>
  `;

  const storeIcon = createHtmlIcon(storeIconHtml);
  const userIcon = createHtmlIcon(userIconHtml);

  const customerPosition: [number, number] | null = 
    customerLat !== null && customerLng !== null ? [customerLat, customerLng] : null;

  return (
    <div className="w-full rounded-2xl overflow-hidden border border-gray-200 bg-gray-50 flex flex-col relative shadow-inner">
      {/* Geocoding Search Box (Only if editable) */}
      {!readOnly && (
        <div className="absolute top-3 left-3 right-3 z-[1000] bg-white rounded-xl shadow-md border border-gray-100 p-1.5 flex flex-col">
          <form onSubmit={handleSearch} className="flex gap-1.5">
            <input
              type="text"
              placeholder="🔍 Cari lokasi Anda di sini..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setHasSearched(false);
              }}
              className="flex-1 px-3 py-2 text-xs rounded-lg border-0 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#04342C]/10 text-gray-800"
            />
            <button
              type="submit"
              disabled={isSearching}
              className="bg-[#04342C] hover:bg-[#064e42] disabled:bg-gray-300 text-white text-xs font-bold px-4 py-2 rounded-lg transition-all"
            >
              {isSearching ? 'Mencari...' : 'Cari'}
            </button>
          </form>

          {/* Search Dropdown Results */}
          {searchResults.length > 0 ? (
            <div className="mt-1 bg-white border-t border-gray-100 rounded-lg max-h-48 overflow-y-auto divide-y divide-gray-50 shadow-lg">
              {searchResults.map((item) => (
                <button
                  key={item.place_id}
                  type="button"
                  onClick={() => selectSearchResult(item)}
                  className="w-full text-left px-3 py-2.5 text-xs text-gray-700 hover:bg-gray-50 transition-colors line-clamp-2 block"
                >
                  📍 {item.display_name}
                </button>
              ))}
            </div>
          ) : (
            hasSearched && (
              <div className="mt-1.5 bg-amber-50 border border-amber-200/50 rounded-lg p-2.5 text-[10px] text-amber-850 font-medium flex items-start gap-1.5 shadow-sm animate-in fade-in duration-200 leading-normal">
                <span>⚠️</span>
                <span>
                  Lokasi tidak ditemukan. Karena data perumahan baru/kecil mungkin belum tercatat di peta, silakan cari nama Kelurahan Anda (misal: <strong>"{villageName || 'Laban'}"</strong>) atau jalan utama terdekat, lalu geser pin merah 📍 ke arah rumah Anda.
                </span>
              </div>
            )
          )}
        </div>
      )}

      {/* Map Container */}
      <div style={{ height }} className="w-full z-[1]">
        <MapContainer 
          center={mapCenter} 
          zoom={14} 
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {/* Store Location Pin */}
          {storeIcon && (
            <Marker position={[storeLat, storeLng]} icon={storeIcon}>
              {/* No popup to keep it neat */}
            </Marker>
          )}

          {/* Customer Location Pin */}
          {customerPosition && userIcon && (
            <Marker 
              position={customerPosition} 
              icon={userIcon}
              draggable={!readOnly}
              eventHandlers={eventHandlers}
              ref={markerRef}
            >
              {/* Draggable pin for customer */}
            </Marker>
          )}

          {/* Connect Store and Customer with Polyline */}
          {customerPosition && (
            <Polyline 
              positions={[[storeLat, storeLng], customerPosition]} 
              color="#D4AF37" 
              weight={3} 
              dashArray="6, 6" 
            />
          )}

          {/* Map Click & Center View Update Handler */}
          <MapHandler 
            center={mapCenter} 
            onMapClick={handleMapClick} 
            readOnly={readOnly} 
          />
        </MapContainer>
      </div>

      {/* Instruction Helper Text */}
      {!readOnly && (
        <div className="bg-[#04342C]/5 border-t border-gray-150 px-4 py-2 text-[10px] text-[#04342C] font-semibold text-center select-none">
          💡 Klik di peta atau geser/drag ikon pin 📍 untuk menetapkan koordinat pengiriman Anda secara pas.
        </div>
      )}
    </div>
  );
}
