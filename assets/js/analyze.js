window.EatWisePageHandlesAuth = true;
(function () {
  let selectedFile = null;
  let lastAnalysis = null;

  const dropzone = document.getElementById('dropzone');
  const dropzoneCopy = document.getElementById('dropzone-copy');
  const previewImg = document.getElementById('preview-img');
  const fileInput = document.getElementById('file-input');
  const textInput = document.getElementById('text-input');
  const analyzeBtn = document.getElementById('analyze-btn');
  const errorEl = document.getElementById('analyze-error');
  const resultSlot = document.getElementById('result-slot');

  window.EatWiseAuth.requireSession();

  dropzone.addEventListener('click', () => fileInput.click());
  ['dragenter', 'dragover'].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    })
  );
  ['dragleave', 'drop'].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
    })
  );
  dropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer.files?.[0];
    if (file) setFile(file);
  });
  fileInput.addEventListener('change', () => {
    if (fileInput.files?.[0]) setFile(fileInput.files[0]);
  });

  function setFile(file) {
    selectedFile = file;
    const url = URL.createObjectURL(file);
    previewImg.src = url;
    previewImg.style.display = 'block';
    dropzoneCopy.style.display = 'none';
  }

  analyzeBtn.addEventListener('click', async () => {
    errorEl.textContent = '';
    const text = textInput.value.trim();

    if (!text && !selectedFile) {
      errorEl.textContent = 'Add a photo or a text description first.';
      return;
    }

    analyzeBtn.disabled = true;
    analyzeBtn.textContent = 'Analyzing…';

    try {
      const result = await window.EatWiseAPI.analyze({ text: text || undefined, file: selectedFile });
      lastAnalysis = result;
      renderResult(result);
    } catch (err) {
      errorEl.textContent = err.message || 'Analysis failed — try again.';
    } finally {
      analyzeBtn.disabled = false;
      analyzeBtn.textContent = 'Analyze';
    }
  });

  function renderResult(r) {
    const confidencePct = { high: '90%+', medium: '~70%', low: '<50%' }[r.confidence] || '—';
    resultSlot.innerHTML = `
      <div class="label-card" style="max-width: none;">
        <div class="eyebrow" style="margin-bottom: 4px;">Just analyzed</div>
        <div class="label-card__title">${escapeHtml(r.foodName || 'Unnamed meal')}</div>
        <div class="label-card__serving">
          <span>Serving size ${escapeHtml(r.servingSize || '—')}</span>
          <span>${escapeHtml(r.mealQuality || '')}</span>
        </div>
        <div class="label-card__cal">
          <span style="font-family: var(--mono); font-size: 13px;">Calories</span>
          <span class="label-card__cal-value">${numOr(r.calories)}</span>
        </div>
        <div class="label-card__row"><b>Total Fat</b><span>${numOr(r.fatG)}g</span></div>
        <div class="label-card__row"><b>Protein</b><span>${numOr(r.proteinG)}g</span></div>
        <div class="label-card__row"><b>Carbohydrates</b><span>${numOr(r.carbsG)}g</span></div>
        <div class="label-card__row indent"><span>Fiber</span><span>${numOr(r.fiberG)}g</span></div>
        <div class="label-card__row indent"><span>Sugar</span><span>${numOr(r.sugarG)}g</span></div>
        <div class="label-card__row"><b>Sodium</b><span>${numOr(r.sodiumMg)}mg</span></div>
        <div class="label-card__row"><b>Health Score</b><span>${numOr(r.healthScore)}/100</span></div>
        <div class="label-card__foot">
          ${escapeHtml(r.reasoning || '')} Confidence: ${r.confidence || 'unknown'} (${confidencePct}).
          ${r.allergens?.length ? `Possible allergens: ${escapeHtml(r.allergens.join(', '))}.` : ''}
        </div>
        <p style="font-size: 11px; color: var(--ink-soft); margin: 10px 0 0;">${escapeHtml(r.disclaimer || '')}</p>
        <div style="margin-top: 14px;">
          <button class="btn btn-yolk" id="save-meal-btn" style="width: 100%; justify-content: center;">Save to log</button>
        </div>
      </div>
    `;
    document.getElementById('save-meal-btn').addEventListener('click', saveMeal);
  }

  async function saveMeal() {
    if (!lastAnalysis) return;
    const btn = document.getElementById('save-meal-btn');
    btn.disabled = true;
    btn.textContent = 'Saving…';

    const r = lastAnalysis;
    const payload = {
      food_name: r.foodName,
      serving_size: r.servingSize,
      calories: r.calories,
      protein_g: r.proteinG,
      fat_g: r.fatG,
      carbs_g: r.carbsG,
      fiber_g: r.fiberG,
      sugar_g: r.sugarG,
      sodium_mg: r.sodiumMg,
      potassium_mg: r.potassiumMg,
      calcium_mg: r.calciumMg,
      iron_mg: r.ironMg,
      vitamin_a: r.vitaminA,
      vitamin_c: r.vitaminC,
      vitamin_d: r.vitaminD,
      vitamin_b12: r.vitaminB12,
      magnesium_mg: r.magnesiumMg,
      zinc_mg: r.zincMg,
      cholesterol_mg: r.cholesterolMg,
      glycemic_index: r.glycemicIndex,
      glycemic_load: r.glycemicLoad,
      health_score: r.healthScore,
      meal_quality: r.mealQuality,
      diet_type: r.dietType,
      allergens: r.allergens,
      hydration_score: r.hydrationScore,
      confidence: r.confidence,
      eaten_at: new Date().toISOString(),
    };

    try {
      await window.EatWiseAPI.saveMeal(payload);
      window.EatWiseToast('Saved to your log.');
      window.location.href = 'history.html';
    } catch (err) {
      window.EatWiseToast(err.message || 'Could not save meal.', 'error');
      btn.disabled = false;
      btn.textContent = 'Save to log';
    }
  }

  function numOr(v) {
    return v === undefined || v === null ? '—' : v;
  }
  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
})();
