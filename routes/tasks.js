const express = require("express");
const router = express.Router();
const Task = require("../models/task");
const Project = require("../models/project");
const task = require("../models/task");

// Middleware to verify access to project
const checkProjectAccess = async (req, res, next) => {
  try {
    const projectId =
      req.body.projectId || req.params.projectId || req.query.projectId;
    if (!projectId) {
      // If accessing a specific task, find its project first
      if (req.params.id) {
        const task = await Task.findById(req.params.id);
        if (!task) return res.status(404).json({ message: "Task not found" });
        req.task = task;
        const project = await Project.findById(task.projectId);
        if (!project)
          return res.status(404).json({ message: "Project not found" });

        const isOwner = project.ownerId.toString() === req.user.userId;
        const isCollaborator = project.collaborators.some(
          (c) => c.userId.toString() === req.user.userId
        );
        if (!isOwner && !isCollaborator)
          return res.status(403).json({ message: "Access Denied" });
        return next();
      }
      return next();
    }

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

router.post("/", checkProjectAccess, async (req, res) => {
  try {
    const {
      projectId,
      title,
      description,
      priority,
      dueDate,
      assignedTo,
      assignedRole,
      estimatedType,
      generatedByAI,
    } = req.body;
    const task = new Task({
      projectId,
      title,
      description,
      priority,
      dueDate,
      assignedTo,
      assignedRole,
      estimatedType,
      status: "todo",
      generatedByAI: generatedByAI || false,
    });
    const savedTask = await task.save();
    res.status(201).json(savedTask);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Update Task
router.put("/:id", checkProjectAccess, async (req, res) => {
  try {
    const updateData = req.body;

    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );
    res.json(updatedTask);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Get Project Tasks
router.get("/project/:projectId", checkProjectAccess, async (req, res) => {
  try {
    const tasks = await Task.find({ projectId: req.params.projectId });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete("/:id", checkProjectAccess, async (req, res) => {
  try {
    if (request.project.ownerId.toString() !== request.user.userId) {
      return res.status(403).json({ message: "only owner can delete" });
    }
    await Task.findByIdAndDelete(req.params.id);
    res.json({ message: "task deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
