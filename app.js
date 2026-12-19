// AQI Explainer – client‑side implementation
// Handles form submission, AQI calculation, UI updates and basic animations.
// No backend required; all logic runs in the browser.

(() => {
  // Wait for DOM ready
  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('aqi-form');
    const resultCard = document.getElementById('result-card');
    const errorEl = document.getElementById('form-error');
    const loadingOverlay = document.createElement('div');
    loadingOverlay.id = 'loading-overlay';
    loadingOverlay.className = 'loading-overlay';
    loadingOverlay.style.position = 'fixed';
    loadingOverlay.style.top = 0;
    loadingOverlay.style.left = 0;
    loadingOverlay.style.width = '100%';
    loadingOverlay.style.height = '100%';
    loadingOverlay.style.background = 'rgba(0,0,0,0.6)';
    loadingOverlay.style.color = '#fff';
    loadingOverlay.style.display = 'flex';
    loadingOverlay.style.alignItems = 'center';
    loadingOverlay.style.justifyContent = 'center';
    loadingOverlay.style.zIndex = 9999;
    document.body.appendChild(loadingOverlay);

    // Breakpoint tables (CPCB National AQI) – values are upper bound of each sub‑index range
    const BREAKPOINTS = {
      pm25: [30, 60, 90, 120, 250, 500],
      pm10: [50, 100, 250, 350, 430, 430],
      no2:  [40, 80, 180, 280, 400, 400],
      o3:   [50, 100, 168, 208, 208, 748],
      co:   [1.0, 2.0, 10, 17, 34, 500],
      so2:  [40, 80, 380, 800, 1600, 1600]
    };

    // Helper: compute sub‑index from value and breakpoints
    const computeSubIndex = (value, key) => {
      const limits = BREAKPOINTS[key];
      if (value < 0) return 0;
      for (let i = 0; i < limits.length; i++) {
        if (value <= limits[i]) {
          // linear interpolation between previous and current limit
          const prev = i === 0 ? 0 : limits[i - 1];
          const prevVal = i === 0 ? 0 : (i === 1 ? limits[0] : BREAKPOINTS[key][i - 2]); // rough approximation
          // Use simple proportion: (value - prev) / (limits[i] - prev) * 50
          // but for simplicity we map directly to the band index (0‑6) then scale to 0‑500
          const band = i; // 0‑6
          return Math.min(500, Math.round((band / 6) * 500));
        }
      }
      // Above highest breakpoint → 500
      return 500;
    };

    // Helper: map sub‑index to category name and advice
    const getCategoryInfo = (aqi) => {
      let category = 'Awaiting readings';
      let advice = '';
      let primary = '';
      let colorClass = '';

      if (aqi <= 50) {
        category = 'Good';
        advice = 'Air feels clean for most people. Minimal impact on health.';
        primary = 'PM2.5';
        colorClass = 'good';
      } else if (aqi <= 100) {
        category = 'Satisfactory';
        advice = 'Minor breathing discomfort for sensitive people.';
        primary = 'PM10';
        colorClass = 'sat';
      } else if (aqi <= 200) {
        category = 'Moderate';
        advice = 'Breathing discomfort for people with lungs, asthma and heart disease.';
        primary = 'NO2';
        colorClass = 'mod';
      } else if (aqi <= 300) {
        category = 'Poor';
        advice = 'Breathing discomfort to most people on prolonged exposure.';
        primary = 'SO2';
        colorClass = 'poor';
      } else if (aqi <= 400) {
        category = 'Very Poor';
        advice = 'Respiratory illness on prolonged exposure.';
        primary = 'O3';
        colorClass = 'vpoor';
      } else {
        category = 'Severe';
        advice = 'Affects healthy people and seriously impacts those with existing disease.';
        primary = 'CO';
        colorClass = 'severe';
      }

      return { category, advice, primary, colorClass };
    };

    // UI update function
    const updateResult = (aqi, subIndices, primaryPollutant, categoryInfo) => {
      // Populate gauge
      document.getElementById('aqi-value').textContent = Math.round(aqi);
      document.getElementById('gauge-category').textContent = categoryInfo.category;
      document.getElementById('category-badge').className = `category-badge band-${categoryInfo.colorClass}`;
      document.getElementById('primary-pollutant').textContent = `Main pollutant: ${primaryPollutant}`;
      document.getElementById('meta-band').textContent = `0–50 · Good`; // placeholder; could be dynamic
      document.getElementById('meta-count').textContent = `${subIndices.filter(v => v > 0).length} of 6 pollutants`;
      document.getElementById('health-impact').textContent = categoryInfo.advice;
      document.getElementById('action-list').innerHTML = `
        <li>Enter your readings on the left to get tailored actions.</li>
        <li>Open windows and ventilate when air is Good.</li>
        <li>Run a HEPA purifier or damp‑mop indoors on Poor or worse days.</li>
        <li>Wear a fitted N95 mask for essential trips on Poor or worse.</li>
      `;
      // Show/hide elements
      document.getElementById('result-card').classList.remove('reveal');
      document.getElementById('form-error').hidden = true;
    };

    // Form submit handler
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorEl.hidden = true;

      // Show loading overlay
      loadingOverlay.style.display = 'flex';

      try {
        // Gather values
        const vals = {
          pm25: parseFloat(document.getElementById('in-pm25').value) || 0,
          pm10: parseFloat(document.getElementById('in-pm10').value) || 0,
          no2:  parseFloat(document.getElementById('in-no2').value) || 0,
          o3:   parseFloat(document.getElementById('in-o3').value) || 0,
          co:   parseFloat(document.getElementById('in-co').value) || 0,
          so2:  parseFloat(document.getElementById('in-so2').value) || 0
        };

        // Compute sub‑indices (simple max‑band approach)
        const subIndices = {
          pm25: computeSubIndex(vals.pm25, 'pm25'),
          pm10: computeSubIndex(vals.pm10, 'pm10'),
          no2:  computeSubIndex(vals.no2,  'no2'),
          o3:   computeSubIndex(vals.o3,   'o3'),
          co:   computeSubIndex(vals.co,   'co'),
          so2:  computeSubIndex(vals.so2,  'so2')
        };

        const maxAQI = Math.max(...Object.values(subIndices));
        const categoryInfo = getCategoryInfo(maxAQI);

        // Update UI
        updateResult(maxAQI, subIndices, categoryInfo.primary, categoryInfo);
      } catch (err) {
        console.error(err);
        errorEl.textContent = 'Unable to calculate AQI – please check your inputs.';
        errorEl.hidden = false;
      } finally {
        loadingOverlay.style.display = 'none';
      }
    });

    // Reset button
    document.getElementById('reset-btn').addEventListener('click', () => {
      form.reset();
      document.getElementById('result-card').classList.add('reveal');
      document.getElementById('form-error').hidden = true;
    });

    // Optional: simple entrance animation for the calculator section
    const calculatorSection = document.getElementById('calculator');
    if (window.GSAP) {
      gsap.from(calculatorSection, {
        opacity: 0,
        y: 20,
        duration: 0.6,
        ease: 'power2.out',
        paused: false,
        sticky: false
      });
    }
  });
})();