const express = require("express");
const router = express.Router();
const AIGeneration = require("../models/aiGeneration");
const Project = require("../models/project");
const Task = require("../models/task");

const { GoogleGenerativeAI } = require("@google/generative-ai");

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Generate Tasks using Gemini
router.post("/generate", async (req, res) => {
  try {
    const { projectId, description, teamMembers, deadline } = req.body;

    // Verify project existence
    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: "Project not found" });

    // Call Gemini Model
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash-lite",
    });

    const teamContext =
      teamMembers && teamMembers.length > 0
        ? teamMembers.map((m) => `${m.name} (${m.role})`).join(", ")
        : "Project Owner (Solo Project)";

    const prompt = `
      You are an AI project manager. Based on the following project details, 
      generate a comprehensive list of technical tasks to complete this project.
      
      Project Description: "${description}"
      Deadline: ${deadline || "Not specified"}
      Team Members & Roles: ${teamContext}
      
      Requirements:
      1. Distribute tasks logically among the team members/roles provided. If it is a "Solo Project", assign all tasks to "Project Owner".
      2. Set realistic priorities (high, medium, low).
      3. For each task, provide a clear title, detailed description, the assigned role, and an estimated completion date.
      4. If a project deadline is provided, ensure all task completion dates are set before the deadline.
      5. If no deadline is provided, estimate reasonable completion dates starting from today.
      
      Return ONLY a VALID JSON array of objects with the following structure:
      [
        {
          "title": "Task Title",
          "description": "Detailed description...",
          "priority": "high" | "medium" | "low",
          "estimatedType": "frontend" | "backend" | "database" | "devops" | "design",
          "assignedRole": "Name (Role)", // Who is assigned to this task
          "completionDate": "yyyy-mm-dd"
        }
      ]
      Do not include markdown formatting like \`\`\`json. Just the raw JSON string.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Clean up response
    const cleanedText = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    let suggestedTasks;
    try {
      suggestedTasks = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error("Failed to parse AI response:", text);
      return res
        .status(500)
        .json({ message: "Failed to parse AI response", raw: text });
    }

    // 1. Store Generation Record
    const aiGen = new AIGeneration({
      projectId,
      userInput: description,
      generatedTasks: suggestedTasks,
      status: "approved",
    });
    await aiGen.save();

    // 2. Create actual Task documents
    const taskPromises = suggestedTasks.map((task) => {
      const newTask = new Task({
        projectId,
        title: task.title,
        description: task.description,
        priority: task.priority,
        estimatedType: task.estimatedType,
        generatedByAI: true,
        assignedRole: task.assignedRole,
        completionDate: task.completionDate
          ? new Date(task.completionDate)
          : null,
      });
      return newTask.save();
    });

    const createdTasks = await Promise.all(taskPromises);

    res.status(201).json({
      message: "AI Plan generated and tasks created successfully",
      generationId: aiGen._id,
      tasksCreated: createdTasks.length,
    });
  } catch (err) {
    console.error("AI Generation Error:", err);

    // Specifically handle Quota Exceeded (Rate Limit)
    if (
      err.status === 429 ||
      (err.message && err.message.includes("Quota exceeded"))
    ) {
      return res.status(429).json({
        message: "AI Quota exceeded. Please wait a minute before trying again.",
        details: "Free tier limits reached.",
      });
    }

    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
