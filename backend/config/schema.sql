-- Karachi Red Bus BRT Tracking System Database Schema
CREATE DATABASE IF NOT EXISTS karachi_bus_tracker;
USE karachi_bus_tracker;

-- Admins table
CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Routes table
CREATE TABLE IF NOT EXISTS routes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  color VARCHAR(20) DEFAULT '#CC0000',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Stops table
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
);

-- Route_Stops junction table (ordered stops per route)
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
);

-- Buses table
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
);

-- Indexes for performance
CREATE INDEX idx_route_stops_route ON route_stops(route_id);
CREATE INDEX idx_route_stops_stop ON route_stops(stop_id);
CREATE INDEX idx_buses_route ON buses(route_id);
CREATE INDEX idx_stops_area ON stops(area);
