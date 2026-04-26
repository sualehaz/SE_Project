import React, { useState, useEffect } from 'react';
import { routesAPI } from '../utils/api';
import './RoutesPage.css';

const RoutesPage = () => {
  const [routes, setRoutes] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [routeStops, setRouteStops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stopsLoading, setStopsLoading] = useState(false);

  useEffect(() => {
    routesAPI.getAll().then(res => {
      setRoutes(res.data.data || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleSelectRoute = async (route) => {
    if (selectedRoute?.id === route.id) {
      setSelectedRoute(null);
      setRouteStops([]);
      return;
    }
    setSelectedRoute(route);
    setStopsLoading(true);
    try {
      const res = await routesAPI.getStops(route.id);
      setRouteStops(res.data.data || []);
    } catch (err) {}
    setStopsLoading(false);
  };

  return (
    <div className="routes-page">
      <div className="routes-header">
        <div className="routes-header-inner">
          <h1 className="routes-title">BRT <span>Routes</span></h1>
          <p className="routes-subtitle">Browse all active bus routes across Karachi's network</p>
        </div>
      </div>

      <div className="routes-content">
        <div className="routes-list-panel">
          {loading ? (
            Array(4).fill(0).map((_, i) => (
              <div key={i} className="skeleton" style={{height:80,borderRadius:12,marginBottom:10}}></div>
            ))
          ) : (
            routes.map(route => (
              <div
                key={route.id}
                className={`route-item ${selectedRoute?.id === route.id ? 'active' : ''}`}
                onClick={() => handleSelectRoute(route)}
                style={{ '--rc': route.color }}
              >
                <div className="route-item-color-bar" style={{ background: route.color }}></div>
                <div className="route-item-body">
                  <div className="route-item-name">{route.name}</div>
                  <div className="route-item-desc">{route.description}</div>
                </div>
                <div className="route-item-arrow">{selectedRoute?.id === route.id ? '▲' : '▼'}</div>
              </div>
            ))
          )}
        </div>

        <div className="route-detail-panel">
          {!selectedRoute && (
            <div className="select-prompt">
              <div className="select-prompt-icon">🗺️</div>
              <p>Select a route to view its stops</p>
            </div>
          )}

          {selectedRoute && (
            <div className="route-detail animate-fade-in">
              <div className="detail-header" style={{ borderColor: selectedRoute.color }}>
                <div className="detail-color-dot" style={{ background: selectedRoute.color }}></div>
                <div>
                  <h2 className="detail-name">{selectedRoute.name}</h2>
                  <p className="detail-desc">{selectedRoute.description}</p>
                </div>
              </div>

              {stopsLoading ? (
                <div className="stops-loading">
                  {Array(5).fill(0).map((_, i) => (
                    <div key={i} className="skeleton" style={{height:48,borderRadius:8,marginBottom:8}}></div>
                  ))}
                </div>
              ) : (
                <div className="stops-timeline">
                  <div className="stops-count">{routeStops.length} stops</div>
                  {routeStops.map((stop, idx) => (
                    <div key={stop.id} className="stop-timeline-item">
                      <div className="stop-timeline-left">
                        <div
                          className="stop-num"
                          style={{ background: idx === 0 || idx === routeStops.length - 1 ? selectedRoute.color : 'var(--dark3)' }}
                        >
                          {stop.stop_order}
                        </div>
                        {idx < routeStops.length - 1 && (
                          <div className="stop-connector" style={{ borderColor: selectedRoute.color }}></div>
                        )}
                      </div>
                      <div className="stop-timeline-body">
                        <div className="stop-tl-name">{stop.name}</div>
                        <div className="stop-tl-area">{stop.area}</div>
                        {stop.estimated_minutes_from_start > 0 && (
                          <div className="stop-tl-time">~{stop.estimated_minutes_from_start} min from start</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RoutesPage;
