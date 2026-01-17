const express = require("express");
const router = express.Router();
const Project = require("../models/project");
const Task = require("../models/task");
const Notification = require("../models/notification"); // Assuming it exists or I should create/check it
const User = require("../models/user"); // Need to find user to notify?

// Webhook Endpoint
router.post("/webhook", async (req, res) => {
  try {
    const event = req.headers["x-github-event"];
    const payload = req.body;

    if (event === "push") {
      const repoUrl = payload.repository.html_url;
      const commits = payload.commits;

      // Find project by repo URL
      // Note: In real world, might need looser match or specific ID in webhook
      const project = await Project.findOne({ "repo.url": repoUrl });

      if (!project) {
        console.log(`No project found for repo: ${repoUrl}`);
        return res.status(200).send("No project found");
      }

      for (const commit of commits) {
        const message = commit.message;
        const commitId = commit.id;

        // Regex to find Mongo ObjectIds (24 hex chars)
        const taskIdRegex = /[0-9a-fA-F]{24}/g;
        const matches = message.match(taskIdRegex);

        if (matches) {
          for (const taskId of matches) {
            const task = await Task.findOne({
              _id: taskId,
              projectId: project._id,
            });
            if (task) {
              task.status = "done";
              task.github.autoCompleted = true;
              task.github.commitId = commitId;
              await task.save();
              console.log(`Task ${taskId} completed by commit ${commitId}`);

              // Get IO
              const io = req.app.get("io");

              // Broadcast Task Update
              io.to(`project_${project._id}`).emit("task:updated", task);

              // Create Notification
              try {
                // Determine who to notify (e.g., project owner)
                // We have 'project' from line 20
                if (project && project.ownerId) {
                  const notification = new Notification({
                    userId: project.ownerId,
                    message: `Task "${task.title}" was auto-completed by a GitHub commit.`,
                    type: "github_commit",
                    relatedId: task._id,
                  });
                  await notification.save();

                  // Real-time notification if owner is online
                  io.to(`user_${project.ownerId}`).emit(
                    "notification:new",
                    notification
                  );
                }
              } catch (notifErr) {
                console.error("Error creating notification:", notifErr);
                // Don't fail the webhook just because notification failed
              }
            }
          }
        }
      }
    }

    res.status(200).send("Webhook received");
  } catch (err) {
    console.error("Webhook error:", err);
    res.status(500).send("Server Error");
  }
});

module.exports = router;
