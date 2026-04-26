const db = require('../config/db');

const getAllStops = async (req, res) => {
  try {
    const [stops] = await db.query('SELECT * FROM stops WHERE is_active = TRUE ORDER BY name');
    res.json({ success: true, data: stops });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getStopById = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM stops WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Stop not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createStop = async (req, res) => {
  try {
    const { name, area, latitude, longitude, address } = req.body;
    if (!name || !area || !latitude || !longitude) {
      return res.status(400).json({ success: false, message: 'Name, area, latitude, longitude are required' });
    }
    const [result] = await db.query(
      'INSERT INTO stops (name, area, latitude, longitude, address) VALUES (?, ?, ?, ?, ?)',
      [name, area, latitude, longitude, address || '']
    );
    const [newStop] = await db.query('SELECT * FROM stops WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: newStop[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateStop = async (req, res) => {
  try {
    const { name, area, latitude, longitude, address, is_active } = req.body;
    await db.query(
      'UPDATE stops SET name=?, area=?, latitude=?, longitude=?, address=?, is_active=? WHERE id=?',
      [name, area, latitude, longitude, address, is_active !== undefined ? is_active : true, req.params.id]
    );
    const [updated] = await db.query('SELECT * FROM stops WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteStop = async (req, res) => {
  try {
    await db.query('DELETE FROM stops WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Stop deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Find nearest stops to a given area/coordinates
const findNearestStop = async (req, res) => {
  try {
    const { area } = req.query;
    if (!area) return res.status(400).json({ success: false, message: 'Area query required' });

    // First try exact match on area name
    const [exactMatches] = await db.query(
      `SELECT * FROM stops WHERE is_active = TRUE AND (LOWER(area) LIKE ? OR LOWER(name) LIKE ?) LIMIT 5`,
      [`%${area.toLowerCase()}%`, `%${area.toLowerCase()}%`]
    );

    if (exactMatches.length > 0) {
      return res.json({ success: true, data: exactMatches, exact: true });
    }

    // Return all stops if no match (frontend will compute nearest by coordinates)
    const [allStops] = await db.query('SELECT * FROM stops WHERE is_active = TRUE');
    res.json({ success: true, data: allStops, exact: false });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get routes that serve a particular stop
const getStopRoutes = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.*, rs.stop_order, rs.estimated_minutes_from_start
       FROM routes r
       JOIN route_stops rs ON r.id = rs.route_id
       WHERE rs.stop_id = ? AND r.is_active = TRUE`,
      [req.params.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllStops, getStopById, createStop, updateStop, deleteStop, findNearestStop, getStopRoutes };
