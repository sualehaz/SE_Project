const db = require('../config/db');

const getAllBuses = async (req, res) => {
  try {
    const [buses] = await db.query(`
      SELECT b.*, r.name as route_name, r.color as route_color,
             cs.name as current_stop_name, ns.name as next_stop_name
      FROM buses b
      LEFT JOIN routes r ON b.route_id = r.id
      LEFT JOIN stops cs ON b.current_stop_id = cs.id
      LEFT JOIN stops ns ON b.next_stop_id = ns.id
      ORDER BY b.bus_number
    `);
    res.json({ success: true, data: buses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getBusById = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT b.*, r.name as route_name, r.color as route_color,
             cs.name as current_stop_name, ns.name as next_stop_name,
             cs.latitude as cur_lat, cs.longitude as cur_lng,
             ns.latitude as next_lat, ns.longitude as next_lng
      FROM buses b
      LEFT JOIN routes r ON b.route_id = r.id
      LEFT JOIN stops cs ON b.current_stop_id = cs.id
      LEFT JOIN stops ns ON b.next_stop_id = ns.id
      WHERE b.id = ?
    `, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Bus not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createBus = async (req, res) => {
  try {
    const { bus_number, route_id, capacity, status } = req.body;
    if (!bus_number) return res.status(400).json({ success: false, message: 'Bus number required' });

    const [result] = await db.query(
      'INSERT INTO buses (bus_number, route_id, capacity, status) VALUES (?, ?, ?, ?)',
      [bus_number, route_id || null, capacity || 50, status || 'active']
    );

    // If route is assigned, set starting stop
    if (route_id) {
      const [firstStop] = await db.query(
        'SELECT stop_id FROM route_stops WHERE route_id = ? ORDER BY stop_order LIMIT 1',
        [route_id]
      );
      if (firstStop.length > 0) {
        const [secondStop] = await db.query(
          'SELECT stop_id FROM route_stops WHERE route_id = ? ORDER BY stop_order LIMIT 1 OFFSET 1',
          [route_id]
        );
        const [stopCoords] = await db.query('SELECT * FROM stops WHERE id = ?', [firstStop[0].stop_id]);
        await db.query(
          'UPDATE buses SET current_stop_id=?, next_stop_id=?, current_latitude=?, current_longitude=? WHERE id=?',
          [
            firstStop[0].stop_id,
            secondStop.length > 0 ? secondStop[0].stop_id : firstStop[0].stop_id,
            stopCoords[0].latitude,
            stopCoords[0].longitude,
            result.insertId
          ]
        );
      }
    }

    const [newBus] = await db.query('SELECT * FROM buses WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: newBus[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateBus = async (req, res) => {
  try {
    const { bus_number, route_id, capacity, status, direction } = req.body;
    await db.query(
      'UPDATE buses SET bus_number=?, route_id=?, capacity=?, status=?, direction=? WHERE id=?',
      [bus_number, route_id, capacity, status, direction || 'forward', req.params.id]
    );
    const [updated] = await db.query('SELECT * FROM buses WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteBus = async (req, res) => {
  try {
    await db.query('DELETE FROM buses WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Bus deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getBusLiveLocation = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT b.id, b.bus_number, b.current_latitude, b.current_longitude,
             b.direction, b.status, b.speed_kmh, b.last_updated,
             r.name as route_name, r.color as route_color,
             cs.name as current_stop_name, cs.latitude as cur_stop_lat, cs.longitude as cur_stop_lng,
             ns.name as next_stop_name, ns.latitude as next_stop_lat, ns.longitude as next_stop_lng
      FROM buses b
      LEFT JOIN routes r ON b.route_id = r.id
      LEFT JOIN stops cs ON b.current_stop_id = cs.id
      LEFT JOIN stops ns ON b.next_stop_id = ns.id
      WHERE b.id = ?
    `, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Bus not found' });

    const bus = rows[0];
    // Calculate simulated ETA to next stop
    const etaMinutes = bus.next_stop_lat ? simulateETA(
      bus.current_latitude, bus.current_longitude,
      bus.next_stop_lat, bus.next_stop_lng,
      bus.speed_kmh
    ) : null;

    res.json({ success: true, data: { ...bus, eta_to_next_stop: etaMinutes } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

function simulateETA(lat1, lng1, lat2, lng2, speedKmh) {
  if (!lat1 || !lat2) return null;
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  const distKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return Math.round((distKm / speedKmh) * 60);
}

module.exports = { getAllBuses, getBusById, createBus, updateBus, deleteBus, getBusLiveLocation };
