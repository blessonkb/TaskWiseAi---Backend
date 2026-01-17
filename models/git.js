const mongoose = require("mongoose");

const githubEventSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    commitId: {
      type: String,
      required: true,
    },

    author: {
      type: String,
    },

    message: {
      type: String,
    },

    branch: {
      type: String,
    },

    linkedTaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
    },

    timestamp: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("GithubEvent", githubEventSchema);
 