const db = require('../config/db');

function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

// Simulate bus movement along its route
async function simulateBusMovement(io) {
  try {
    const [buses] = await db.query(`
      SELECT b.*, r.id as route_id_val,
             cs.latitude as cur_lat, cs.longitude as cur_lng,
             ns.latitude as next_lat, ns.longitude as next_lng,
             ns.id as next_stop_id_val
      FROM buses b
      LEFT JOIN routes r ON b.route_id = r.id
      LEFT JOIN stops cs ON b.current_stop_id = cs.id
      LEFT JOIN stops ns ON b.next_stop_id = ns.id
      WHERE b.status = 'active' AND b.route_id IS NOT NULL
    `);

    for (const bus of buses) {
      if (!bus.cur_lat || !bus.next_lat) continue;

      const speed = parseFloat(bus.speed_kmh) || 30;
      // Move bus 1/60th of a minute * speed km
      const moveKm = speed / 3600; // distance per second
      const totalDist = haversineDistance(bus.cur_lat, bus.cur_lng, bus.next_lat, bus.next_lng);

      if (totalDist < 0.05) {
        // Bus arrived at next stop - advance to next stop in route
        await advanceBusToNextStop(bus);
      } else {
        // Interpolate position
        const fraction = moveKm / totalDist;
        const newLat = parseFloat(bus.current_latitude) + (bus.next_lat - bus.cur_lat) * fraction;
        const newLng = parseFloat(bus.current_longitude) + (bus.next_lng - bus.cur_lng) * fraction;

        // Add slight random wobble for realism
        const wobble = 0.0001;
        const wobbleLat = newLat + (Math.random() - 0.5) * wobble;
        const wobbleLng = newLng + (Math.random() - 0.5) * wobble;

        await db.query(
          'UPDATE buses SET current_latitude=?, current_longitude=?, last_updated=NOW() WHERE id=?',
          [wobbleLat, wobbleLng, bus.id]
        );

        // Emit live location via socket
        if (io) {
          const distToNext = haversineDistance(wobbleLat, wobbleLng, bus.next_lat, bus.next_lng);
          const etaMinutes = Math.round((distToNext / speed) * 60);
          io.to(`bus-${bus.id}`).emit('busLocation', {
            busId: bus.id,
            busNumber: bus.bus_number,
            latitude: wobbleLat,
            longitude: wobbleLng,
            nextStopId: bus.next_stop_id,
            etaMinutes
          });
          io.emit('allBusesUpdate', {
            busId: bus.id,
            latitude: wobbleLat,
            longitude: wobbleLng
          });
        }
      }
    }
  } catch (err) {
    console.error('Simulation error:', err.message);
  }
}

async function advanceBusToNextStop(bus) {
  try {
    // Get all stops on this route ordered by direction
    const [stops] = await db.query(
      `SELECT rs.stop_id, rs.stop_order, s.latitude, s.longitude
       FROM route_stops rs
       JOIN stops s ON rs.stop_id = s.id
       WHERE rs.route_id = ?
       ORDER BY rs.stop_order`,
      [bus.route_id]
    );

    if (stops.length < 2) return;

    const currentIdx = stops.findIndex(s => s.stop_id === bus.next_stop_id);
    if (currentIdx === -1) return;

    let direction = bus.direction;
    let nextIdx;

    if (direction === 'forward') {
      nextIdx = currentIdx + 1;
      if (nextIdx >= stops.length) {
        direction = 'backward';
        nextIdx = currentIdx - 1;
      }
    } else {
      nextIdx = currentIdx - 1;
      if (nextIdx < 0) {
        direction = 'forward';
        nextIdx = currentIdx + 1;
      }
    }

    if (nextIdx < 0 || nextIdx >= stops.length) return;

    const newCurrentStop = stops[currentIdx];
    const newNextStop = stops[nextIdx];

    await db.query(
      `UPDATE buses SET
        current_stop_id=?, next_stop_id=?,
        current_latitude=?, current_longitude=?,
        direction=?, last_updated=NOW()
       WHERE id=?`,
      [
        newCurrentStop.stop_id, newNextStop.stop_id,
        newCurrentStop.latitude, newCurrentStop.longitude,
        direction, bus.id
      ]
    );
  } catch (err) {
    console.error('Advance bus error:', err);
  }
}

let simulationInterval = null;

function startSimulation(io) {
  if (simulationInterval) clearInterval(simulationInterval);
  simulationInterval = setInterval(() => simulateBusMovement(io), 2000); // every 2 seconds
  console.log('🚌 Bus GPS simulation started');
}

function stopSimulation() {
  if (simulationInterval) {
    clearInterval(simulationInterval);
    simulationInterval = null;
  }
}

module.exports = { startSimulation, stopSimulation };
