import React, { useState, useEffect } from 'react';
import { busesAPI, routesAPI, stopsAPI } from '../../../utils/api';
import './AdminOverview.css';

const AdminOverview = () => {
  const [stats, setStats] = useState({ buses: 0, routes: 0, stops: 0, activeBuses: 0 });
  const [recentBuses, setRecentBuses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [busRes, routeRes, stopRes] = await Promise.all([
          busesAPI.getAll(), routesAPI.getAll(), stopsAPI.getAll()
        ]);
        const buses = busRes.data.data || [];
        setStats({
          buses: buses.length,
          routes: (routeRes.data.data || []).length,
          stops: (stopRes.data.data || []).length,
          activeBuses: buses.filter(b => b.status === 'active').length
        });
        setRecentBuses(buses.slice(0, 6));
      } catch (err) {}
      setLoading(false);
    };
    load();
  }, []);

  const statCards = [
    { label: 'Total Buses', value: stats.buses, icon: '🚌', color: '#CC0000' },
    { label: 'Active Buses', value: stats.activeBuses, icon: '✅', color: '#00CC66' },
    { label: 'Routes', value: stats.routes, icon: '🗺️', color: '#0088FF' },
    { label: 'Stops', value: stats.stops, icon: '🚏', color: '#FFAA00' },
  ];

  return (
    <div className="overview-page">
      <div className="admin-section-header">
        <h1 className="admin-section-title">Overview <span>Dashboard</span></h1>
      </div>

      <div className="stat-cards">
        {statCards.map((card, i) => (
          <div key={i} className="stat-card" style={{ '--sc': card.color }}>
            <div className="stat-card-icon">{card.icon}</div>
            <div className="stat-card-body">
              <div className="stat-value">
                {loading ? <div className="skeleton" style={{ width: 40, height: 32 }}></div> : card.value}
              </div>
              <div className="stat-label">{card.label}</div>
            </div>
            <div className="stat-card-bar" style={{ background: card.color }}></div>
          </div>
        ))}
      </div>

      <div className="overview-section">
        <h2 className="overview-sub-title">Recent Buses</h2>
        {loading ? (
          <div className="skeleton" style={{ height: 200, borderRadius: 12 }}></div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Bus Number</th>
                  <th>Route</th>
                  <th>Current Stop</th>
                  <th>Direction</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentBuses.map(bus => (
                  <tr key={bus.id}>
                    <td>
                      <span className="bus-num-cell" style={{ background: bus.route_color || '#CC0000' }}>
                        {bus.bus_number}
                      </span>
                    </td>
                    <td>{bus.route_name || '—'}</td>
                    <td>{bus.current_stop_name || 'En route'}</td>
                    <td style={{ textTransform: 'capitalize' }}>{bus.direction || 'forward'}</td>
                    <td>
                      <span className={`status-badge status-${bus.status}`}>{bus.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminOverview;
