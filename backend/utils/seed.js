require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function seed() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  try {
    console.log('Creating database and tables...');

    await connection.query(`CREATE DATABASE IF NOT EXISTS karachi_bus_tracker`);
    await connection.query(`USE karachi_bus_tracker`);

    // Create tables
    await connection.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS routes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        color VARCHAR(20) DEFAULT '#CC0000',
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS stops (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        area VARCHAR(100) NOT NULL,
        latitude DECIMAL(10, 8) NOT NULL,
        longitude DECIMAL(11, 8) NOT NULL,
        address TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS route_stops (
        id INT AUTO_INCREMENT PRIMARY KEY,
        route_id INT NOT NULL,
        stop_id INT NOT NULL,
        stop_order INT NOT NULL,
        estimated_minutes_from_start INT DEFAULT 0,
        FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE CASCADE,
        FOREIGN KEY (stop_id) REFERENCES stops(id) ON DELETE CASCADE,
        UNIQUE KEY unique_route_stop (route_id, stop_id),
        UNIQUE KEY unique_route_order (route_id, stop_order)
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS buses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        bus_number VARCHAR(20) UNIQUE NOT NULL,
        route_id INT,
        capacity INT DEFAULT 50,
        current_latitude DECIMAL(10, 8),
        current_longitude DECIMAL(11, 8),
        current_stop_id INT,
        next_stop_id INT,
        status ENUM('active', 'inactive', 'maintenance') DEFAULT 'active',
        direction ENUM('forward', 'backward') DEFAULT 'forward',
        speed_kmh DECIMAL(5,2) DEFAULT 30.00,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE SET NULL,
        FOREIGN KEY (current_stop_id) REFERENCES stops(id) ON DELETE SET NULL,
        FOREIGN KEY (next_stop_id) REFERENCES stops(id) ON DELETE SET NULL
      )
    `);

    // Clear existing data
    await connection.query(`SET FOREIGN_KEY_CHECKS = 0`);
    await connection.query(`TRUNCATE TABLE buses`);
    await connection.query(`TRUNCATE TABLE route_stops`);
    await connection.query(`TRUNCATE TABLE stops`);
    await connection.query(`TRUNCATE TABLE routes`);
    await connection.query(`TRUNCATE TABLE admins`);
    await connection.query(`SET FOREIGN_KEY_CHECKS = 1`);

    // Seed admin
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await connection.query(`INSERT INTO admins (username, password) VALUES (?, ?)`, ['admin', hashedPassword]);
    console.log('Admin seeded');

    // Seed Routes (Karachi BRT Red Line inspired)
    const routes = [
      { name: 'Red Line - Main', description: 'Numaish to Surjani Town via M.A. Jinnah Road', color: '#CC0000' },
      { name: 'Red Line - Express', description: 'Karachi City Station to Airport Express', color: '#FF3333' },
      { name: 'Blue Line - North', description: 'Saddar to North Nazimabad', color: '#0066CC' },
      { name: 'Green Line', description: 'Kemari to Korangi Industrial Area', color: '#00AA44' },
      { name: 'Yellow Line', description: 'Clifton to Gulistan-e-Johar', color: '#FFAA00' },
    ];

    for (const route of routes) {
      await connection.query(
        `INSERT INTO routes (name, description, color) VALUES (?, ?, ?)`,
        [route.name, route.description, route.color]
      );
    }
    console.log('Routes seeded');

    // Seed Stops (Real Karachi areas with approximate coordinates)
    const stops = [
      // Red Line Main stops
      { name: 'Numaish Chowrangi', area: 'Numaish', lat: 24.8607, lng: 67.0105, address: 'Numaish Chowrangi, M.A. Jinnah Rd' },
      { name: 'Empress Market', area: 'Saddar', lat: 24.8607, lng: 67.0200, address: 'Empress Market, Saddar' },
      { name: 'City Court', area: 'Saddar', lat: 24.8585, lng: 67.0250, address: 'City Court, Saddar' },
      { name: 'Tibet Centre', area: 'Saddar', lat: 24.8562, lng: 67.0280, address: 'Tibet Centre, Saddar' },
      { name: 'Cantt Station', area: 'Karachi Cantt', lat: 24.8540, lng: 67.0350, address: 'Karachi Cantt Railway Station' },
      { name: 'Liaquatabad', area: 'Liaquatabad', lat: 24.8950, lng: 67.0580, address: 'Liaquatabad No.10' },
      { name: 'Paposh Nagar', area: 'Paposh Nagar', lat: 24.9050, lng: 67.0620, address: 'Paposh Nagar Chowk' },
      { name: 'Nazimabad', area: 'Nazimabad', lat: 24.9150, lng: 67.0590, address: 'Nazimabad No.3' },
      { name: 'North Nazimabad', area: 'North Nazimabad', lat: 24.9350, lng: 67.0580, address: 'North Nazimabad Block A' },
      { name: 'Buffer Zone', area: 'Buffer Zone', lat: 24.9550, lng: 67.0620, address: 'Buffer Zone, North Karachi' },
      { name: 'Surjani Town', area: 'Surjani Town', lat: 24.9850, lng: 67.0700, address: 'Surjani Town Chowk' },
      // Red Line Express / additional
      { name: 'Karachi City Station', area: 'City Station', lat: 24.8731, lng: 67.0095, address: 'Karachi City Railway Station' },
      { name: 'Merewether Tower', area: 'Downtown', lat: 24.8665, lng: 67.0187, address: 'Merewether Tower, I.I. Chundrigar Rd' },
      { name: 'Urdu Bazaar', area: 'Urdu Bazaar', lat: 24.8622, lng: 67.0210, address: 'Urdu Bazaar Road' },
      { name: 'Old Haji Camp', area: 'Old Haji Camp', lat: 24.8900, lng: 67.0460, address: 'Old Haji Camp Road' },
      { name: 'Airport', area: 'Airport', lat: 24.9008, lng: 67.1608, address: 'Jinnah International Airport' },
      // Blue Line stops
      { name: 'Saddar Bazar', area: 'Saddar', lat: 24.8615, lng: 67.0205, address: 'Saddar Bazar Main Entrance' },
      { name: 'Guru Mandir', area: 'Guru Mandir', lat: 24.8680, lng: 67.0310, address: 'Guru Mandir Chowk' },
      { name: 'Rizvia Society', area: 'Rizvia', lat: 24.8850, lng: 67.0420, address: 'Rizvia Society' },
      { name: 'Ancholi', area: 'Ancholi', lat: 24.9100, lng: 67.0500, address: 'Ancholi Society' },
      { name: 'Golimar', area: 'Golimar', lat: 24.8990, lng: 67.0550, address: 'Golimar Chowk' },
      // Green Line stops
      { name: 'Kemari', area: 'Kemari', lat: 24.8204, lng: 66.9900, address: 'Kemari Ferry Terminal' },
      { name: 'Boulton Market', area: 'Boulton Market', lat: 24.8470, lng: 66.9980, address: 'Boulton Market' },
      { name: 'Lighthouse', area: 'Lighthouse', lat: 24.8536, lng: 67.0076, address: 'Lighthouse Area' },
      { name: 'Korangi Crossing', area: 'Korangi', lat: 24.8400, lng: 67.1200, address: 'Korangi Crossing' },
      { name: 'Korangi Industrial', area: 'Korangi Industrial', lat: 24.8250, lng: 67.1400, address: 'Korangi Industrial Area' },
      // Yellow Line stops
      { name: 'Clifton', area: 'Clifton', lat: 24.8138, lng: 67.0305, address: 'Clifton Block 5' },
      { name: 'Boat Basin', area: 'Clifton', lat: 24.8167, lng: 67.0256, address: 'Boat Basin, Clifton' },
      { name: 'Zamzama', area: 'DHA', lat: 24.8280, lng: 67.0650, address: 'Zamzama Boulevard' },
      { name: 'DHA Phase 4', area: 'DHA', lat: 24.7980, lng: 67.0780, address: 'DHA Phase 4 Commercial' },
      { name: 'Gulshan-e-Iqbal', area: 'Gulshan', lat: 24.9269, lng: 67.1108, address: 'Gulshan-e-Iqbal Block 10' },
      { name: 'Gulistan-e-Johar', area: 'Johar', lat: 24.9269, lng: 67.1400, address: 'Gulistan-e-Johar Block 7' },
      // Extra common stops
      { name: 'Karachi University', area: 'University Road', lat: 24.9433, lng: 67.1167, address: 'University of Karachi' },
      { name: 'Nagan Chowrangi', area: 'Nagan', lat: 24.9167, lng: 67.0833, address: 'Nagan Chowrangi' },
      { name: 'Malir', area: 'Malir', lat: 24.9000, lng: 67.2000, address: 'Malir Halt' },
    ];

    for (const stop of stops) {
      await connection.query(
        `INSERT INTO stops (name, area, latitude, longitude, address) VALUES (?, ?, ?, ?, ?)`,
        [stop.name, stop.area, stop.lat, stop.lng, stop.address]
      );
    }
    console.log('Stops seeded');

    // Seed Route_Stops
    // Route 1: Red Line Main (stops 1-11)
    const route1Stops = [1,2,3,4,5,6,7,8,9,10,11];
    for (let i = 0; i < route1Stops.length; i++) {
      await connection.query(
        `INSERT INTO route_stops (route_id, stop_id, stop_order, estimated_minutes_from_start) VALUES (?, ?, ?, ?)`,
        [1, route1Stops[i], i+1, i*8]
      );
    }

    // Route 2: Red Line Express (stops 12,13,14,5,15,16)
    const route2Stops = [12,13,14,5,15,16];
    for (let i = 0; i < route2Stops.length; i++) {
      await connection.query(
        `INSERT INTO route_stops (route_id, stop_id, stop_order, estimated_minutes_from_start) VALUES (?, ?, ?, ?)`,
        [2, route2Stops[i], i+1, i*12]
      );
    }

    // Route 3: Blue Line North (stops 17,18,19,20,7,8,9,21)
    const route3Stops = [17,18,19,20,7,8,9,21];
    for (let i = 0; i < route3Stops.length; i++) {
      await connection.query(
        `INSERT INTO route_stops (route_id, stop_id, stop_order, estimated_minutes_from_start) VALUES (?, ?, ?, ?)`,
        [3, route3Stops[i], i+1, i*7]
      );
    }

    // Route 4: Green Line (stops 22,23,24,3,25,26)
    const route4Stops = [22,23,24,3,25,26];
    for (let i = 0; i < route4Stops.length; i++) {
      await connection.query(
        `INSERT INTO route_stops (route_id, stop_id, stop_order, estimated_minutes_from_start) VALUES (?, ?, ?, ?)`,
        [4, route4Stops[i], i+1, i*10]
      );
    }

    // Route 5: Yellow Line (stops 27,28,29,30,31,32)
    const route5Stops = [27,28,29,30,31,32];
    for (let i = 0; i < route5Stops.length; i++) {
      await connection.query(
        `INSERT INTO route_stops (route_id, stop_id, stop_order, estimated_minutes_from_start) VALUES (?, ?, ?, ?)`,
        [5, route5Stops[i], i+1, i*9]
      );
    }

    console.log('Route stops seeded');

    // Seed Buses
    const buses = [
      // Red Line Main buses
      { number: 'KR-001', route: 1, lat: 24.8607, lng: 67.0105, curStop: 1, nextStop: 2, dir: 'forward' },
      { number: 'KR-002', route: 1, lat: 24.8950, lng: 67.0580, curStop: 6, nextStop: 7, dir: 'forward' },
      { number: 'KR-003', route: 1, lat: 24.9350, lng: 67.0580, curStop: 9, nextStop: 8, dir: 'backward' },
      // Red Line Express buses
      { number: 'KR-011', route: 2, lat: 24.8731, lng: 67.0095, curStop: 12, nextStop: 13, dir: 'forward' },
      { number: 'KR-012', route: 2, lat: 24.8900, lng: 67.0460, curStop: 15, nextStop: 16, dir: 'forward' },
      // Blue Line buses
      { number: 'KB-001', route: 3, lat: 24.8615, lng: 67.0205, curStop: 17, nextStop: 18, dir: 'forward' },
      { number: 'KB-002', route: 3, lat: 24.9100, lng: 67.0500, curStop: 20, nextStop: 7, dir: 'forward' },
      // Green Line buses
      { number: 'KG-001', route: 4, lat: 24.8204, lng: 66.9900, curStop: 22, nextStop: 23, dir: 'forward' },
      { number: 'KG-002', route: 4, lat: 24.8400, lng: 67.1200, curStop: 25, nextStop: 24, dir: 'backward' },
      // Yellow Line buses
      { number: 'KY-001', route: 5, lat: 24.8138, lng: 67.0305, curStop: 27, nextStop: 28, dir: 'forward' },
      { number: 'KY-002', route: 5, lat: 24.9269, lng: 67.1400, curStop: 32, nextStop: 31, dir: 'backward' },
    ];

    for (const bus of buses) {
      await connection.query(
        `INSERT INTO buses (bus_number, route_id, current_latitude, current_longitude, current_stop_id, next_stop_id, direction, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`,
        [bus.number, bus.route, bus.lat, bus.lng, bus.curStop, bus.nextStop, bus.dir]
      );
    }

    console.log('Buses seeded');
    console.log('\n✅ Database seeded successfully!');
    console.log('Admin credentials: admin / admin123');

  } catch (err) {
    console.error('Seed error:', err);
  } finally {
    await connection.end();
  }
}

seed();
