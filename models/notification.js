const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: [
        "invitation",
        "chat_message",
        "task_assigned",
        "task_completed",
        "task_overdue",
        "task_due_soon",
        "project_update",
        "collaborator_joined",
        "github_commit",
        "ai_update",
        "general",
      ],
      required: true,
    },

    title: {
      type: String,
      required: true,
    },

    message: {
      type: String,
      required: true,
    },

    data: {
      projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
      taskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
      invitationId: { type: mongoose.Schema.Types.ObjectId, ref: "Invitation" },
      messageId: { type: mongoose.Schema.Types.ObjectId },
      senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      relatedId: { type: mongoose.Schema.Types.ObjectId }, // Legacy support
    },

    read: {
      type: Boolean,
      default: false,
    },

    isRead: {
      type: Boolean,
      default: false,
    },

    actionUrl: {
      type: String, // URL to navigate when clicked
    },
  },
  { timestamps: true }
);

// Compound indexes for efficient queries
notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, type: 1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2592000 }); // Auto-delete after 30 days

module.exports = mongoose.model("Notification", notificationSchema);
