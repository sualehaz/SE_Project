require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const db = require('./config/db');
const { startSimulation } = require('./utils/gpsSimulator');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/stops', require('./routes/stops'));
app.use('/api/routes', require('./routes/routes'));
app.use('/api/buses', require('./routes/buses'));
app.use('/api/journey', require('./routes/journey'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// Socket.IO
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  socket.on('trackBus', (busId) => {
    socket.join(`bus-${busId}`);
    console.log(`Client tracking bus ${busId}`);
  });

  socket.on('stopTracking', (busId) => {
    socket.leave(`bus-${busId}`);
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// Make io available to controllers
app.set('io', io);

const PORT = process.env.PORT || 5000;

server.listen(PORT, async () => {
  try {
    await db.query('SELECT 1');
    console.log('✅ Database connected');
  } catch (err) {
    console.error('❌ Database connection failed:', err.message);
    console.error('Run: npm run seed to initialize the database');
  }

  console.log(`🚀 Server running on port ${PORT}`);
  startSimulation(io);
});

module.exports = { app, io };
