const cron = require("node-cron");
const Task = require("../models/task");
const Project = require("../models/project");
const User = require("../models/user");
const NotificationService = require("./notificationService");

class TaskScheduler {
 //init all scheduled tasks
  static init(io) {
    console.log("📅 Task Scheduler initialized");

    // Run daily at 9:00 AM
    cron.schedule("0 9 * * *", async () => {
      console.log("Running daily task notifications...");
      await this.checkOverdueTasks(io);
      await this.checkTasksDueSoon(io);
    });

    // For testing: Run every hour
    // cron.schedule("0 * * * *", async () => {
    //   console.log("Running hourly task check...");
    //   await this.checkOverdueTasks(io);
    //   await this.checkTasksDueSoon(io);
    // });
  }

  /**
   * Check for overdue tasks and notify assigned users
   */
  static async checkOverdueTasks(io) {
    try {
      const now = new Date();

      // Find all overdue tasks that are not completed
      const overdueTasks = await Task.find({
        dueDate: { $lt: now },
        status: { $nin: ["done", "completed"] },
      }).populate("projectId");

      console.log(`Found ${overdueTasks.length} overdue tasks`);

      for (const task of overdueTasks) {
        if (!task.projectId) continue;

        // Notify assigned user if exists
        if (task.assignedTo) {
          const notification =
            await NotificationService.createTaskOverdueNotification(
              task.assignedTo,
              task.title,
              task.projectId.name,
              task.projectId._id,
              task._id
            );

          // Emit real-time notification
          if (io) {
            io.to(`user_${task.assignedTo}`).emit("notification", notification);
          }
        }

        // Notify project owner
        const notification =
          await NotificationService.createTaskOverdueNotification(
            task.projectId.ownerId,
            task.title,
            task.projectId.name,
            task.projectId._id,
            task._id
          );

        if (io) {
          io.to(`user_${task.projectId.ownerId}`).emit(
            "notification",
            notification
          );
        }
      }
    } catch (error) {
      console.error("Error checking overdue tasks:", error);
    }
  }

  /**
   * Check for tasks due within 24 hours
   */
  static async checkTasksDueSoon(io) {
    try {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      // Find tasks due within next 24 hours
      const tasksDueSoon = await Task.find({
        dueDate: { $gte: now, $lte: tomorrow },
        status: { $nin: ["done", "completed"] },
      }).populate("projectId");

      console.log(`Found ${tasksDueSoon.length} tasks due soon`);

      for (const task of tasksDueSoon) {
        if (!task.projectId) continue;

        // Notify assigned user if exists
        if (task.assignedTo) {
          const notification =
            await NotificationService.createTaskDueSoonNotification(
              task.assignedTo,
              task.title,
              task.dueDate,
              task.projectId.name,
              task.projectId._id,
              task._id
            );

          // Emit real-time notification
          if (io) {
            io.to(`user_${task.assignedTo}`).emit("notification", notification);
          }
        }
      }
    } catch (error) {
      console.error("Error checking tasks due soon:", error);
    }
  }

  /**
   * Send daily summary to users
   */
  static async sendDailySummary(userId, io) {
    try {
      // Get user's incomplete tasks
      const incompleteTasks = await Task.find({
        assignedTo: userId,
        status: { $nin: ["done", "completed"] },
      }).populate("projectId");

      if (incompleteTasks.length > 0) {
        const notification =
          await NotificationService.createProjectUpdateNotification(
            userId,
            "Daily Summary",
            `You have ${incompleteTasks.length} incomplete task${
              incompleteTasks.length > 1 ? "s" : ""
            }`,
            null
          );

        if (io) {
          io.to(`user_${userId}`).emit("notification", notification);
        }
      }
    } catch (error) {
      console.error("Error sending daily summary:", error);
    }
  }
}

module.exports = TaskScheduler;
