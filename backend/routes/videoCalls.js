const express = require('express');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

// In-memory storage for active video calls (ephemeral)
const activeVideoCalls = new Map();

// Create a video call room for a moment
router.post('/create-room', (req, res) => {
  const { momentId, userId } = req.body;
  
  if (!momentId) {
    return res.status(400).json({ error: 'Moment ID is required' });
  }

  const roomId = uuidv4();
  const callData = {
    roomId,
    momentId,
    participants: [],
    createdAt: new Date(),
    isActive: true
  };

  activeVideoCalls.set(roomId, callData);

  // Auto-delete room after 1 hour
  setTimeout(() => {
    activeVideoCalls.delete(roomId);
  }, 60 * 60 * 1000);

  res.json({ 
    roomId,
    success: true 
  });
});

// Get room info
router.get('/room/:roomId', (req, res) => {
  const { roomId } = req.params;
  const room = activeVideoCalls.get(roomId);
  
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  res.json(room);
});

// End a video call
router.post('/end-call/:roomId', (req, res) => {
  const { roomId } = req.params;
  const room = activeVideoCalls.get(roomId);
  
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  activeVideoCalls.delete(roomId);
  res.json({ success: true });
});

// Get active call for a moment
router.get('/moment/:momentId', (req, res) => {
  const { momentId } = req.params;
  
  for (let [roomId, room] of activeVideoCalls) {
    if (room.momentId === momentId && room.isActive) {
      return res.json(room);
    }
  }
  
  res.status(404).json({ error: 'No active call for this moment' });
});

module.exports = router;