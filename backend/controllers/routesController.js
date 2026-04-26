const db = require('../config/db');

const getAllRoutes = async (req, res) => {
  try {
    const [routes] = await db.query('SELECT * FROM routes WHERE is_active = TRUE ORDER BY name');
    res.json({ success: true, data: routes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getRouteById = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM routes WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Route not found' });

    const [stops] = await db.query(
      `SELECT s.*, rs.stop_order, rs.estimated_minutes_from_start
       FROM stops s
       JOIN route_stops rs ON s.id = rs.stop_id
       WHERE rs.route_id = ?
       ORDER BY rs.stop_order`,
      [req.params.id]
    );

    res.json({ success: true, data: { ...rows[0], stops } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createRoute = async (req, res) => {
  try {
    const { name, description, color, stops } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Route name required' });

    const [result] = await db.query(
      'INSERT INTO routes (name, description, color) VALUES (?, ?, ?)',
      [name, description || '', color || '#CC0000']
    );
    const routeId = result.insertId;

    if (stops && stops.length > 0) {
      for (let i = 0; i < stops.length; i++) {
        await db.query(
          'INSERT INTO route_stops (route_id, stop_id, stop_order, estimated_minutes_from_start) VALUES (?, ?, ?, ?)',
          [routeId, stops[i].stop_id, i + 1, stops[i].estimated_minutes || i * 8]
        );
      }
    }

    const [newRoute] = await db.query('SELECT * FROM routes WHERE id = ?', [routeId]);
    res.status(201).json({ success: true, data: newRoute[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateRoute = async (req, res) => {
  try {
    const { name, description, color, is_active, stops } = req.body;
    await db.query(
      'UPDATE routes SET name=?, description=?, color=?, is_active=? WHERE id=?',
      [name, description, color, is_active !== undefined ? is_active : true, req.params.id]
    );

    if (stops) {
      await db.query('DELETE FROM route_stops WHERE route_id = ?', [req.params.id]);
      for (let i = 0; i < stops.length; i++) {
        await db.query(
          'INSERT INTO route_stops (route_id, stop_id, stop_order, estimated_minutes_from_start) VALUES (?, ?, ?, ?)',
          [req.params.id, stops[i].stop_id, i + 1, stops[i].estimated_minutes || i * 8]
        );
      }
    }

    const [updated] = await db.query('SELECT * FROM routes WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteRoute = async (req, res) => {
  try {
    await db.query('DELETE FROM routes WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Route deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getRouteStops = async (req, res) => {
  try {
    const [stops] = await db.query(
      `SELECT s.*, rs.stop_order, rs.estimated_minutes_from_start
       FROM stops s
       JOIN route_stops rs ON s.id = rs.stop_id
       WHERE rs.route_id = ?
       ORDER BY rs.stop_order`,
      [req.params.id]
    );
    res.json({ success: true, data: stops });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllRoutes, getRouteById, createRoute, updateRoute, deleteRoute, getRouteStops };
