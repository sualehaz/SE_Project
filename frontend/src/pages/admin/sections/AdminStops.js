import React, { useState, useEffect } from 'react';
import { stopsAPI } from '../../../utils/api';
import '../AdminDashboard.css';

const defaultForm = { name: '', area: '', latitude: '', longitude: '', address: '', is_active: true };

const AdminStops = () => {
  const [stops, setStops] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadStops(); }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(stops.filter(s => s.name.toLowerCase().includes(q) || s.area.toLowerCase().includes(q)));
  }, [search, stops]);

  const loadStops = async () => {
    setLoading(true);
    try {
      const res = await stopsAPI.getAll();
      setStops(res.data.data || []);
    } catch (err) {}
    setLoading(false);
  };

  const openAdd = () => {
    setEditing(null);
    setForm(defaultForm);
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (stop) => {
    setEditing(stop);
    setForm({
      name: stop.name,
      area: stop.area,
      latitude: stop.latitude,
      longitude: stop.longitude,
      address: stop.address || '',
      is_active: stop.is_active !== false
    });
    setFormError('');
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this stop? It will be removed from all routes.')) return;
    try {
      await stopsAPI.delete(id);
      setStops(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleSave = async () => {
    if (!form.name || !form.area || !form.latitude || !form.longitude) {
      setFormError('Name, area, latitude, and longitude are required.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await stopsAPI.update(editing.id, form);
      } else {
        await stopsAPI.create(form);
      }
      setShowModal(false);
      loadStops();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Save failed.');
    }
    setSaving(false);
  };

  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  return (
    <div>
      <div className="admin-section-header">
        <h1 className="admin-section-title">Manage <span>Stops</span></h1>
        <button className="admin-add-btn" onClick={openAdd}>+ Add Stop</button>
      </div>

      <div style={{ marginBottom: 16 }}>
        <input
          type="text"
          className="form-input"
          style={{ maxWidth: 360 }}
          placeholder="Search stops..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 300, borderRadius: 14 }}></div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Stop Name</th>
                <th>Area</th>
                <th>Coordinates</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(stop => (
                <tr key={stop.id}>
                  <td style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700 }}>{stop.name}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{stop.area}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-muted)' }}>
                    {parseFloat(stop.latitude).toFixed(4)}, {parseFloat(stop.longitude).toFixed(4)}
                  </td>
                  <td><span className={`status-badge status-${stop.is_active ? 'active' : 'inactive'}`}>{stop.is_active ? 'active' : 'inactive'}</span></td>
                  <td>
                    <div className="table-actions">
                      <button className="edit-btn" onClick={() => openEdit(stop)}>Edit</button>
                      <button className="delete-btn" onClick={() => handleDelete(stop.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 32 }}>No stops found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Stop' : 'Add Stop'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Stop Name *</label>
                <input className="form-input" value={form.name} onChange={f('name')} placeholder="e.g. Numaish Chowrangi" />
              </div>
              <div className="form-group">
                <label className="form-label">Area *</label>
                <input className="form-input" value={form.area} onChange={f('area')} placeholder="e.g. Saddar" />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Latitude *</label>
                <input className="form-input" type="number" step="0.0001" value={form.latitude} onChange={f('latitude')} placeholder="24.8607" />
              </div>
              <div className="form-group">
                <label className="form-label">Longitude *</label>
                <input className="form-input" type="number" step="0.0001" value={form.longitude} onChange={f('longitude')} placeholder="67.0105" />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" value={form.address} onChange={f('address')} placeholder="Full address (optional)" />
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.is_active ? 'true' : 'false'} onChange={e => setForm(p => ({...p, is_active: e.target.value === 'true'}))}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>

            {formError && <div className="form-error">{formError}</div>}
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-save" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Stop'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminStops;
