const express = require("express");
const router = express.Router();
const Message = require("../models/messages");
const Project = require("../models/project");

// Middleware to check project access (Reusing logic or importing)
const checkProjectAccess = async (req, res, next) => {
  try {
    const projectId = req.params.projectId;
    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: "Project not found" });

    const isOwner = project.ownerId.toString() === req.user.userId;
    const isCollaborator = project.collaborators.some(
      (c) => c.userId.toString() === req.user.userId
    );

    if (!isOwner && !isCollaborator) {
      return res.status(403).json({ message: "Access Denied" });
    }
    next();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get Chat History
router.get("/:projectId", checkProjectAccess, async (req, res) => {
  try {
    const messages = await Message.find({ projectId: req.params.projectId })
      .sort({ createdAt: 1 }) // Oldest first
      .populate("senderId", "name email"); // Assuming User model has name/email

    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Post a message (Alternative to socket if needed, but socket is preferred for real-time)
router.post("/:projectId", checkProjectAccess, async (req, res) => {
  try {
    const { content } = req.body;
    const message = new Message({
      projectId: req.params.projectId,
      senderId: req.user.userId,
      content,
    });
    const savedMessage = await message.save();

    // Populate sender details for the response and socket
    await savedMessage.populate("senderId", "name email");

    // Emit via Socket
    const io = req.app.get("io");
    io.to(`project_${req.params.projectId}`).emit("chat:message", savedMessage);

    // Create notifications for other collaborators
    const project = await Project.findById(req.params.projectId);
    const NotificationService = require("../services/notificationService");

    // Get all recipients (owner + active collaborators)
    const recipients = new Set();
    if (project.ownerId.toString() !== req.user.userId) {
      recipients.add(project.ownerId.toString());
    }

    project.collaborators.forEach((collab) => {
      if (
        collab.status === "active" &&
        collab.userId &&
        collab.userId.toString() !== req.user.userId
      ) {
        recipients.add(collab.userId.toString());
      }
    });

    // Send notifications
    for (const recipientId of recipients) {
      const notification = await NotificationService.createChatNotification(
        recipientId,
        savedMessage.senderId.name || "Unknown User",
        project.name,
        content,
        project._id,
        savedMessage._id,
        req.user.userId
      );

      io.to(`user_${recipientId}`).emit("notification", notification);
    }

    res.status(201).json(savedMessage);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
