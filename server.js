const express = require('express');
const cors = require('cors');
const Groq = require('groq-sdk');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'CodeReview AI Backend running' });
});

app.post('/api/review', async (req, res) => {
  const { code, language } = req.body;

  if (!code || !language) {
    return res.status(400).json({ error: 'Code and language are required' });
  }

  const prompt = `You are an expert code reviewer. Analyze the following ${language} code and provide a structured review.

Return ONLY a valid JSON object with this exact structure:
{
  "summary": "2-3 sentence overall assessment",
  "score": <number 0-100>,
  "bugs": [
    {"line": <number or null>, "severity": "critical|high|medium|low", "title": "short title", "description": "explanation", "fix": "corrected code snippet"}
  ],
  "performance": [
    {"line": <number or null>, "impact": "high|medium|low", "title": "short title", "description": "explanation", "suggestion": "improved code snippet"}
  ],
  "metrics": {
    "bugs_found": <number>,
    "perf_issues": <number>,
    "security_issues": <number>,
    "maintainability": <number 0-100>
  }
}

Code to review:
\`\`\`${language}
${code}
\`\`\``;

  try {
    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }]
    });

    const text = completion.choices[0]?.message?.content || '';
    const clean = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);
    res.json(parsed);

  } catch (err) {
    console.error('Review error:', err);
    res.status(500).json({ error: 'Failed to generate review' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});