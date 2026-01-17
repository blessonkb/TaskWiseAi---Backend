const express = require("express");
const router = express.Router();
const Notification = require("../models/notification");
const NotificationService = require("../services/notificationService");

// Get Notifications for User
router.get("/", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const skip = parseInt(req.query.skip) || 0;

    const notifications = await NotificationService.getUserNotifications(
      req.user.userId,
      limit,
      skip
    );

    res.json(notifications);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get Unread Count
router.get("/unread/count", async (req, res) => {
  try {
    const count = await NotificationService.getUnreadCount(req.user.userId);
    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Mark Notification as Read
router.put("/:id/read", async (req, res) => {
  try {
    const notification = await NotificationService.markAsRead(
      req.params.id,
      req.user.userId
    );

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    res.json(notification);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Mark All as Read
router.put("/read-all", async (req, res) => {
  try {
    await NotificationService.markAllAsRead(req.user.userId);
    res.json({ message: "All notifications marked as read" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete Notification
router.delete("/:id", async (req, res) => {
  try {
    await NotificationService.deleteNotification(
      req.params.id,
      req.user.userId
    );
    res.json({ message: "Notification deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
