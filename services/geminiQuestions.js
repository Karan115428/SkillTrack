/**
 * SkillTrack — Real-Time Question Generator using Google Gemini API
 * Generates 10 fresh, difficulty-calibrated MCQs per profile & topic.
 * Automatically returns null if GEMINI_API_KEY is missing or API fails,
 * allowing seamless fallback to the curated local bank in questions.js.
 */

const { QUESTION_BANKS } = require('../questions');

const VALID_DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];

async function generateQuestionsWithGemini(profileSlug, difficulty = 'Intermediate') {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim()) {
        return null;
    }

    const bank = QUESTION_BANKS[profileSlug];
    if (!bank) {
        return null;
    }

    const level = VALID_DIFFICULTIES.includes(difficulty) ? difficulty : 'Intermediate';
    const topics = [...new Set(bank.questions.map(q => q.topic))];

    const prompt = `Generate exactly 10 unique, practical multiple-choice technical interview questions for a "${bank.title}" role at "${level}" difficulty level.

Distribute the 10 questions evenly (2 per topic) across these exact 5 topics:
${topics.map((t, i) => `${i + 1}. ${t}`).join('\n')}

Return ONLY a valid JSON array of 10 objects with this exact schema:
[
  {
    "topic": "one of the 5 exact topic names above",
    "question": "clear, unambiguous technical question",
    "codeSnippet": null or "short code snippet string if relevant",
    "options": ["option A", "option B", "option C", "option D"],
    "correct": 0,
    "explanation": "concise 1-2 sentence explanation of why the correct option is right"
  }
]

Rules:
- "options" must have exactly 4 distinct strings.
- "correct" must be an integer 0, 1, 2, or 3.
- Do not include markdown fences or extra text outside the JSON array.`;

    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: controller.signal,
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: 0.85,
                        responseMimeType: 'application/json'
                    }
                })
            }
        );

        clearTimeout(timeout);

        if (!response.ok) {
            console.warn(`Gemini API returned ${response.status}; falling back to curated bank.`);
            return null;
        }

        const payload = await response.json();
        const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) {
            return null;
        }

        const parsed = JSON.parse(rawText);
        if (!Array.isArray(parsed) || parsed.length !== 10) {
            return null;
        }

        const validated = parsed.map((q, idx) => {
            if (
                !q ||
                typeof q.question !== 'string' ||
                !Array.isArray(q.options) ||
                q.options.length !== 4 ||
                typeof q.correct !== 'number' ||
                q.correct < 0 ||
                q.correct > 3
            ) {
                throw new Error(`Invalid question shape at index ${idx}`);
            }

            return {
                id: `ai-${profileSlug}-${Date.now()}-${idx + 1}`,
                topic: topics.includes(q.topic) ? q.topic : topics[idx % topics.length],
                question: q.question.trim(),
                codeSnippet: typeof q.codeSnippet === 'string' && q.codeSnippet.trim() ? q.codeSnippet : null,
                options: q.options.map(o => String(o)),
                correct: q.correct,
                explanation: typeof q.explanation === 'string' ? q.explanation.trim() : 'Review the core concept for this topic.'
            };
        });

        return {
            profileSlug,
            title: bank.title,
            timeLimitMinutes: bank.timeLimitMinutes || 15,
            difficulty: level,
            questions: validated
        };
    } catch (err) {
        console.warn('Gemini question generation fallback:', err.message);
        return null;
    }
}

module.exports = { generateQuestionsWithGemini, VALID_DIFFICULTIES };
