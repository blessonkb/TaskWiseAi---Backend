const express = require("express");
const router = express.Router();
const Invitation = require("../models/invitation");
const Project = require("../models/project");
const User = require("../models/user");

// Get user's pending invitations
router.get("/pending", async (req, res) => {
  try {
    const userEmail = req.user.email;

    const invitations = await Invitation.find({
      inviteeEmail: userEmail,
      status: "pending",
    })
      .sort({ invitedAt: -1 })
      .lean();

    res.json(invitations);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all invitations for a project (owner only)
router.get("/project/:projectId", async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Check if user is the owner
    if (project.ownerId.toString() !== req.user.userId) {
      return res.status(403).json({ message: "Access denied" });
    }

    const invitations = await Invitation.find({
      projectId: req.params.projectId,
    }).sort({ invitedAt: -1 });

    res.json(invitations);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Accept invitation
router.put("/:id/accept", async (req, res) => {
  try {
    const invitation = await Invitation.findById(req.params.id);
    if (!invitation) {
      return res.status(404).json({ message: "Invitation not found" });
    }

    // Verify the invitation is for the current user
    if (invitation.inviteeEmail !== req.user.email) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (invitation.status !== "pending") {
      return res
        .status(400)
        .json({ message: "Invitation already responded to" });
    }

    // Update invitation status
    invitation.status = "accepted";
    invitation.respondedAt = new Date();
    await invitation.save();

    // Add user to project collaborators
    const project = await Project.findById(invitation.projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Check if already a collaborator
    const existingCollaborator = project.collaborators.find(
      (c) => c.email === invitation.inviteeEmail
    );

    if (existingCollaborator) {
      // Update status to active
      existingCollaborator.status = "active";
      existingCollaborator.joinedAt = new Date();
      existingCollaborator.userId = req.user.userId;
    } else {
      // Add new collaborator
      project.collaborators.push({
        email: invitation.inviteeEmail,
        userId: req.user.userId,
        role: invitation.role,
        status: "active",
        invitedAt: invitation.invitedAt,
        joinedAt: new Date(),
      });
    }

    await project.save();

    // Create notification for project owner and collaborators
    const NotificationService = require("../services/notificationService");
    const acceptedUser = await User.findById(req.user.userId);
    const io = req.app.get("io");

    // Notify project owner
    const ownerNotification =
      await NotificationService.createCollaboratorJoinedNotification(
        project.ownerId,
        acceptedUser.name,
        project.name,
        project._id
      );

    if (io) {
      io.to(`user_${project.ownerId}`).emit("notification", ownerNotification);
    }

    // Notify other active collaborators
    for (const collab of project.collaborators) {
      if (
        collab.userId &&
        collab.status === "active" &&
        collab.userId.toString() !== req.user.userId
      ) {
        const collabNotification =
          await NotificationService.createCollaboratorJoinedNotification(
            collab.userId,
            acceptedUser.name,
            project.name,
            project._id
          );

        if (io) {
          io.to(`user_${collab.userId}`).emit(
            "notification",
            collabNotification
          );
        }
      }
    }

    res.json({ message: "Invitation accepted", project });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Reject invitation
router.put("/:id/reject", async (req, res) => {
  try {
    const invitation = await Invitation.findById(req.params.id);
    if (!invitation) {
      return res.status(404).json({ message: "Invitation not found" });
    }

    // Verify the invitation is for the current user
    if (invitation.inviteeEmail !== req.user.email) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (invitation.status !== "pending") {
      return res
        .status(400)
        .json({ message: "Invitation already responded to" });
    }

    // Update invitation status
    invitation.status = "rejected";
    invitation.respondedAt = new Date();
    await invitation.save();

    res.json({ message: "Invitation rejected" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
