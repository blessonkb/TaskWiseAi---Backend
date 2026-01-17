const Notification = require("../models/notification");

class NotificationService {
  /**
   * Create an invitation notification
   */
  static async createInvitationNotification(
    inviteeUserId,
    inviterName,
    projectName,
    projectId,
    invitationId
  ) {
    try {
      const notification = new Notification({
        userId: inviteeUserId,
        type: "invitation",
        title: "New Project Invitation",
        message: `${inviterName} invited you to join "${projectName}"`,
        data: {
          projectId,
          invitationId,
        },
        actionUrl: `/dashboard`,
      });

      await notification.save();
      return notification;
    } catch (error) {
      console.error("Error creating invitation notification:", error);
      throw error;
    }
  }

  /**
   * Create a chat message notification
   */
  static async createChatNotification(
    recipientUserId,
    senderName,
    projectName,
    message,
    projectId,
    messageId,
    senderId
  ) {
    try {
      const notification = new Notification({
        userId: recipientUserId,
        type: "chat_message",
        title: `New message in ${projectName}`,
        message: `${senderName}: ${message.substring(0, 50)}${
          message.length > 50 ? "..." : ""
        }`,
        data: {
          projectId,
          messageId,
          senderId,
        },
        actionUrl: `/dashboard/${projectId}/chat`,
      });

      await notification.save();
      return notification;
    } catch (error) {
      console.error("Error creating chat notification:", error);
      throw error;
    }
  }

  /**
   * Create a task assigned notification
   */
  static async createTaskAssignedNotification(
    assignedUserId,
    taskTitle,
    projectName,
    projectId,
    taskId
  ) {
    try {
      const notification = new Notification({
        userId: assignedUserId,
        type: "task_assigned",
        title: "New Task Assigned",
        message: `You've been assigned: "${taskTitle}" in ${projectName}`,
        data: {
          projectId,
          taskId,
        },
        actionUrl: `/dashboard/${projectId}/tasks`,
      });

      await notification.save();
      return notification;
    } catch (error) {
      console.error("Error creating task assigned notification:", error);
      throw error;
    }
  }

  /**
   * Create a task completed notification
   */
  static async createTaskCompletedNotification(
    userId,
    taskTitle,
    completedBy,
    projectId,
    taskId
  ) {
    try {
      const notification = new Notification({
        userId,
        type: "task_completed",
        title: "Task Completed",
        message: `${completedBy} completed "${taskTitle}"`,
        data: {
          projectId,
          taskId,
        },
        actionUrl: `/dashboard/${projectId}/tasks`,
      });

      await notification.save();
      return notification;
    } catch (error) {
      console.error("Error creating task completed notification:", error);
      throw error;
    }
  }

  /**
   * Create overdue task notification
   */
  static async createTaskOverdueNotification(
    userId,
    taskTitle,
    projectName,
    projectId,
    taskId
  ) {
    try {
      const notification = new Notification({
        userId,
        type: "task_overdue",
        title: "Task Overdue",
        message: `"${taskTitle}" in ${projectName} is overdue`,
        data: {
          projectId,
          taskId,
        },
        actionUrl: `/dashboard/${projectId}/tasks`,
      });

      await notification.save();
      return notification;
    } catch (error) {
      console.error("Error creating task overdue notification:", error);
      throw error;
    }
  }

  /**
   * Create task due soon notification
   */
  static async createTaskDueSoonNotification(
    userId,
    taskTitle,
    dueDate,
    projectName,
    projectId,
    taskId
  ) {
    try {
      const notification = new Notification({
        userId,
        type: "task_due_soon",
        title: "Task Due Soon",
        message: `"${taskTitle}" in ${projectName} is due on ${new Date(
          dueDate
        ).toLocaleDateString()}`,
        data: {
          projectId,
          taskId,
        },
        actionUrl: `/dashboard/${projectId}/tasks`,
      });

      await notification.save();
      return notification;
    } catch (error) {
      console.error("Error creating task due soon notification:", error);
      throw error;
    }
  }

  /**
   * Create project update notification
   */
  static async createProjectUpdateNotification(
    userId,
    projectName,
    updateMessage,
    projectId
  ) {
    try {
      const notification = new Notification({
        userId,
        type: "project_update",
        title: `Update in ${projectName}`,
        message: updateMessage,
        data: {
          projectId,
        },
        actionUrl: `/dashboard/${projectId}`,
      });

      await notification.save();
      return notification;
    } catch (error) {
      console.error("Error creating project update notification:", error);
      throw error;
    }
  }

  /**
   * Create collaborator joined notification
   */
  static async createCollaboratorJoinedNotification(
    userId,
    collaboratorName,
    projectName,
    projectId
  ) {
    try {
      const notification = new Notification({
        userId,
        type: "collaborator_joined",
        title: "New Collaborator",
        message: `${collaboratorName} joined "${projectName}"`,
        data: {
          projectId,
        },
        actionUrl: `/dashboard/${projectId}`,
      });

      await notification.save();
      return notification;
    } catch (error) {
      console.error("Error creating collaborator joined notification:", error);
      throw error;
    }
  }

  /**
   * Get user notifications with pagination
   */
  static async getUserNotifications(userId, limit = 50, skip = 0) {
    try {
      const notifications = await Notification.find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip)
        .lean();

      return notifications;
    } catch (error) {
      console.error("Error getting user notifications:", error);
      throw error;
    }
  }

  /**
   * Get unread notification count
   */
  static async getUnreadCount(userId) {
    try {
      const count = await Notification.countDocuments({
        userId,
        read: false,
      });

      return count;
    } catch (error) {
      console.error("Error getting unread count:", error);
      throw error;
    }
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(notificationId, userId) {
    try {
      const notification = await Notification.findOneAndUpdate(
        { _id: notificationId, userId },
        { read: true, isRead: true },
        { new: true }
      );

      return notification;
    } catch (error) {
      console.error("Error marking notification as read:", error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read
   */
  static async markAllAsRead(userId) {
    try {
      await Notification.updateMany(
        { userId, read: false },
        { read: true, isRead: true }
      );

      return true;
    } catch (error) {
      console.error("Error marking all as read:", error);
      throw error;
    }
  }

  /**
   * Delete notification
   */
  static async deleteNotification(notificationId, userId) {
    try {
      await Notification.findOneAndDelete({ _id: notificationId, userId });
      return true;
    } catch (error) {
      console.error("Error deleting notification:", error);
      throw error;
    }
  }
}

module.exports = NotificationService;
