const axios = require('axios');
const fs = require('fs');
require('dotenv').config(); // Load environment variables

async function fetchModels() {
    try {
        const apiKey = process.env.REACT_APP_GROQ_API_KEY;
        if (!apiKey) {
            throw new Error("REACT_APP_GROQ_API_KEY is not defined in .env");
        }

        const response = await axios.get('https://api.groq.com/openai/v1/models', {
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            }
        });

        fs.writeFileSync('groq_models.json', JSON.stringify(response.data, null, 2));
        console.log("Models saved to groq_models.json");
    } catch (error) {
        console.error("Error fetching models:", error.message);
    }
}

fetchModels();
