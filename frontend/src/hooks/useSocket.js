import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

export const useSocket = () => {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    socketRef.current = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current.on('connect', () => setConnected(true));
    socketRef.current.on('disconnect', () => setConnected(false));
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  const trackBus = (busId) => {
    if (socketRef.current) socketRef.current.emit('trackBus', busId);
  };

  const stopTracking = (busId) => {
    if (socketRef.current) socketRef.current.emit('stopTracking', busId);
  };

  const onBusLocation = (callback) => {
    if (socketRef.current) socketRef.current.on('busLocation', callback);
    return () => { if (socketRef.current) socketRef.current.off('busLocation', callback); };
  };

  const onAllBusesUpdate = (callback) => {
    if (socketRef.current) socketRef.current.on('allBusesUpdate', callback);
    return () => { if (socketRef.current) socketRef.current.off('allBusesUpdate', callback); };
  };

  return { socket: socketRef.current, connected, trackBus, stopTracking, onBusLocation, onAllBusesUpdate };
};
