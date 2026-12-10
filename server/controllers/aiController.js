const callGemini = async (prompt) => {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey.startsWith('your_')) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    console.error(`⚠️ Gemini API ${response.status}:`, errBody);
    return null; // Gracefully use fallback instead of crashing
  }

  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
};
// @desc    Generate 4 catchy idea title suggestions
// @route   POST /api/ai/suggest-titles
exports.suggestTitles = async (req, res) => {
  try {
    const { description, category = 'General' } = req.body;
    if (!description || description.trim().length < 10) {
      return res.status(400).json({ message: 'Provide at least 10 characters of description' });
    }

    const aiText = await callGemini(
      `Suggest 4 short, catchy, innovative project titles (max 10 words each) for a student ${category} idea described as: "${description}". Return ONLY the 4 titles as a numbered list.`
    );

    if (!aiText) {
      // Fallback if GEMINI_API_KEY is not set in .env yet
      const keyword = description.trim().split(/\s+/).slice(0, 3).join(' ');
      return res.status(200).json({
        success: true,
        source: 'fallback',
        titles: [
          `Smart ${category}: ${keyword}`,
          `NextGen ${keyword} Platform`,
          `Open ${keyword} Assistant`,
          `Campus ${keyword} Hub`,
        ],
      });
    }

    const titles = aiText
      .split('\n')
      .map((line) => line.replace(/^\d+[\).\s-]+/, '').replace(/\*\*/g, '').trim())
      .filter(Boolean)
      .slice(0, 4);

    res.status(200).json({ success: true, source: 'gemini', titles });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Improve grammar and clarity of idea description
// @route   POST /api/ai/improve-grammar
exports.improveGrammar = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Text is required' });
    }

    const aiText = await callGemini(
      `Fix grammar, spelling, and clarity for the following student project description while keeping the original meaning and markdown formatting intact. Return ONLY the improved text:\n\n${text}`
    );

    if (!aiText) {
      const cleaned = text.trim().replace(/\s+/g, ' ');
      return res.status(200).json({
        success: true,
        source: 'fallback',
        improvedText: cleaned.charAt(0).toUpperCase() + cleaned.slice(1),
      });
    }

    res.status(200).json({ success: true, source: 'gemini', improvedText: aiText.trim() });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};