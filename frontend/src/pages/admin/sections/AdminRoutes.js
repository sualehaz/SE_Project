import React, { useState, useEffect } from 'react';
import { routesAPI, stopsAPI } from '../../../utils/api';
import '../AdminDashboard.css';
import './AdminOverview.css';

const COLORS = ['#CC0000','#FF3333','#0066CC','#00AA44','#FFAA00','#9900CC','#FF6600','#00AACC'];

const defaultForm = { name: '', description: '', color: '#CC0000', is_active: true, stops: [] };

const AdminRoutes = () => {
  const [routes, setRoutes] = useState([]);
  const [allStops, setAllStops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [routeStops, setRouteStops] = useState({});

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [routeRes, stopRes] = await Promise.all([routesAPI.getAll(), stopsAPI.getAll()]);
      setRoutes(routeRes.data.data || []);
      setAllStops(stopRes.data.data || []);
    } catch (err) {}
    setLoading(false);
  };

  const loadRouteStops = async (routeId) => {
    if (routeStops[routeId]) return;
    try {
      const res = await routesAPI.getStops(routeId);
      setRouteStops(prev => ({ ...prev, [routeId]: res.data.data || [] }));
    } catch (err) {}
  };

  const openAdd = () => {
    setEditing(null);
    setForm(defaultForm);
    setFormError('');
    setShowModal(true);
  };

  const openEdit = async (route) => {
    setEditing(route);
    const stops = await routesAPI.getStops(route.id).then(r => r.data.data || []).catch(() => []);
    setForm({
      name: route.name,
      description: route.description || '',
      color: route.color || '#CC0000',
      is_active: route.is_active !== false,
      stops: stops.map(s => ({ stop_id: s.id, estimated_minutes: s.estimated_minutes_from_start }))
    });
    setFormError('');
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this route? All associated data will be removed.')) return;
    try {
      await routesAPI.delete(id);
      setRoutes(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) { setFormError('Route name is required.'); return; }
    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await routesAPI.update(editing.id, form);
      } else {
        await routesAPI.create(form);
      }
      setShowModal(false);
      loadAll();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Save failed.');
    }
    setSaving(false);
  };

  const addStopToRoute = (stopId) => {
    if (!stopId) return;
    const id = parseInt(stopId);
    if (form.stops.find(s => s.stop_id === id)) return;
    setForm(prev => ({ ...prev, stops: [...prev.stops, { stop_id: id, estimated_minutes: prev.stops.length * 8 }] }));
  };

  const removeStopFromRoute = (idx) => {
    setForm(prev => ({ ...prev, stops: prev.stops.filter((_, i) => i !== idx) }));
  };

  const getStopName = (stopId) => allStops.find(s => s.id === stopId)?.name || `Stop #${stopId}`;

  return (
    <div>
      <div className="admin-section-header">
        <h1 className="admin-section-title">Manage <span>Routes</span></h1>
        <button className="admin-add-btn" onClick={openAdd}>+ Add Route</button>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 300, borderRadius: 14 }}></div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Route</th>
                <th>Description</th>
                <th>Color</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {routes.map(route => (
                <tr key={route.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 12, height: 12, borderRadius: '50%', background: route.color, flexShrink: 0 }}></div>
                      <span style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700 }}>{route.name}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-muted)', maxWidth: 220 }}>{route.description || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 20, height: 20, borderRadius: 4, background: route.color, border: '1px solid rgba(255,255,255,0.1)' }}></div>
                      <code style={{ fontSize: 11, color: 'var(--text-muted)' }}>{route.color}</code>
                    </div>
                  </td>
                  <td><span className={`status-badge status-${route.is_active ? 'active' : 'inactive'}`}>{route.is_active ? 'active' : 'inactive'}</span></td>
                  <td>
                    <div className="table-actions">
                      <button className="edit-btn" onClick={() => openEdit(route)}>Edit</button>
                      <button className="delete-btn" onClick={() => handleDelete(route.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Route' : 'Add Route'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <div className="form-group">
              <label className="form-label">Route Name *</label>
              <input className="form-input" value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} placeholder="e.g. Red Line - Main" />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description} onChange={e => setForm(p => ({...p, description: e.target.value}))} placeholder="Route description..." />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Color</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                  {COLORS.map(c => (
                    <div
                      key={c}
                      onClick={() => setForm(p => ({...p, color: c}))}
                      style={{
                        width: 28, height: 28, borderRadius: 6, background: c,
                        cursor: 'pointer', border: form.color === c ? '2px solid white' : '2px solid transparent',
                        boxShadow: form.color === c ? '0 0 8px ' + c : 'none'
                      }}
                    ></div>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.is_active ? 'true' : 'false'} onChange={e => setForm(p => ({...p, is_active: e.target.value === 'true'}))}>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Stops (in order)</label>
              <select className="form-select" onChange={e => { addStopToRoute(e.target.value); e.target.value = ''; }} defaultValue="">
                <option value="" disabled>+ Add a stop to this route</option>
                {allStops.map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.area})</option>
                ))}
              </select>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                {form.stops.map((s, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--dark3)', borderRadius: 8, padding: '6px 10px' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11, fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, width: 20 }}>#{i+1}</span>
                    <span style={{ flex: 1, fontSize: 13 }}>{getStopName(s.stop_id)}</span>
                    <input
                      type="number"
                      style={{ background: 'var(--dark)', border: '1px solid var(--border)', borderRadius: 6, padding: '3px 8px', color: 'var(--text)', width: 60, fontSize: 12 }}
                      value={s.estimated_minutes}
                      onChange={e => {
                        const val = parseInt(e.target.value) || 0;
                        setForm(prev => ({ ...prev, stops: prev.stops.map((st, idx) => idx === i ? {...st, estimated_minutes: val} : st) }));
                      }}
                      title="Est. minutes from start"
                    />
                    <span style={{ fontSize: 10, color: 'var(--text-dim)' }}>min</span>
                    <button onClick={() => removeStopFromRoute(i)} style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', fontSize: 16, padding: '0 4px' }}>×</button>
                  </div>
                ))}
                {form.stops.length === 0 && (
                  <p style={{ color: 'var(--text-dim)', fontSize: 12, padding: '8px 0' }}>No stops added yet</p>
                )}
              </div>
            </div>

            {formError && <div className="form-error">{formError}</div>}
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-save" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Route'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminRoutes;
