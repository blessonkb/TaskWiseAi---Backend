const axios = require("axios");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

async function checkModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("Error: GEMINI_API_KEY not found in .env file.");
    return;
  }
  const url = `https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`;

  try {
    const response = await axios.get(url);
    console.log(
      "Available Models:",
      JSON.stringify(
        response.data.models.map((m) => m.name),
        null,
        2
      )
    );
  } catch (err) {
    console.error(
      "Failed to list models:",
      err.response ? err.response.data : err.message
    );
  }
}

checkModels();
