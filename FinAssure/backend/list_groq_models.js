const axios = require('axios');
require('dotenv').config(); // Load environment variables

async function listModels() {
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

        console.log(JSON.stringify(response.data.data, null, 2));
    } catch (error) {
        console.error("Error listing models:", error.message);
        if (error.response) console.error(error.response.data);
    }
}

listModels();
