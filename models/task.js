const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    title: {
      type: String,
      required: true,
    },

    description: {
      type: String,
    },

    generatedByAI: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: ["todo", "in-progress",  "done"],
      default: "todo",
    },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    assignedRole: {
      type: String, // e.g., 'Alice (Frontend)'
    },

    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },

    estimatedType: {
      type: String, // e.g., 'frontend', 'backend', 'database'
    },

    dueDate: {
      type: Date,
    },

    completionDate: {
      type: Date,
    },

    github: {
      autoCompleted: { type: Boolean, default: false },
      commitId: { type: String },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Task", taskSchema);
