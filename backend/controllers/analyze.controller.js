const { analyzeFood } = require('../services/opencode.service');

async function analyze(req, res, next) {
  try {
    const { text } = req.body;
    const file = req.file; // provided by multer when an image is uploaded

    if (!text && !file) {
      return res.status(400).json({ error: 'Provide a food photo, a text description, or both.' });
    }

    const result = await analyzeFood({
      text: text || undefined,
      imageBase64: file ? file.buffer.toString('base64') : undefined,
      mimeType: file ? file.mimetype : undefined,
    });

    res.json({
      ...result,
      disclaimer:
        'Nutrition values are AI-generated estimates and should not be considered laboratory measurements.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { analyze };
