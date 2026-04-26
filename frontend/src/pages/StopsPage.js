import React, { useState, useEffect } from 'react';
import { stopsAPI } from '../utils/api';
import './StopsPage.css';

const StopsPage = () => {
  const [stops, setStops] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedStop, setSelectedStop] = useState(null);
  const [stopRoutes, setStopRoutes] = useState([]);

  useEffect(() => {
    stopsAPI.getAll().then(res => {
      setStops(res.data.data || []);
      setFiltered(res.data.data || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(stops.filter(s =>
      s.name.toLowerCase().includes(q) ||
      s.area.toLowerCase().includes(q)
    ));
  }, [search, stops]);

  const handleSelectStop = async (stop) => {
    if (selectedStop?.id === stop.id) { setSelectedStop(null); setStopRoutes([]); return; }
    setSelectedStop(stop);
    try {
      const res = await stopsAPI.getRoutes(stop.id);
      setStopRoutes(res.data.data || []);
    } catch (err) {}
  };

  const areas = [...new Set(stops.map(s => s.area))].sort();

  return (
    <div className="stops-page">
      <div className="stops-header">
        <div className="stops-header-inner">
          <h1 className="stops-title">Bus <span>Stops</span></h1>
          <p className="stops-subtitle">{stops.length} stops across the Karachi BRT network</p>
          <div className="stops-search-bar">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="stops-search-input"
              placeholder="Search stops by name or area..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button className="clear-search" onClick={() => setSearch('')}>✕</button>
            )}
          </div>
        </div>
      </div>

      <div className="stops-content">
        {loading ? (
          <div className="stops-grid">
            {Array(12).fill(0).map((_, i) => (
              <div key={i} className="skeleton" style={{height:80,borderRadius:12}}></div>
            ))}
          </div>
        ) : (
          <>
            {filtered.length === 0 ? (
              <div className="no-stops">
                <div>🚏</div>
                <p>No stops found for "{search}"</p>
              </div>
            ) : (
              <div className="stops-grid">
                {filtered.map(stop => (
                  <div
                    key={stop.id}
                    className={`stop-card ${selectedStop?.id === stop.id ? 'active' : ''}`}
                    onClick={() => handleSelectStop(stop)}
                  >
                    <div className="stop-card-icon">🚏</div>
                    <div className="stop-card-body">
                      <div className="stop-card-name">{stop.name}</div>
                      <div className="stop-card-area">{stop.area}</div>
                    </div>
                    {selectedStop?.id === stop.id && (
                      <div className="stop-routes-inline animate-fade-in">
                        <div className="stop-routes-label">Served by:</div>
                        {stopRoutes.length === 0 ? (
                          <div className="no-route-text">No active routes</div>
                        ) : (
                          stopRoutes.map(route => (
                            <div key={route.id} className="stop-route-chip" style={{ borderColor: route.color }}>
                              <span className="stop-route-dot" style={{ background: route.color }}></span>
                              {route.name}
                            </div>
                          ))
                        )}
                        <div className="stop-coords">
                          📍 {parseFloat(stop.latitude).toFixed(4)}, {parseFloat(stop.longitude).toFixed(4)}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default StopsPage;
