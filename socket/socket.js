const socketIo = require("socket.io");
const jwt = require("jsonwebtoken");

let io;

const initializeSocket = (server) => {
  io = socketIo(server, {
    cors: {
      origin: "*", // Adjust for production
      methods: ["GET", "POST"],
    },
  });

  // Middleware for Socket Authentication
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error("Authentication error"));

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded; // Attach user info to socket
      next();
    } catch (err) {
      next(new Error("Authentication error"));
    }
  });

  io.on("connection", (socket) => {
    //console.log(`User connected: ${socket.user.userId}`);

    // Join User Notification Room
    socket.join(`user_${socket.user.userId}`);

    // Join Project Room
    socket.on("join-project", (projectId) => {
      socket.join(`project_${projectId}`);
      // console.log(`User ${socket.user.userId} joined project_${projectId}`);
    });

    // Legacy support (underscore)
    socket.on("join_project", (projectId) => {
      socket.join(`project_${projectId}`);
    });

    // Chat Message (We are using REST API for posting messages now, but keeping this for backup)
    socket.on("chat:message", (data) => {
      // Broadcast logic if needed
    });

    socket.on("disconnect", () => {
      // console.log("User disconnected");
    });
  });

  return io;
};

const getIo = () => {
  if (!io) {
    throw new Error("Socket.io not initialized!");
  }
  return io;
};

module.exports = { initializeSocket, getIo };
