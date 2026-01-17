const mongoose = require("mongoose");

const aiGenerationSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    userInput: {
      type: String,
      required: true,
    },
    generatedTasks: [
      {
        title: String,
        description: String,
        priority: String,
        estimatedType: String, // e.g., 'frontend', 'backend'
        assignedRole: String, // The person/role assigned by AI
        completionDate:Date
      },
    ],
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AIGeneration", aiGenerationSchema);
