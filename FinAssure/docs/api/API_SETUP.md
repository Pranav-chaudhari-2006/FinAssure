# AI Receipt Scanning Setup

The current implementation uses a **mock behavior** to demonstrate the "Scan Receipt" feature without requiring a paid API key immediately. 

To enable **Real AI Receipt Scanning**, you should integrate a service like **OpenAI Vision API** or **Veryfi**.

## Option A: OpenAI Vision (Recommended)

1.  Get an OpenAI API Key from [platform.openai.com](https://platform.openai.com).
2.  Update `src/services/apiServices.js` in the `scanReceipt` function:

```javascript
  scanReceipt: async (file) => {
    // Convert file to base64
    const toBase64 = file => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
    
    const base64Image = await toBase64(file);

    const checkGPT = await axios.post('https://api.openai.com/v1/chat/completions', {
        model: "gpt-4-vision-preview",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: "Extract the merchant, date, total amount, and category from this receipt. Return JSON: { merchant, date (YYYY-MM-DD), amount, category, description }" },
              { type: "image_url", image_url: { url: base64Image } }
            ]
          }
        ],
        max_tokens: 300
    }, {
        headers: {
            'Authorization': `Bearer YOUR_OPENAI_API_KEY`,
            'Content-Type': 'application/json'
        }
    });

    const resultText = checkGPT.data.choices[0].message.content;
    // ... parse JSON from resultText
    return JSON.parse(resultText); // You might need to clean markdown code blocks
  }
```

## Option B: Tesseract.js (Client-side, Free)

1.  Install: `npm install tesseract.js`
2.  Usage:
```javascript
import Tesseract from 'tesseract.js';

// Inside scanReceipt
const { data: { text } } = await Tesseract.recognize(file, 'eng');
// Use Regex to find dates (e.g., \d{2}/\d{2}/\d{4}) and amounts (e.g., \$\d+\.\d{2})
```
