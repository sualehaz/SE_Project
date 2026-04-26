import React, { useState, useEffect } from 'react';
import { busesAPI, routesAPI } from '../../../utils/api';
import '../AdminDashboard.css';

const defaultForm = { bus_number: '', route_id: '', capacity: 50, status: 'active', direction: 'forward' };

const AdminBuses = () => {
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [busRes, routeRes] = await Promise.all([busesAPI.getAll(), routesAPI.getAll()]);
      setBuses(busRes.data.data || []);
      setRoutes(routeRes.data.data || []);
    } catch (err) {}
    setLoading(false);
  };

  const openAdd = () => {
    setEditing(null);
    setForm(defaultForm);
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (bus) => {
    setEditing(bus);
    setForm({
      bus_number: bus.bus_number,
      route_id: bus.route_id || '',
      capacity: bus.capacity || 50,
      status: bus.status || 'active',
      direction: bus.direction || 'forward'
    });
    setFormError('');
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this bus?')) return;
    try {
      await busesAPI.delete(id);
      setBuses(prev => prev.filter(b => b.id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleSave = async () => {
    if (!form.bus_number.trim()) { setFormError('Bus number is required.'); return; }
    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await busesAPI.update(editing.id, form);
      } else {
        await busesAPI.create(form);
      }
      setShowModal(false);
      loadAll();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Save failed.');
    }
    setSaving(false);
  };

  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const filteredBuses = filterStatus === 'all' ? buses : buses.filter(b => b.status === filterStatus);

  return (
    <div>
      <div className="admin-section-header">
        <h1 className="admin-section-title">Manage <span>Buses</span></h1>
        <button className="admin-add-btn" onClick={openAdd}>+ Add Bus</button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {['all', 'active', 'inactive', 'maintenance'].map(s => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            style={{
              padding: '6px 14px',
              borderRadius: 8,
              border: '1px solid',
              borderColor: filterStatus === s ? 'var(--red)' : 'var(--border)',
              background: filterStatus === s ? 'rgba(204,0,0,0.1)' : 'var(--dark3)',
              color: filterStatus === s ? 'var(--red)' : 'var(--text-muted)',
              fontFamily: 'Rajdhani, sans-serif',
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
              textTransform: 'capitalize'
            }}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 300, borderRadius: 14 }}></div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Bus Number</th>
                <th>Route</th>
                <th>Current Stop</th>
                <th>Capacity</th>
                <th>Direction</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBuses.map(bus => (
                <tr key={bus.id}>
                  <td>
                    <span style={{
                      background: bus.route_color || '#CC0000',
                      color: 'white',
                      padding: '3px 10px',
                      borderRadius: 6,
                      fontFamily: 'Rajdhani, sans-serif',
                      fontWeight: 700,
                      fontSize: 13
                    }}>
                      {bus.bus_number}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{bus.route_name || '—'}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{bus.current_stop_name || 'En route'}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{bus.capacity}</td>
                  <td style={{ textTransform: 'capitalize', color: 'var(--text-muted)' }}>{bus.direction || 'forward'}</td>
                  <td><span className={`status-badge status-${bus.status}`}>{bus.status}</span></td>
                  <td>
                    <div className="table-actions">
                      <button className="edit-btn" onClick={() => openEdit(bus)}>Edit</button>
                      <button className="delete-btn" onClick={() => handleDelete(bus.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredBuses.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 32 }}>No buses found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Bus' : 'Add Bus'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Bus Number *</label>
                <input className="form-input" value={form.bus_number} onChange={f('bus_number')} placeholder="e.g. KR-001" />
              </div>
              <div className="form-group">
                <label className="form-label">Capacity</label>
                <input className="form-input" type="number" value={form.capacity} onChange={f('capacity')} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Route</label>
              <select className="form-select" value={form.route_id} onChange={f('route_id')}>
                <option value="">No route assigned</option>
                {routes.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={f('status')}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Direction</label>
                <select className="form-select" value={form.direction} onChange={f('direction')}>
                  <option value="forward">Forward</option>
                  <option value="backward">Backward</option>
                </select>
              </div>
            </div>

            {formError && <div className="form-error">{formError}</div>}
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn-save" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Bus'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBuses;
