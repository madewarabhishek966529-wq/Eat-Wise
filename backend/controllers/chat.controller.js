const { coachChat } = require('../services/opencode.service');
const dataService = require('../services/data.service');

async function chat(req, res, next) {
  try {
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'message is required' });
    }

    // Ground the coach in the user's last ~14 meals so advice is personalized.
    const { data: recentMeals } = await dataService.listMeals(req.user.id, { limit: 14 });

    const reply = await coachChat({
      message,
      history: Array.isArray(history) ? history : [],
      mealContext: recentMeals || [],
    });

    res.json({ reply });
  } catch (err) {
    next(err);
  }
}

module.exports = { chat };
