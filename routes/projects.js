const express = require("express");
const router = express.Router();
const Project = require("../models/project");
const Task = require("../models/task");
const ai = require("../models/aiGeneration");
const Invitation = require("../models/invitation");
const User = require("../models/user");
const mongoose = require("mongoose");

// Middleware to verify if user is owner or collaborator
const isMember = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    const isOwner = project.ownerId.toString() === req.user.userId;
    const isCollaborator = project.collaborators.some(
      (c) =>
        c.userId &&
        c.userId.toString() === req.user.userId &&
        c.status === "active"
    );

    if (!isOwner && !isCollaborator) {
      return res.status(403).json({ message: "Access Denied" });
    }
    req.project = project;
    next();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Create Project
router.post("/", async (req, res) => {
  try {
    const { name, description, deadline, githubRepo, collaborators } = req.body;

    // Get current user info for invitations
    const currentUser = await User.findById(req.user.userId);
    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Validate collaborator emails if provided
    const validatedCollaborators = [];
    const invalidEmails = [];

    if (collaborators && collaborators.length > 0) {
      for (const collab of collaborators) {
        const user = await User.findOne({
          email: collab.email.toLowerCase().trim(),
        });
        if (!user) {
          invalidEmails.push(collab.email);
        } else {
          validatedCollaborators.push({
            email: collab.email.toLowerCase().trim(),
            role: collab.role,
            status: "pending",
          });
        }
      }
    }

    // Return error if any emails are invalid
    if (invalidEmails.length > 0) {
      return res.status(400).json({
        message: "Some email addresses are not registered users",
        invalidEmails,
      });
    }

    // Create project
    const project = new Project({
      name,
      description,
      deadline,
      githubRepo,
      ownerId: req.user.userId,
      collaborators: validatedCollaborators,
    });

    const savedProject = await project.save();

    // Create invitation records for each collaborator
    const invitations = validatedCollaborators.map((collab) => ({
      projectId: savedProject._id,
      projectName: savedProject.name,
      inviterEmail: currentUser.email,
      inviterName: currentUser.name,
      inviteeEmail: collab.email,
      role: collab.role,
      status: "pending",
    }));

    if (invitations.length > 0) {
      const savedInvitations = await Invitation.insertMany(invitations);

      // Create notifications for each invited user
      const NotificationService = require("../services/notificationService");
      const io = req.app.get("io");

      for (let i = 0; i < validatedCollaborators.length; i++) {
        const collab = validatedCollaborators[i];
        const invitation = savedInvitations[i];

        // Find the invited user
        const invitedUser = await User.findOne({ email: collab.email });
        if (invitedUser) {
          // Create notification
          const notification =
            await NotificationService.createInvitationNotification(
              invitedUser._id,
              currentUser.name,
              savedProject.name,
              savedProject._id,
              invitation._id
            );

          // Emit real-time notification
          if (io) {
            io.to(`user_${invitedUser._id}`).emit("notification", notification);
          }
        }
      }
    }

    res.status(201).json(savedProject);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Get User Projects (Owned + Collaborating) with stats
router.get("/", async (req, res) => {
  try {
    const projects = await Project.aggregate([
      {
        $match: {
          $or: [
            { ownerId: new mongoose.Types.ObjectId(req.user.userId) },
            {
              "collaborators.userId": new mongoose.Types.ObjectId(
                req.user.userId
              ),
            },
          ],
        },
      },
      {
        $lookup: {
          from: "tasks",
          localField: "_id",
          foreignField: "projectId",
          as: "tasks",
        },
      },
      {
        $addFields: {
          totalTasks: { $size: "$tasks" },
          completedTasks: {
            $size: {
              $filter: {
                input: "$tasks",
                as: "task",
                cond: { $in: ["$$task.status", ["completed", "done"]] },
              },
            },
          },
        },
      },
      {
        $project: {
          tasks: 0,
        },
      },
    ]);
    res.json(projects);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get Project Details with stats
router.get("/:id", isMember, async (req, res) => {
  try {
    const projectStats = await Project.aggregate([
      {
        $match: { _id: new mongoose.Types.ObjectId(req.params.id) },
      },
      {
        $lookup: {
          from: "tasks",
          localField: "_id",
          foreignField: "projectId",
          as: "tasks",
        },
      },
      {
        $addFields: {
          totalTasks: { $size: "$tasks" },
          completedTasks: {
            $size: {
              $filter: {
                input: "$tasks",
                as: "task",
                cond: { $in: ["$$task.status", ["completed", "done"]] },
              },
            },
          },
        },
      },
      {
        $project: {
          tasks: 0,
        },
      },
    ]);

    if (!projectStats || projectStats.length === 0) {
      return res.status(404).json({ message: "Project not found" });
    }

    res.json(projectStats[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update Project
router.put("/:id", isMember, async (req, res) => {
  // Only owner can update some fields, but for now let's allow basic updates
  // Ideally should check if user is owner for sensitive updates
  if (req.project.ownerId.toString() !== req.user.userId) {
    return res
      .status(403)
      .json({ message: "Only owner can update project settings" });
  }

  try {
    const updateData = req.body;
    const updatedProject = await Project.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );
    res.json(updatedProject);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete Project
router.delete("/:id", isMember, async (req, res) => {
  if (req.project.ownerId.toString() !== req.user.userId) {
    return res.status(403).json({ message: "Only owner can delete project" });
  }

  try {
    await Project.findByIdAndDelete(req.params.id);
    await Task.deleteMany({ projectId: req.params.id });
    await ai.deleteMany({ projectId: req.params.id });
    res.json({ message: "Project deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/:id/add-collaborator", isMember, async (req, res) => {
  try {
    if (req.project.ownerId.toString() !== req.user.userId) {
      return res
        .status(403)
        .json({ message: "Only owner can add collaborators" });
    }

    const { email, role } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const exists = req.project.collaborators.some((c) => c.email === email);

    if (exists) {
      return res.status(400).json({ message: "Collaborator already exists" });
    }

    req.project.collaborators.push({
      email,
      role: role || "collaborator",
    });

    await req.project.save();

    res.json({
      message: "Collaborator added successfully",
      collaborators: req.project.collaborators,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete("/:id/remove-collaborator/:email", isMember, async (req, res) => {
  try {
    if (req.project.ownerId.toString() !== req.user.userId) {
      return res
        .status(403)
        .json({ message: "Only owner can remove collaborators" });
    }

    const { email } = req.params;
    req.project.collaborators = req.project.collaborators.filter(
      (member) => member.email !== email
    );
    await req.project.save();
    res.json({
      message: "Collaborator removed successfully",
      collaborators: req.project.collaborators,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
