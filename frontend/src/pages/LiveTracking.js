import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { busesAPI, routesAPI } from '../utils/api';
import { useSocket } from '../hooks/useSocket';
import './LiveTracking.css';

// Fix leaflet default icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const createBusIcon = (busNumber, color = '#CC0000') => L.divIcon({
  className: '',
  html: `
    <div style="
      background:${color};
      color:white;
      border:2px solid white;
      border-radius:8px;
      padding:3px 6px;
      font-size:10px;
      font-weight:700;
      font-family:Rajdhani,sans-serif;
      white-space:nowrap;
      box-shadow:0 2px 8px rgba(0,0,0,0.5);
      letter-spacing:0.5px;
    ">🚌 ${busNumber}</div>
  `,
  iconAnchor: [20, 12],
});

const createStopIcon = () => L.divIcon({
  className: '',
  html: `<div style="
    width:10px;height:10px;
    background:#fff;border:2px solid #CC0000;
    border-radius:50%;
    box-shadow:0 0 6px rgba(204,0,0,0.5);
  "></div>`,
  iconAnchor: [5, 5],
});

function MapController({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, 13);
  }, [center, map]);
  return null;
}

const LiveTracking = () => {
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [selectedBus, setSelectedBus] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [routeStops, setRouteStops] = useState([]);
  const [busPositions, setBusPositions] = useState({});
  const [loading, setLoading] = useState(true);
  const [mapCenter] = useState([24.8607, 67.0105]);
  const { trackBus, stopTracking, onBusLocation, onAllBusesUpdate } = useSocket();

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [busRes, routeRes] = await Promise.all([busesAPI.getAll(), routesAPI.getAll()]);
      setBuses(busRes.data.data || []);
      setRoutes(routeRes.data.data || []);
      const positions = {};
      (busRes.data.data || []).forEach(b => {
        positions[b.id] = { lat: parseFloat(b.current_latitude), lng: parseFloat(b.current_longitude) };
      });
      setBusPositions(positions);
      setLoading(false);
    } catch (err) {
      setLoading(false);
    }
  };

  useEffect(() => {
    const cleanup = onAllBusesUpdate(({ busId, latitude, longitude }) => {
      setBusPositions(prev => ({ ...prev, [busId]: { lat: latitude, lng: longitude } }));
    });
    return cleanup;
  }, [onAllBusesUpdate]);

  useEffect(() => {
    const cleanup = onBusLocation((data) => {
      setBusPositions(prev => ({ ...prev, [data.busId]: { lat: data.latitude, lng: data.longitude } }));
      if (selectedBus?.id === data.busId) {
        setSelectedBus(prev => prev ? { ...prev, eta_to_next_stop: data.etaMinutes } : prev);
      }
    });
    return cleanup;
  }, [onBusLocation, selectedBus]);

  const handleSelectBus = async (bus) => {
    if (selectedBus?.id === bus.id) {
      stopTracking(bus.id);
      setSelectedBus(null);
      return;
    }
    if (selectedBus) stopTracking(selectedBus.id);
    setSelectedBus(bus);
    trackBus(bus.id);

    try {
      const res = await busesAPI.getLive(bus.id);
      setSelectedBus(res.data.data);
    } catch (err) {}
  };

  const handleSelectRoute = async (route) => {
    if (selectedRoute?.id === route.id) {
      setSelectedRoute(null);
      setRouteStops([]);
      return;
    }
    setSelectedRoute(route);
    try {
      const res = await routesAPI.getStops(route.id);
      setRouteStops(res.data.data || []);
    } catch (err) {}
  };

  const filteredBuses = selectedRoute
    ? buses.filter(b => b.route_id === selectedRoute.id)
    : buses;

  return (
    <div className="tracking-page">
      <div className="tracking-sidebar">
        <div className="sidebar-header">
          <h2 className="sidebar-title">Live Tracking</h2>
          <div className={`live-badge`}>● LIVE</div>
        </div>

        <div className="sidebar-section">
          <div className="section-label">Filter by Route</div>
          <div className="route-filter-list">
            {routes.map(route => (
              <button
                key={route.id}
                className={`route-filter-btn ${selectedRoute?.id === route.id ? 'active' : ''}`}
                onClick={() => handleSelectRoute(route)}
                style={{ '--route-color': route.color }}
              >
                <span className="route-color-dot" style={{ background: route.color }}></span>
                {route.name}
              </button>
            ))}
            {selectedRoute && (
              <button className="clear-filter-btn" onClick={() => { setSelectedRoute(null); setRouteStops([]); }}>
                ✕ Clear filter
              </button>
            )}
          </div>
        </div>

        <div className="sidebar-section">
          <div className="section-label">
            Active Buses
            <span className="count-badge">{filteredBuses.filter(b => b.status === 'active').length}</span>
          </div>
          {loading ? (
            <div className="buses-loading">
              {[1,2,3].map(i => <div key={i} className="skeleton" style={{height:60,borderRadius:10,marginBottom:8}}></div>)}
            </div>
          ) : (
            <div className="bus-list">
              {filteredBuses.map(bus => (
                <div
                  key={bus.id}
                  className={`bus-list-item ${selectedBus?.id === bus.id ? 'selected' : ''} ${bus.status}`}
                  onClick={() => handleSelectBus(bus)}
                >
                  <div className="bus-list-header">
                    <div className="bus-number-badge" style={{ background: bus.route_color || '#CC0000' }}>
                      {bus.bus_number}
                    </div>
                    <span className={`bus-status-dot ${bus.status}`}></span>
                  </div>
                  <div className="bus-route-name">{bus.route_name || 'Unassigned'}</div>
                  <div className="bus-current-stop">
                    📍 {bus.current_stop_name || 'En route'}
                  </div>
                </div>
              ))}
              {filteredBuses.length === 0 && (
                <div className="no-buses">No buses on this route</div>
              )}
            </div>
          )}
        </div>

        {selectedBus && (
          <div className="selected-bus-panel">
            <div className="panel-title">Bus Details</div>
            <div className="panel-bus-num" style={{ color: selectedBus.route_color || '#CC0000' }}>
              {selectedBus.bus_number}
            </div>
            <div className="panel-route">{selectedBus.route_name}</div>
            <div className="panel-rows">
              <div className="panel-row">
                <span className="panel-key">Current Stop</span>
                <span className="panel-val">{selectedBus.current_stop_name || 'En route'}</span>
              </div>
              <div className="panel-row">
                <span className="panel-key">Next Stop</span>
                <span className="panel-val">{selectedBus.next_stop_name || '—'}</span>
              </div>
              <div className="panel-row">
                <span className="panel-key">ETA to Next</span>
                <span className="panel-val eta-val">
                  {selectedBus.eta_to_next_stop != null ? `~${selectedBus.eta_to_next_stop} min` : '< 1 min'}
                </span>
              </div>
              <div className="panel-row">
                <span className="panel-key">Direction</span>
                <span className="panel-val">{selectedBus.direction || 'forward'}</span>
              </div>
              <div className="panel-row">
                <span className="panel-key">Speed</span>
                <span className="panel-val">{selectedBus.speed_kmh || 30} km/h</span>
              </div>
              <div className="panel-row">
                <span className="panel-key">Status</span>
                <span className={`panel-val status-${selectedBus.status}`}>{selectedBus.status}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="tracking-map">
        <MapContainer
          center={mapCenter}
          zoom={12}
          style={{ width: '100%', height: '100%' }}
          zoomControl={true}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; OpenStreetMap contributors'
          />

          {selectedBus && busPositions[selectedBus.id] && (
            <MapController center={[busPositions[selectedBus.id].lat, busPositions[selectedBus.id].lng]} />
          )}

          {/* Route polyline */}
          {routeStops.length > 1 && (
            <Polyline
              positions={routeStops.map(s => [parseFloat(s.latitude), parseFloat(s.longitude)])}
              color={selectedRoute?.color || '#CC0000'}
              weight={3}
              opacity={0.7}
              dashArray="8,4"
            />
          )}

          {/* Stop markers */}
          {routeStops.map(stop => (
            <Marker
              key={stop.id}
              position={[parseFloat(stop.latitude), parseFloat(stop.longitude)]}
              icon={createStopIcon()}
            >
              <Popup>
                <div style={{ fontFamily: 'Rajdhani, sans-serif' }}>
                  <strong style={{ color: '#CC0000' }}>{stop.name}</strong>
                  <div style={{ color: '#888', fontSize: 12 }}>{stop.area}</div>
                  <div style={{ fontSize: 12, marginTop: 4 }}>Stop #{stop.stop_order}</div>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Bus markers */}
          {filteredBuses.map(bus => {
            const pos = busPositions[bus.id];
            if (!pos || !pos.lat || !pos.lng) return null;
            return (
              <Marker
                key={bus.id}
                position={[pos.lat, pos.lng]}
                icon={createBusIcon(bus.bus_number, bus.route_color || '#CC0000')}
              >
                <Popup>
                  <div style={{ fontFamily: 'Rajdhani, sans-serif', minWidth: 160 }}>
                    <strong style={{ color: bus.route_color || '#CC0000', fontSize: 16 }}>
                      {bus.bus_number}
                    </strong>
                    <div style={{ fontSize: 13, marginTop: 4 }}>{bus.route_name}</div>
                    <div style={{ color: '#888', fontSize: 12 }}>
                      At: {bus.current_stop_name || 'En route'}
                    </div>
                    <div style={{ color: '#888', fontSize: 12 }}>
                      Next: {bus.next_stop_name || '—'}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
};

export default LiveTracking;
