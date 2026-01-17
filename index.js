const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("./config/db");
const jwt = require("jsonwebtoken");
const helmet = require("helmet");

// Load env vars
dotenv.config();

const http = require("http");
const { initializeSocket } = require("./socket/socket");

// Initialize app
const app = express();
const server = http.createServer(app);

// Connect to database
connectDB();

// Middleware
app.use(express.json());
app.use(helmet());
app.use(cors());
// Initialize Socket.io
const io = initializeSocket(server);
app.set("io", io); // Make io available in routes

const verifyToken = require("./middleware/auth");

// Routes
app.use("/projects", verifyToken, require("./routes/projects"));
app.use("/tasks", verifyToken, require("./routes/tasks"));
app.use("/github", verifyToken, require("./routes/github"));
app.use("/ai", verifyToken, require("./routes/ai"));
app.use("/chat", verifyToken, require("./routes/chat"));
app.use("/notifications", verifyToken, require("./routes/notifications"));
app.use("/invitations", verifyToken, require("./routes/invitations"));
app.use("/auth", require("./routes/auth"));
app.use("/forgot-password", require("./routes/forgotpassword"));
app.use("/profile", verifyToken, require("./routes/user"));

// Initialize Task Scheduler for daily notifications
const TaskScheduler = require("./services/taskScheduler");
TaskScheduler.init(io);

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
