const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http");
const socketIo = require("socket.io");
require("dotenv").config();

const videoCallRoutes = require("./routes/videoCalls");

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/video-calls", videoCallRoutes);

// MongoDB Connection
mongoose
  .connect(process.env.MONGODB_URI || "mongodb://localhost:27017/momentum", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    console.log("MongoDB connected");
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
  });

// Moment Schema
const momentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  duration: { type: Number, required: true }, // in minutes
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  active: { type: Boolean, default: true },
});

// Interaction Schema (temporary storage)
const interactionSchema = new mongoose.Schema({
  momentId: { type: String, required: true },
  type: {
    type: String,
    enum: ["text", "audio", "video", "gift"],
    required: true,
  },
  content: { type: String }, // For text messages or gift types
  timestamp: { type: Date, default: Date.now },
});

const Moment = mongoose.model("Moment", momentSchema);
const Interaction = mongoose.model("Interaction", interactionSchema);

// Routes
// Get active moments
app.get("/api/moments", async (req, res) => {
  try {
    const activeMoments = await Moment.find({
      active: true,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    res.json(activeMoments);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch moments" });
  }
});

// Create a new moment
app.post("/api/moments", async (req, res) => {
  try {
    const { description, duration } = req.body;
    const momentId = require("uuid").v4();

    const expiresAt = new Date(Date.now() + duration * 60000);

    const newMoment = new Moment({
      id: momentId,
      description,
      duration,
      expiresAt,
    });

    await newMoment.save();

    // Schedule deletion when moment expires
    setTimeout(async () => {
      await Moment.deleteOne({ id: momentId });
      await Interaction.deleteMany({ momentId });
      io.emit("momentExpired", momentId);
    }, duration * 60000);

    res.json(newMoment);
    io.emit("newMoment", newMoment);
  } catch (error) {
    res.status(500).json({ error: "Failed to create moment" });
  }
});

// Send interaction
app.post("/api/moments/:momentId/interact", async (req, res) => {
  try {
    const { momentId } = req.params;
    const { type, content } = req.body;

    const moment = await Moment.findOne({ id: momentId, active: true });
    if (!moment) {
      return res.status(404).json({ error: "Moment not found or expired" });
    }

    const interaction = new Interaction({
      momentId,
      type,
      content,
    });

    await interaction.save();

    // Emit real-time update
    io.emit("newInteraction", { momentId, interaction });

    res.json({ success: true, interaction });
  } catch (error) {
    res.status(500).json({ error: "Failed to send interaction" });
  }
});

app.get("/api/moments/:momentId/interactions", async (req, res) => {
  try {
    const { momentId } = req.params;

    // This would typically query your database
    // For now, returning mock data - replace with actual database query
    const interactions = await Interaction.find({ momentId })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(interactions);
  } catch (error) {
    console.error("Error fetching interactions:", error);
    res.status(500).json({ error: "Failed to fetch interactions" });
  }
});

// Socket.io for real-time communication
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("joinMoment", (momentId) => {
    socket.join(momentId);
  });

  socket.on("leaveMoment", (momentId) => {
    socket.leave(momentId);
  });

  // Join a video call room
  socket.on("join-video-call", (data) => {
    const { roomId, userId } = data;
    socket.join(roomId);
    socket.to(roomId).emit("user-connected", { userId, socketId: socket.id });
    console.log(`User ${userId} joined room ${roomId}`);
  });

  // WebRTC signaling events
  socket.on("offer", (data) => {
    socket.to(data.roomId).emit("offer", {
      offer: data.offer,
      from: socket.id,
    });
  });

  socket.on("answer", (data) => {
    socket.to(data.roomId).emit("answer", {
      answer: data.answer,
      from: socket.id,
    });
  });

  socket.on("ice-candidate", (data) => {
    socket.to(data.roomId).emit("ice-candidate", {
      candidate: data.candidate,
      from: socket.id,
    });
  });

  // Leave video call
  socket.on("leave-video-call", (data) => {
    const { roomId, userId } = data;
    socket.leave(roomId);
    socket
      .to(roomId)
      .emit("user-disconnected", { userId, socketId: socket.id });
    console.log(`User ${userId} left room ${roomId}`);
  });

  // End video call
  socket.on("end-video-call", (data) => {
    const { roomId } = data;
    socket.to(roomId).emit("call-ended");
    io.in(roomId).socketsLeave(roomId);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
