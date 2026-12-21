/**
 * GA.LAB — Generative Algorithms Portfolio & Oral Defense Station
 * Course: Generative Algorithms | Professor: Zhan Amangeldiyev
 * Author: Angsar Shaumen (AAI-2501M, AITU)
 */

// ─── 1. NEURAL BACKGROUND CANVAS ANIMATION ────────────────────────────────────
(function initCanvas() {
  const canvas = document.getElementById('neuralCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  const nodes = Array.from({ length: 42 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.38,
    vy: (Math.random() - 0.5) * 0.38,
    radius: Math.random() * 2 + 1.2
  }));

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(79, 141, 255, 0.45)';
    ctx.strokeStyle = 'rgba(79, 141, 255, 0.08)';
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      a.x += a.vx;
      a.y += a.vy;
      if (a.x < 0 || a.x > width) a.vx *= -1;
      if (a.y < 0 || a.y > height) a.vy *= -1;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
      ctx.fill();
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < 130) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
})();

// ─── 2. SPA ROUTER ────────────────────────────────────────────────────────────
const ROUTES = ['overview', 'lab1', 'practical1', 'playground', 'defense', 'roadmap'];

function renderMath() {
  if (window.renderMathInElement) {
    renderMathInElement(document.body, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false }
      ],
      throwOnError: false
    });
  }
}

function handleRoute() {
  const parts = window.location.hash.replace('#/', '').split('/');
  const hash = parts[0] || 'overview';
  const subpath = parts[1];
  const targetRoute = ROUTES.includes(hash) ? hash : 'overview';

  document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
  const activePanel = document.getElementById('view-' + targetRoute);
  if (activePanel) activePanel.classList.add('active');

  document.querySelectorAll('#mainNav .nav-item, #mobileDrawer .drawer-link').forEach(link => {
    const route = link.getAttribute('data-route') || (link.getAttribute('href') || '').replace('#/', '');
    link.classList.toggle('active', route === targetRoute);
  });

  if (subpath && activePanel) {
    const subBtn = activePanel.querySelector(`.subtab-btn[data-target="${targetRoute}-${subpath}"], .subtab-btn[data-target="p1-${subpath}"], .subtab-btn[data-target="${subpath}"]`);
    if (subBtn) subBtn.click();
  }

  const drawer = document.getElementById('mobileDrawer');
  if (drawer) drawer.classList.remove('open');

  renderMath();
  if (window.Prism) Prism.highlightAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

window.addEventListener('hashchange', handleRoute);
window.addEventListener('DOMContentLoaded', () => {
  const dashCount = document.getElementById('dashMasteryCount');
  if (dashCount) {
    try {
      const done = JSON.parse(localStorage.getItem('ga_completed_topics') || '[]');
      dashCount.textContent = `${done.length} / 12`;
    } catch (_) {}
  }
  handleRoute();
  initCharts();
  initStoryExplorer();
  initPlayground();
  initSoftmaxVisualizer();
  initDefenseStation();
  initAudioControls();
});

// ─── 3. SUBTAB NAVIGATION & MOBILE DRAWER ─────────────────────────────────────
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.subtab-btn');
  if (!btn) return;
  const targetId = btn.getAttribute('data-target');
  const parentModule = btn.closest('.view-panel');
  if (!parentModule) return;

  parentModule.querySelectorAll('.subtab-btn').forEach(b => b.classList.remove('active'));
  parentModule.querySelectorAll('.subtab-content').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');

  const targetContent = document.getElementById(targetId);
  if (targetContent) targetContent.classList.add('active');
  renderMath();
});

const mobileBtn = document.getElementById('mobileMenuBtn');
const mobileDrawer = document.getElementById('mobileDrawer');
const drawerClose = document.getElementById('drawerCloseBtn');
if (mobileBtn && mobileDrawer) mobileBtn.addEventListener('click', () => mobileDrawer.classList.toggle('open'));
if (drawerClose && mobileDrawer) drawerClose.addEventListener('click', () => mobileDrawer.classList.remove('open'));

// ─── 4. CHART.JS VISUALIZATIONS ───────────────────────────────────────────────
function initCharts() {
  if (!window.Chart) return;
  Chart.defaults.color = '#94a3b8';
  Chart.defaults.borderColor = 'rgba(255,255,255,0.08)';

  // Lab 1: Order vs Quality/Memorization
  const lab1Ctx = document.getElementById('lab1OrderChart');
  if (lab1Ctx) {
    new Chart(lab1Ctx, {
      type: 'line',
      data: {
        labels: ['n=2', 'n=3', 'n=4', 'n=5', 'n=6', 'n=7', 'n=8'],
        datasets: [
          {
            label: 'valid (Spelling)',
            data: [0.428, 0.718, 0.900, 0.973, 0.995, 0.996, 0.998],
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
            tension: 0.35,
            fill: false
          },
          {
            label: 'novelty3 (Generalization)',
            data: [0.996, 0.984, 0.962, 0.947, 0.842, 0.682, 0.457],
            borderColor: '#00f2fe',
            backgroundColor: 'rgba(0, 242, 254, 0.12)',
            tension: 0.35,
            fill: false
          },
          {
            label: 'copy_rate (Memorization)',
            data: [0.000, 0.003, 0.020, 0.030, 0.117, 0.158, 0.379],
            borderColor: '#f59e0b',
            backgroundColor: 'rgba(245, 158, 11, 0.12)',
            tension: 0.35,
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } },
        scales: { y: { min: 0, max: 1.05 } }
      }
    });
  }

  // Practical 1: Distinct-2 vs Repeated Bigrams
  const p1QualCtx = document.getElementById('p1QualityChart');
  if (p1QualCtx) {
    new Chart(p1QualCtx, {
      type: 'bar',
      data: {
        labels: ['GRU', 'TinyStories', 'TS/Improved', 'SmolLM2-360M', 'Qwen3-0.6B'],
        datasets: [
          {
            label: 'Distinct-2 (Higher = Better)',
            data: [0.544, 0.697, 0.787, 0.705, 0.681],
            backgroundColor: ['#64748b', '#3b82f6', '#10b981', '#f59e0b', '#a855f7'],
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { min: 0.4, max: 0.85 } }
      }
    });
  }

  // Practical 1: P90 Latency & Peak RSS
  const p1PerfCtx = document.getElementById('p1PerfChart');
  if (p1PerfCtx) {
    new Chart(p1PerfCtx, {
      type: 'bar',
      data: {
        labels: ['GRU', 'TinyStories', 'TS/Improved', 'SmolLM2-360M', 'Qwen3-0.6B'],
        datasets: [
          {
            label: 'P90 Latency (s)',
            data: [0.41, 4.93, 10.31, 23.21, 15.39],
            backgroundColor: 'rgba(0, 242, 254, 0.75)',
            borderRadius: 6,
            yAxisID: 'y'
          },
          {
            label: 'Peak RSS (GiB)',
            data: [0.44, 0.87, 0.87, 2.53, 4.74],
            backgroundColor: 'rgba(139, 92, 246, 0.75)',
            borderRadius: 6,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } },
        scales: {
          y: { type: 'linear', position: 'left', title: { display: true, text: 'Seconds' } },
          y1: { type: 'linear', position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'GiB RSS' } }
        }
      }
    });
  }
}

// ─── 5. QUALITATIVE STORY EXPLORER (VERIFIED HUMAN REVIEW DATA) ───────────────
const P1_REVIEWS = {
  context_00_long: [
    {
      sys: 'chosen (SmolLM2-360M)',
      scores: { fc: 2, coh: 1, prog: 2, lang: 2 },
      quote: '"knock first... The door opened to reveal a woman with long dark hair."',
      note: 'Iris knocks rather than unlocking the door, respecting that she gave the only silver key to Noah.'
    },
    {
      sys: 'tinystories (baseline)',
      scores: { fc: 0, coh: 0, prog: 1, lang: 2 },
      quote: '"she unlocked the door and stepped inside. She couldn\'t believe how small she had become."',
      note: 'Directly contradicts the missing key constraint and shifts into an unexplained shrinking fantasy.'
    },
    {
      sys: 'tinystories/improved',
      scores: { fc: 0, coh: 0, prog: 1, lang: 2 },
      quote: '"took out the same white paper key... went right past her aunt\'s desk"',
      note: 'Invents a physically nonsensical "white paper key" despite high lexical diversity.'
    },
    {
      sys: 'qwen (Qwen3-0.6B)',
      scores: { fc: 0, coh: 1, prog: 1, lang: 2 },
      quote: '"take the key in her pocket... found her mother\'s room full of keys."',
      note: 'Contradicts the opening constraint by pulling a key from her pocket.'
    },
    {
      sys: 'gru (baseline)',
      scores: { fc: 1, coh: 1, prog: 1, lang: 2 },
      quote: '"give her a surprise for the family."',
      note: 'Too brief and vague to confirm or contradict the key constraint.'
    }
  ],
  names_00_changed: [
    {
      sys: 'chosen (SmolLM2-360M)',
      scores: { fc: 2, coh: 2, prog: 2, lang: 2 },
      quote: '"Zavri stood in the middle of the road... His hair was soaking wet and his shoes were also sopping wet."',
      note: 'Perfect 8/8 rubric score: preserves unusual name Zavri and red notebook in the storm.'
    },
    {
      sys: 'tinystories/improved',
      scores: { fc: 2, coh: 2, prog: 2, lang: 2 },
      quote: '"was relieved but he still wanted to borrow his notebook for a little longer than usual."',
      note: 'Perfect 8/8 rubric score: smooth single-sentence continuation.'
    },
    {
      sys: 'tinystories (baseline)',
      scores: { fc: 2, coh: 2, prog: 2, lang: 2 },
      quote: '"was relieved that he had gone out in the rain and found a new notebook."',
      note: 'Consistent and grammatical continuation.'
    },
    {
      sys: 'qwen (Qwen3-0.6B)',
      scores: { fc: 0, coh: 0, prog: 0, lang: 1 },
      quote: '"What is the correct answer? A) A B) B C) D D) E"',
      note: 'Breaks out of story mode into a multiple-choice quiz prompt.'
    },
    {
      sys: 'gru (baseline)',
      scores: { fc: 0, coh: 0, prog: 1, lang: 1 },
      quote: '"mom asked Daddy... When they arrived at the airport, they looked over."',
      note: 'Drops Zavri and Kelm completely, reverting to generic TinyStories characters.'
    }
  ],
  ordinary_00: [
    {
      sys: 'chosen (SmolLM2-360M)',
      scores: { fc: 2, coh: 2, prog: 2, lang: 2 },
      quote: '"Ben looked at her as if she were crazy. \'Why did you take my key?\' he asked."',
      note: 'Perfect 8/8 score: natural sibling dialogue centered on the missing key.'
    },
    {
      sys: 'tinystories (baseline)',
      scores: { fc: 0, coh: 1, prog: 2, lang: 1 },
      quote: '"him shout, \'Leah, NO Tah!\'... never to touch the jewelry again."',
      note: 'Swaps the missing red key for "jewelry" and includes a garbled exclamation.'
    },
    {
      sys: 'tinystories/improved',
      scores: { fc: 0, coh: 0, prog: 1, lang: 2 },
      quote: '"him shout \'Banana! Banana!\'... save their beloved bananas."',
      note: 'Fluent prose, but completely drifts off-topic from the missing key to saving bananas.'
    },
    {
      sys: 'qwen (Qwen3-0.6B)',
      scores: { fc: 1, coh: 0, prog: 0, lang: 1 },
      quote: '"How did this happen? A. She dropped it on the ground..."',
      note: 'Switches mid-continuation into multiple-choice quiz options.'
    },
    {
      sys: 'gru (baseline)',
      scores: { fc: 0, coh: 0, prog: 1, lang: 0 },
      quote: '"The owl asked the mouse... some of her Dad in the bowl."',
      note: 'Surreal TinyStories trope collapse with severe grammatical errors.'
    }
  ]
};

const P1_PREFIXES = {
  context_00_long: "In the morning, Iris gave the only silver key to her brother Noah. The key opened their aunt's workshop, and Iris did not keep a copy. On the way to the workshop, Iris walked through the market. Stalls stood beneath striped cloth roofs, and the pavement was damp from an early shower. A man was arranging empty baskets beside a wooden bench. Across the square, a musician was putting away a folded chair. Iris paused to let a cart pass, then followed the road beside the river. She watched a leaf turn slowly on the water and counted the arches of the stone bridge. At the far end of the road she passed a quiet bakery and a row of closed windows. The sky was becoming brighter. A breeze moved the branches above the wall, and somewhere a bell rang. Iris continued around the corner toward her aunt's building. Iris reached the locked workshop and remembered that she needed to get inside. She decided to",
  names_00_changed: "Zavri carried a red notebook, and Kelm carried a blue umbrella. They had agreed to return the notebook to the teacher before lunch. When the rain began, Zavri",
  ordinary_00: "Leah placed a red key on the kitchen table before going upstairs. Her brother Ben was still in the garden. When Leah came down, the key was gone and she heard"
};

function initStoryExplorer() {
  const select = document.getElementById('p1PromptSelect');
  const grid = document.getElementById('p1StoryGrid');
  const prefixBox = document.getElementById('p1PrefixBox');
  if (!select || !grid) return;

  function render() {
    const items = P1_REVIEWS[select.value] || [];
    if (prefixBox) {
      prefixBox.innerHTML = `<strong style="color: var(--cyan);">Opening Prompt (${select.value}):</strong> <span style="color: var(--text-primary);">"${P1_PREFIXES[select.value]}"</span>`;
    }
    grid.innerHTML = items.map(item => `
      <div class="ga-story-card">
        <div style="font-weight: 700; color: var(--text-primary); margin-bottom: 0.35rem;">${item.sys}</div>
        <div class="ga-rubric-row">
          <span class="ga-rubric-pill score-${item.scores.fc}">FC: ${item.scores.fc}/2</span>
          <span class="ga-rubric-pill score-${item.scores.coh}">Coh: ${item.scores.coh}/2</span>
          <span class="ga-rubric-pill score-${item.scores.prog}">Prog: ${item.scores.prog}/2</span>
          <span class="ga-rubric-pill score-${item.scores.lang}">Lang: ${item.scores.lang}/2</span>
        </div>
        <p style="font-family: var(--font-mono); font-size: 0.8rem; color: var(--cyan); margin: 0.6rem 0;">${item.quote}</p>
        <p style="font-size: 0.85rem; color: var(--text-secondary); margin: 0;">${item.note}</p>
      </div>
    `).join('');
  }

  select.addEventListener('change', render);
  render();
}

// ─── 6. INTERACTIVE N-GRAM PLAYGROUND ─────────────────────────────────────────
const MINI_CORPUS = `
To be, or not to be, that is the question:
Whether 'tis nobler in the mind to suffer
The slings and arrows of outrageous fortune,
Or to take arms against a sea of troubles
And by opposing end them. To die: to sleep;
No more; and by a sleep to say we end
The heart-ache and the thousand natural shocks
That flesh is heir to, 'tis a consummation
Devoutly to be wish'd. To die, to sleep;
To sleep: perchance to dream: ay, there's the rub;
Friends, Romans, countrymen, lend me your ears;
I come to bury Caesar, not to praise him.
The evil that men do lives after them;
The good is oft interred with their bones;
Once upon a time, Iris walked to the locked workshop.
She gave the only silver key to her brother Noah.
Zavri carried a red notebook through the storm.
Leah placed a red key on the kitchen table, but the key was gone.
`.trim();

function buildNgramModel(text, order) {
  const table = {};
  for (let i = 0; i < text.length - order; i++) {
    const ctx = text.slice(i, i + order);
    const next = text[i + order];
    if (!table[ctx]) table[ctx] = {};
    table[ctx][next] = (table[ctx][next] || 0) + 1;
  }
  return table;
}

function sampleWithTemp(counts, temp) {
  const entries = Object.entries(counts);
  if (!entries.length) return ' ';
  const maxLog = Math.max(...entries.map(([, c]) => Math.log(c)));
  const weights = entries.map(([, c]) => Math.exp((Math.log(c) - maxLog) / Math.max(temp, 0.05)));
  const sum = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * sum;
  for (let i = 0; i < entries.length; i++) {
    r -= weights[i];
    if (r <= 0) return entries[i][0];
  }
  return entries[0][0];
}

function initPlayground() {
  const orderSlider = document.getElementById('pgOrderSlider');
  const tempSlider = document.getElementById('pgTempSlider');
  const orderVal = document.getElementById('pgOrderVal');
  const tempVal = document.getElementById('pgTempVal');
  const promptInput = document.getElementById('pgPromptInput');
  const genBtn = document.getElementById('pgGenerateBtn');
  const greedyBtn = document.getElementById('pgGreedyBtn');
  const copyBtn = document.getElementById('pgCopyBtn');
  const outEl = document.getElementById('pgOutput');
  const d2El = document.getElementById('pgDistinct2');
  const repEl = document.getElementById('pgRepetition');
  const wlEl = document.getElementById('pgWordLen');

  if (!orderSlider || !genBtn) return;

  orderSlider.addEventListener('input', () => (orderVal.textContent = orderSlider.value));
  tempSlider.addEventListener('input', () => (tempVal.textContent = Number(tempSlider.value).toFixed(1)));

  function runGeneration(overrideTemp = null) {
    const order = parseInt(orderSlider.value, 10);
    const temp = overrideTemp !== null ? overrideTemp : parseFloat(tempSlider.value);
    if (overrideTemp !== null) {
      tempSlider.value = overrideTemp;
      tempVal.textContent = overrideTemp.toFixed(1);
    }

    const model = buildNgramModel(MINI_CORPUS, order);
    let seed = promptInput.value || 'To be, ';
    let text = seed;

    for (let i = 0; i < 260; i++) {
      let ctx = text.slice(-order);
      let counts = model[ctx];
      if (!counts) {
        const keys = Object.keys(model);
        ctx = keys[Math.floor(Math.random() * keys.length)];
        counts = model[ctx];
      }
      text += sampleWithTemp(counts, temp);
    }

    const generatedOnly = text.slice(seed.length);
    outEl.innerHTML = `<span class="ga-prompt-highlight">${seed.replace(/</g, '&lt;')}</span>${generatedOnly.replace(/</g, '&lt;')}`;

    const words = text.trim().split(/\s+/).filter(Boolean);
    const bigrams = [];
    for (let i = 0; i < words.length - 1; i++) bigrams.push(`${words[i]} ${words[i + 1]}`);
    const uniqueBigrams = new Set(bigrams);
    const d2 = bigrams.length ? (uniqueBigrams.size / bigrams.length).toFixed(3) : '1.000';
    const rep = bigrams.length ? (1 - uniqueBigrams.size / bigrams.length).toFixed(3) : '0.000';
    const avgLen = words.length ? (words.reduce((s, w) => s + w.length, 0) / words.length).toFixed(2) : '0.00';

    d2El.textContent = d2;
    repEl.textContent = rep;
    wlEl.textContent = avgLen;
  }

  genBtn.addEventListener('click', () => runGeneration(null));
  greedyBtn.addEventListener('click', () => runGeneration(0.1));
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(outEl.textContent || '').then(() => {
        const orig = copyBtn.textContent;
        copyBtn.textContent = '✓ Copied!';
        setTimeout(() => (copyBtn.textContent = orig), 1500);
      });
    });
  }
  runGeneration(null);
}

// ─── 7. SOFTMAX TEMPERATURE VISUALIZER ────────────────────────────────────────
function initSoftmaxVisualizer() {
  const slider = document.getElementById('smTempSlider');
  const valEl = document.getElementById('smTempVal');
  const container = document.getElementById('smBarsContainer');
  if (!slider || !container) return;

  const logits = [
    { token: '"key"', z: 4.2 },
    { token: '"door"', z: 3.1 },
    { token: '"notebook"', z: 2.3 },
    { token: '"garden"', z: 1.4 },
    { token: '"banana"', z: 0.2 }
  ];

  function update() {
    const T = parseFloat(slider.value);
    valEl.textContent = T.toFixed(2);
    const exps = logits.map(item => Math.exp(item.z / T));
    const sum = exps.reduce((a, b) => a + b, 0);

    container.innerHTML = logits.map((item, idx) => {
      const pct = ((exps[idx] / sum) * 100).toFixed(1);
      return `
        <div class="ga-softmax-row">
          <span>${item.token}</span>
          <div class="ga-softmax-track">
            <div class="ga-softmax-fill" style="width: ${pct}%;"></div>
          </div>
          <span style="text-align: right;">${pct}%</span>
        </div>
      `;
    }).join('');
  }

  slider.addEventListener('input', update);
  update();
}

// ─── 8. ORAL DEFENSE STATION ──────────────────────────────────────────────────
const DEFENSE_QA = [
  {
    q: 'Lab 1: Why did ORDER = 5, TEMP = 3.0 win the 81-configuration grid search (SCORE = 0.920)?',
    a: 'Order 5 is long enough to capture English character-level morphology and word boundaries (valid = 0.958), whereas higher orders (n >= 6) memorize Shakespeare verbatim (copy_rate crosses 0.117 at n=6, novelty3 drops to 0.457 at n=8). Pairing n=5 with high temperature T=3.0 flattens sharp conditional peaks, maximizing bigram diversity (distinct2 = 0.998) and novelty (novelty3 = 0.962).'
  },
  {
    q: 'Lab 1: Why does a word-level unigram model (n=1) score 0.870 despite having zero coherence?',
    a: 'Surface lexical metrics reward dictionary-valid words (valid = 1.0) and non-repeating bigrams (distinct2, novelty3). Because word unigrams sample real vocabulary words independently, they never plagiarize 3-word phrases and rarely repeat bigrams—proving that automated surface metrics cannot measure semantic coherence.'
  },
  {
    q: 'Practical 1: How does tinystories/improved cut repeated bigrams 6.3x within the 256-token budget?',
    a: 'Instead of generating one 96-token continuation, tinystories/improved samples 3 independent 84-token candidates (total <= 252 tokens, strictly within the 256-token budget) using temperature=0.8, top_p=0.92, and repetition_penalty=1.18, then reranks them on opening named-entity retention, bigram diversity, clean sentence termination, and minimal opening trigram copying. This drops repeated bigrams from 0.0319 to 0.0051 and raises distinct_2 from 0.697 to 0.787.'
  },
  {
    q: 'Practical 1: Why do you recommend SmolLM2-360M for Editors, even though Qwen3-0.6B has more parameters?',
    a: 'Under the 4-thread CPU contract, Qwen3-0.6B consumes 4,855.3 MiB RSS, runs at ~1.7 tok/s (requiring a 36-token cap to avoid >30s timeouts), and frequently breaks narrative framing into multiple-choice quiz questions. SmolLM2-360M runs comfortably in 2,585.9 MiB RSS, generates 71.0 mean words, preserves rare names like Zavri, and respects physical scene constraints like Iris knocking instead of unlocking the door.'
  },
  {
    q: 'Practical 1: Where does story_continuity_rules_v1 succeed and where does it fail compared to human evaluation?',
    a: 'It executes in <1 ms/text with zero memory overhead and passed all 3 controlled perturbation checks (name substitution, constraint contradiction, repetition loop), achieving 1.00 exact agreement on SmolLM2-360M progression/language_quality. However, it is too lenient on fluent off-topic drift (e.g., TinyStories/improved switching from a missing key to saving bananas) and missed a Qwen quiz format—while Prometheus-7B-v2.0 timed out at 94.5s on 4-thread CPU.'
  }
];

function initDefenseStation() {
  const list = document.getElementById('defenseQuestionsList');
  if (!list) return;
  list.innerHTML = DEFENSE_QA.map((item, idx) => `
    <div class="glass-card" style="margin-bottom: 1rem;">
      <div style="font-weight: 700; color: var(--cyan); margin-bottom: 0.5rem;">Q${idx + 1}. ${item.q}</div>
      <p class="card-p" style="margin-bottom: 0;">${item.a}</p>
    </div>
  `).join('');
}

// ─── 9. AUDIO WALKTHROUGH CONTROLS ────────────────────────────────────────────
function initAudioControls() {
  const audio = document.getElementById('p1WalkthroughAudio');
  const speedWrap = document.getElementById('p1SpeedBtns');
  if (!audio || !speedWrap) return;

  speedWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('.ga-speed-btn');
    if (!btn) return;
    const rate = parseFloat(btn.getAttribute('data-speed')) || 1;
    audio.playbackRate = rate;
    speedWrap.querySelectorAll('.ga-speed-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
}
