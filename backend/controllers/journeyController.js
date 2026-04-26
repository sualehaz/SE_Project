const db = require('../config/db');

function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function simulateETA(distKm, speedKmh = 30) {
  return Math.round((distKm / speedKmh) * 60);
}

// Find the nearest stop to a given area name or coordinates
async function findNearestStops(areaQuery) {
  // Try fuzzy match on area/name
  const [matches] = await db.query(
    `SELECT * FROM stops WHERE is_active = TRUE AND (LOWER(area) LIKE ? OR LOWER(name) LIKE ?) ORDER BY name LIMIT 5`,
    [`%${areaQuery.toLowerCase()}%`, `%${areaQuery.toLowerCase()}%`]
  );
  return matches;
}

// Get all stops on a route ordered
async function getRouteStopsOrdered(routeId) {
  const [stops] = await db.query(
    `SELECT s.*, rs.stop_order, rs.estimated_minutes_from_start
     FROM stops s
     JOIN route_stops rs ON s.id = rs.stop_id
     WHERE rs.route_id = ? AND s.is_active = TRUE
     ORDER BY rs.stop_order`,
    [routeId]
  );
  return stops;
}

// Find direct routes connecting fromStopId to toStopId
async function findDirectRoutes(fromStopId, toStopId) {
  const [routes] = await db.query(
    `SELECT r.id, r.name, r.color,
            rs1.stop_order as from_order, rs1.estimated_minutes_from_start as from_minutes,
            rs2.stop_order as to_order, rs2.estimated_minutes_from_start as to_minutes
     FROM routes r
     JOIN route_stops rs1 ON r.id = rs1.route_id AND rs1.stop_id = ?
     JOIN route_stops rs2 ON r.id = rs2.route_id AND rs2.stop_id = ?
     WHERE r.is_active = TRUE`,
    [fromStopId, toStopId]
  );

  // Filter so direction is valid (from_order < to_order = forward, or vice versa for reverse)
  return routes.filter(r => r.from_order !== r.to_order);
}

// Find transfer routes: routes through a common stop
async function findTransferRoutes(fromStopId, toStopId) {
  // Get all routes from fromStop
  const [fromRoutes] = await db.query(
    `SELECT DISTINCT rs.route_id FROM route_stops rs WHERE rs.stop_id = ?`,
    [fromStopId]
  );

  // Get all routes to toStop
  const [toRoutes] = await db.query(
    `SELECT DISTINCT rs.route_id FROM route_stops rs WHERE rs.stop_id = ?`,
    [toStopId]
  );

  const fromRouteIds = fromRoutes.map(r => r.route_id);
  const toRouteIds = toRoutes.map(r => r.route_id);

  if (fromRouteIds.length === 0 || toRouteIds.length === 0) return [];

  // Find common stops between fromRoutes and toRoutes (transfer stops)
  const [transfers] = await db.query(
    `SELECT rs1.stop_id as transfer_stop_id, rs1.route_id as route1_id, rs2.route_id as route2_id,
            s.name as transfer_stop_name, s.area as transfer_stop_area
     FROM route_stops rs1
     JOIN route_stops rs2 ON rs1.stop_id = rs2.stop_id AND rs1.route_id != rs2.route_id
     JOIN stops s ON rs1.stop_id = s.id
     WHERE rs1.route_id IN (${fromRouteIds.join(',')})
       AND rs2.route_id IN (${toRouteIds.join(',')})
     LIMIT 10`
  );

  const results = [];
  for (const transfer of transfers) {
    // Validate: fromStop -> transferStop on route1, transferStop -> toStop on route2
    const [seg1] = await db.query(
      `SELECT rs1.stop_order as from_order, rs2.stop_order as transfer_order,
              r.name as route_name, r.color as route_color, r.id as route_id,
              rs1.estimated_minutes_from_start as from_min, rs2.estimated_minutes_from_start as transfer_min
       FROM route_stops rs1
       JOIN route_stops rs2 ON rs1.route_id = rs2.route_id
       JOIN routes r ON r.id = rs1.route_id
       WHERE rs1.stop_id = ? AND rs2.stop_id = ? AND rs1.route_id = ?`,
      [fromStopId, transfer.transfer_stop_id, transfer.route1_id]
    );

    const [seg2] = await db.query(
      `SELECT rs1.stop_order as transfer_order, rs2.stop_order as to_order,
              r.name as route_name, r.color as route_color, r.id as route_id,
              rs1.estimated_minutes_from_start as transfer_min, rs2.estimated_minutes_from_start as to_min
       FROM route_stops rs1
       JOIN route_stops rs2 ON rs1.route_id = rs2.route_id
       JOIN routes r ON r.id = rs1.route_id
       WHERE rs1.stop_id = ? AND rs2.stop_id = ? AND rs1.route_id = ?`,
      [transfer.transfer_stop_id, toStopId, transfer.route2_id]
    );

    if (seg1.length > 0 && seg2.length > 0) {
      const s1 = seg1[0];
      const s2 = seg2[0];
      if (
        ((s1.from_order < s1.transfer_order) || (s1.from_order > s1.transfer_order)) &&
        ((s2.transfer_order < s2.to_order) || (s2.transfer_order > s2.to_order))
      ) {
        results.push({
          type: 'transfer',
          transfer_stop_name: transfer.transfer_stop_name,
          transfer_stop_area: transfer.transfer_stop_area,
          segment1: {
            route_id: s1.route_id,
            route_name: s1.route_name,
            route_color: s1.route_color,
            direction: s1.from_order < s1.transfer_order ? 'forward' : 'backward',
            duration_minutes: Math.abs(s1.transfer_min - s1.from_min)
          },
          segment2: {
            route_id: s2.route_id,
            route_name: s2.route_name,
            route_color: s2.route_color,
            direction: s2.transfer_order < s2.to_order ? 'forward' : 'backward',
            duration_minutes: Math.abs(s2.to_min - s2.transfer_min)
          },
          total_minutes: Math.abs(s1.transfer_min - s1.from_min) + Math.abs(s2.to_min - s2.transfer_min) + 5
        });
      }
    }
  }
  return results;
}

// Get active buses on a route near a stop
async function getBusesForStop(stopId, routeId) {
  const [buses] = await db.query(
    `SELECT b.id, b.bus_number, b.current_latitude, b.current_longitude,
            b.direction, b.speed_kmh, b.current_stop_id,
            cs.name as current_stop_name,
            cs.latitude as cur_lat, cs.longitude as cur_lng
     FROM buses b
     LEFT JOIN stops cs ON b.current_stop_id = cs.id
     WHERE b.route_id = ? AND b.status = 'active'
     LIMIT 3`,
    [routeId]
  );

  const [targetStop] = await db.query('SELECT * FROM stops WHERE id = ?', [stopId]);
  if (!targetStop[0]) return buses;

  return buses.map(bus => {
    const dist = haversineDistance(
      bus.cur_lat || bus.current_latitude,
      bus.cur_lng || bus.current_longitude,
      targetStop[0].latitude,
      targetStop[0].longitude
    );
    const eta = simulateETA(dist, bus.speed_kmh || 30);
    return { ...bus, eta_minutes: eta, distance_km: Math.round(dist * 100) / 100 };
  }).sort((a, b) => a.eta_minutes - b.eta_minutes);
}

const planJourney = async (req, res) => {
  try {
    const { from, to } = req.query;
    if (!from || !to) return res.status(400).json({ success: false, message: 'from and to areas required' });

    // Find matching stops for from area
    let fromStops = await findNearestStops(from);
    let toStops = await findNearestStops(to);

    const fromExact = fromStops.length > 0;
    const toExact = toStops.length > 0;

    // If no exact match, get all stops for distance-based fallback
    if (!fromExact || !toExact) {
      const [allStops] = await db.query('SELECT * FROM stops WHERE is_active = TRUE');
      if (!fromExact) fromStops = allStops;
      if (!toExact) toStops = allStops;
    }

    const results = [];

    // Try all from-stop / to-stop combinations for direct and transfer routes
    const fromStopsSample = fromStops.slice(0, 3);
    const toStopsSample = toStops.slice(0, 3);

    for (const fromStop of fromStopsSample) {
      for (const toStop of toStopsSample) {
        if (fromStop.id === toStop.id) continue;

        // Direct routes
        const directRoutes = await findDirectRoutes(fromStop.id, toStop.id);
        for (const route of directRoutes) {
          const duration = Math.abs(route.to_minutes - route.from_minutes);
          const buses = await getBusesForStop(fromStop.id, route.id);
          results.push({
            type: 'direct',
            from_stop: fromStop,
            to_stop: toStop,
            route: { id: route.id, name: route.name, color: route.color },
            direction: route.from_order < route.to_order ? 'forward' : 'backward',
            duration_minutes: duration,
            buses: buses.slice(0, 2)
          });
        }

        // Transfer routes
        if (directRoutes.length === 0) {
          const transferRoutes = await findTransferRoutes(fromStop.id, toStop.id);
          for (const transfer of transferRoutes) {
            const buses1 = await getBusesForStop(fromStop.id, transfer.segment1.route_id);
            results.push({
              type: 'transfer',
              from_stop: fromStop,
              to_stop: toStop,
              transfer_stop_name: transfer.transfer_stop_name,
              transfer_stop_area: transfer.transfer_stop_area,
              segment1: transfer.segment1,
              segment2: transfer.segment2,
              total_minutes: transfer.total_minutes,
              buses: buses1.slice(0, 2)
            });
          }
        }
      }
    }

    // Deduplicate by route combo
    const seen = new Set();
    const unique = results.filter(r => {
      const key = r.type === 'direct'
        ? `direct-${r.route.id}-${r.from_stop.id}-${r.to_stop.id}`
        : `transfer-${r.segment1.route_id}-${r.segment2.route_id}-${r.from_stop.id}-${r.to_stop.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    res.json({
      success: true,
      data: unique.slice(0, 5),
      from_exact: fromExact,
      to_exact: toExact,
      nearest_from: fromExact ? null : fromStops.slice(0, 3),
      nearest_to: toExact ? null : toStops.slice(0, 3)
    });

  } catch (err) {
    console.error('Journey planner error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { planJourney };
