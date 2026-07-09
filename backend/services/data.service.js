const { db, admin } = require('../config/firebaseAdmin');

/**
 * All functions here assume the caller has already authenticated the user
 * (via middleware/auth.middleware.js) and pass a trusted userId. Data lives
 * in per-user subcollections — users/{userId}/meals, .../waterLogs,
 * .../weightLogs — so a userId mismatch simply can't read/write another
 * user's documents, mirroring what the Postgres RLS policies used to do.
 * Never call these with a userId that hasn't been verified against a real
 * session.
 */

const FieldValue = admin.firestore.FieldValue;

function mealsRef(userId) {
  return db.collection('users').doc(userId).collection('meals');
}

function waterLogsRef(userId) {
  return db.collection('users').doc(userId).collection('waterLogs');
}

function weightLogsRef(userId) {
  return db.collection('users').doc(userId).collection('weightLogs');
}

function toMillis(value) {
  if (!value) return null;
  if (value instanceof Date) return value.getTime();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.getTime();
}

function docToJson(doc) {
  const data = doc.data();
  return {
    id: doc.id,
    ...data,
    eaten_at: data.eaten_at?.toDate ? data.eaten_at.toDate().toISOString() : data.eaten_at,
    created_at: data.created_at?.toDate ? data.created_at.toDate().toISOString() : data.created_at,
    logged_at: data.logged_at?.toDate ? data.logged_at.toDate().toISOString() : data.logged_at,
  };
}

async function saveMeal(userId, meal) {
  const now = FieldValue.serverTimestamp();
  const eatenAt = meal.eaten_at ? new Date(meal.eaten_at) : new Date();

  const docRef = await mealsRef(userId).add({
    ...meal,
    eaten_at: admin.firestore.Timestamp.fromDate(eatenAt),
    created_at: now,
  });
  const saved = await docRef.get();
  return docToJson(saved);
}

async function listMeals(userId, { from, to, search, limit = 50, offset = 0 } = {}) {
  let query = mealsRef(userId).orderBy('eaten_at', 'desc');

  if (from) query = query.where('eaten_at', '>=', admin.firestore.Timestamp.fromMillis(toMillis(from)));
  if (to) query = query.where('eaten_at', '<=', admin.firestore.Timestamp.fromMillis(toMillis(to)));

  const snapshot = await query.get();
  let rows = snapshot.docs.map(docToJson);

  // Firestore has no ILIKE equivalent; filter substring matches in memory.
  if (search) {
    const needle = String(search).toLowerCase();
    rows = rows.filter((row) => (row.food_name || '').toLowerCase().includes(needle));
  }

  const count = rows.length;
  const paged = rows.slice(offset, offset + limit);
  return { data: paged, count };
}

async function updateMeal(userId, mealId, patch) {
  const ref = mealsRef(userId).doc(mealId);
  const existing = await ref.get();
  if (!existing.exists) {
    throw Object.assign(new Error('Meal not found'), { status: 404 });
  }
  await ref.update(patch);
  const updated = await ref.get();
  return docToJson(updated);
}

async function deleteMeal(userId, mealId) {
  const ref = mealsRef(userId).doc(mealId);
  const existing = await ref.get();
  if (!existing.exists) {
    throw Object.assign(new Error('Meal not found'), { status: 404 });
  }
  await ref.delete();
}

async function logWater(userId, ml) {
  const docRef = await waterLogsRef(userId).add({
    ml,
    logged_at: FieldValue.serverTimestamp(),
  });
  const saved = await docRef.get();
  return docToJson(saved);
}

async function logWeight(userId, kg) {
  const docRef = await weightLogsRef(userId).add({
    kg,
    logged_at: FieldValue.serverTimestamp(),
  });
  const saved = await docRef.get();
  return docToJson(saved);
}

module.exports = {
  saveMeal,
  listMeals,
  updateMeal,
  deleteMeal,
  logWater,
  logWeight,
};
