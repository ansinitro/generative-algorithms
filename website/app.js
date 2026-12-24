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

function renderMath(target) {
  const el = target || document.body;
  if (window.renderMathInElement && el) {
    renderMathInElement(el, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false }
      ],
      ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option'],
      throwOnError: false
    });
  }
}

window.addEventListener('load', () => renderMath());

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
  initCodeSnippets();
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
  ],
  names_01_changed: [
    {
      sys: 'chosen (SmolLM2-360M)',
      scores: null,
      quote: '"Fenlo, who had been watching, made his move. He pushed the cart up the bank and away from the river..."',
      note: 'Preserves rare name Fenlo, the boat, the cart, and the rising river scene coherently.'
    },
    {
      sys: 'tinystories (baseline)',
      scores: null,
      quote: '"and the rockingWingula did a great job! ... thanked SebastianAPony ... masArtcan ... Teachere"',
      note: 'Unfamiliar names trigger severe BPE gibberish tokens instead of Fenlo and Tavrik.'
    },
    {
      sys: 'tinystories/improved',
      scores: null,
      quote: '"Suroscope was so impressed with Keithbur’s trusty imagination! He hugged Aaron printger goodbye..."',
      note: 'Reranking boosts lexical diversity, but still invents corrupted out-of-distribution names.'
    },
    {
      sys: 'qwen (Qwen3-0.6B)',
      scores: null,
      quote: '"fell into the well. What does this mean in terms of logic? Answer: ... **the promise was not fulfilled**"',
      note: 'Breaks story framing into a logic-quiz Q&A block.'
    },
    {
      sys: 'gru (baseline)',
      scores: null,
      quote: '"opened the door, and the birds were all sorts of different kinds of beautiful grass..."',
      note: 'Drops Fenlo/Tavrik and drifts into generic TinyStories nature tropes.'
    }
  ],
  context_02_long: [
    {
      sys: 'chosen (SmolLM2-360M)',
      scores: null,
      quote: '"goodbye to his grandmother, then climbed the ladder to the attic. He walked back to the basement..."',
      note: 'Honest failure case: slips on the distant physical constraint (injured Jon climbs the ladder!).'
    },
    {
      sys: 'qwen (Qwen3-0.6B)',
      scores: null,
      quote: '", "I can\'t climb up the ladder anymore." ... What is the answer to this question: What is the name..."',
      note: 'Remembers the injured-ankle constraint correctly, then immediately breaks into a quiz question.'
    },
    {
      sys: 'tinystories (baseline)',
      scores: null,
      quote: '", “Let’s go and find it!”"',
      note: 'Very short continuation; avoids explicit contradiction but adds minimal story progression.'
    },
    {
      sys: 'tinystories/improved',
      scores: null,
      quote: '"they should take it back outside but Ella insisted on bringing it home first."',
      note: 'Keeps cousin Ella in frame and avoids having Jon climb the ladder.'
    },
    {
      sys: 'gru (baseline)',
      scores: null,
      quote: '", " Look, the storm is broken. We should take turns if it\'s better than before...""',
      note: 'Vague dialogue ignoring the attic and injured ankle constraint.'
    }
  ]
};

const P1_PREFIXES = {
  context_00_long: "In the morning, Iris gave the only silver key to her brother Noah. The key opened their aunt's workshop, and Iris did not keep a copy. On the way to the workshop, Iris walked through the market. Stalls stood beneath striped cloth roofs, and the pavement was damp from an early shower. A man was arranging empty baskets beside a wooden bench. Across the square, a musician was putting away a folded chair. Iris paused to let a cart pass, then followed the road beside the river. She watched a leaf turn slowly on the water and counted the arches of the stone bridge. At the far end of the road she passed a quiet bakery and a row of closed windows. The sky was becoming brighter. A breeze moved the branches above the wall, and somewhere a bell rang. Iris continued around the corner toward her aunt's building. Iris reached the locked workshop and remembered that she needed to get inside. She decided to",
  names_00_changed: "Zavri carried a red notebook, and Kelm carried a blue umbrella. They had agreed to return the notebook to the teacher before lunch. When the rain began, Zavri",
  ordinary_00: "Leah placed a red key on the kitchen table before going upstairs. Her brother Ben was still in the garden. When Leah came down, the key was gone and she heard",
  names_01_changed: "Fenlo owned the little boat, while Tavrik owned the cart waiting on shore. Fenlo had promised Tavrik a ride across the river. As the water rose, Tavrik",
  context_02_long: "Jon's ankle was injured, so he could not climb the ladder. His cousin Ella was uninjured, and the ladder was the only way into the attic. The cousins had spent the morning sorting boxes in the hallway. Rain tapped against the glass, and an old clock clicked above the coat stand. They read faded labels, folded some empty paper, and made room near the wall. A neighbor called through the open front door to say hello. After a short conversation, the house became quiet again. Sunlight eventually reached the lower steps. Ella moved a small chair out of the passage while Jon sat down to rest. A floorboard creaked in another room. Outside, a bicycle rolled past the window and a dog barked once. The cousins looked over their list and realized that one box had not yet been found. They heard a soft noise in the attic and wanted to check the missing box. Jon said"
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
          ${item.scores ? `
            <span class="ga-rubric-pill score-${item.scores.fc}">FC: ${item.scores.fc}/2</span>
            <span class="ga-rubric-pill score-${item.scores.coh}">Coh: ${item.scores.coh}/2</span>
            <span class="ga-rubric-pill score-${item.scores.prog}">Prog: ${item.scores.prog}/2</span>
            <span class="ga-rubric-pill score-${item.scores.lang}">Lang: ${item.scores.lang}/2</span>
          ` : `<span class="ga-rubric-pill" style="color: var(--cyan); border-color: rgba(0,242,254,0.35);">Qualitative Stress Test (Seed 17)</span>`}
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

// ─── 8. ORAL DEFENSE STATION (EXPANDABLE Q&A) ────────────────────────────────
const DEFENSE_QA = [
  {
    tag: 'Practical 1 • Model Choice',
    q: 'Why did you choose HuggingFaceTB/SmolLM2-360M over TinyStories-33M and Qwen3-0.6B?',
    a: 'SmolLM2-360M (361.8M params, 724 MB safetensors, pinned hash f8027fd0eaeea54caa13c31d31b9fdc459c38b49, trust_remote_code=False) hits the CPU sweet spot: 2,585.9 MiB peak RSS (≤8 GiB) and 21.38s median / 23.21s p90 latency (≤30s). It writes much stronger English prose than TinyStories-33M while using ~2× less RAM than Qwen3-0.6B (4,855.3 MiB RSS, ~1.7 tok/s, forced down to 36 tokens, and prone to MCQ quiz leakage).'
  },
  {
    tag: 'Practical 1 • Reranking',
    q: 'Is tinystories/improved modifying the generator weights, or is it a selector?',
    a: 'It is strictly a test-time selector — TinyStories-33M weights are unmodified. Within the 256-token budget, HFSystem.generate samples K=3 independent 84-token candidates (3×84 = 252 ≤ 256) using temperature=0.8, top_p=0.92, and repetition_penalty=1.18, then _score_candidate picks the max of S(x,y) = 1.5·Ent(x,y) + 1.2·Div_2(y) − 2.0·Copy_3(x,y) + 0.4·I_EOS(y) + 0.3·min(|y|/60, 1). Weights are hand-tuned heuristics, cutting repeated bigrams 6.3× (0.0319 → 0.0051) and opening trigram copying 8.1× (0.00364 → 0.00045).'
  },
  {
    tag: 'Practical 1 • Training Loss',
    q: 'How is token-weighted NLL computed in evaluate_gru.py, and what does 2.9052 mean?',
    a: 'measure() splits each story into 96-token windows, sums F.cross_entropy(..., ignore_index=pad, reduction="sum"), and divides by the total non-pad target tokens (84,975 val tokens / 87,427 test tokens). Val NLL = 2.9052 and Test NLL = 2.9125 correspond to Perplexity ≈ exp(2.91) ≈ 18.4 effective equally likely next-token choices out of a 4,096-token vocabulary.'
  },
  {
    tag: 'Practical 1 • Evaluation',
    q: 'How did you validate story_continuity_rules_v1 against human reading, and where does it fail?',
    a: 'quality.summarize pairs 15 overlapping human-rated items × 4 criteria = 60 pairs (auto=a, human=b), reporting Exact Agreement = 26/60 (43.3%) and Mean Absolute Difference (MAD). It passed all 3 controlled perturbation checks (name swap, injured-ankle contradiction, repetition loop) in <1 ms and reached 1.00 agreement on SmolLM2-360M progression/language_quality, but is too lenient on fluent off-topic drift (e.g., bananas instead of a missing key) and missed a Qwen quiz prompt. Meanwhile, Prometheus-7B-v2.0 timed out at 94.5s on 4-thread CPU (7,714.5 MiB RSS).'
  },
  {
    tag: 'Practical 1 • Tail Latency (P90)',
    q: 'What is p90 latency, and how is it computed?',
    a: 'p90 is the 90th-percentile request latency: 90% of requests finish in this time or less, capturing tail slowdowns that median (p50) hides. Formula in submission/evaluate.py (L34): L_0.90 = sorted_times[ceil(0.90 × n) − 1]. For n = 84 requests, ceil(75.6) − 1 = 75 (the 76th fastest request). SmolLM2-360M has p90 = 23.21 s, staying safely under the 30 s cap.'
  },
  {
    tag: 'Practical 1 • Errors & Codabench',
    q: 'What errors occurred across dev, the 420-request experiment, and Codabench?',
    a: 'Final 420-request run: 0 errors (420/420 ok: timeouts=0, context_overflows=0, memory_limits=0, errors=0). Dev trial: Qwen3-0.6B at max_new_tokens=96 hit TimeoutError (>30 s at ~1.7 tok/s), fixed by capping at 36 tokens. Codabench #1 (88%): FileNotFoundError on data/vocab.json in GRUSystem, fixed by loading artifacts/vocab.json first (solution.py L105–107). Codabench #2 (24/25 = 96%): BASELINE_ERROR on teacher_baseline (Prometheus-7B-v2.0 Q4_K_M timed out at 1200.44 s > 1200 s batch cap, 7664.5 MiB RSS) — all 24/24 student checks passed.'
  },
  {
    tag: 'Lab 1 • Grid Search',
    q: 'Why did ORDER = 5, TEMP = 3.0 win the 81-configuration grid search (SCORE = 0.920)?',
    a: 'Order 5 is long enough to capture English character morphology and word boundaries (valid = 0.958), while higher orders (n ≥ 6) memorize Shakespeare verbatim (copy_rate = 0.117 at n=6, novelty3 = 0.457 at n=8). Pairing n=5 with high temperature T=3.0 flattens conditional peaks, maximizing bigram diversity (distinct2 = 0.998) and novelty (novelty3 = 0.962).'
  },
  {
    tag: 'Lab 1 • Surface Metrics',
    q: 'Why does a word-level unigram model (n=1) score 0.870 despite having zero coherence?',
    a: 'Because surface metrics only reward valid dictionary words (valid = 1.000), unique bigrams (distinct2 = 0.993), and non-copied 3-word spans (novelty3 = 0.876) — proving automated lexical metrics cannot detect missing grammar, meaning, or story progression.'
  }
];

function bindAccordionControls(container, expandId, collapseId) {
  const expBtn = document.getElementById(expandId);
  const colBtn = document.getElementById(collapseId);
  if (expBtn) expBtn.addEventListener('click', () => container.querySelectorAll('details').forEach(d => (d.open = true)));
  if (colBtn) colBtn.addEventListener('click', () => container.querySelectorAll('details').forEach(d => (d.open = false)));
}

function initDefenseStation() {
  const list = document.getElementById('defenseQuestionsList');
  if (!list) return;
  list.innerHTML = DEFENSE_QA.map((item, idx) => `
    <details class="ga-accordion" ${idx < 2 ? 'open' : ''}>
      <summary class="ga-accordion-summary">
        <div class="ga-accordion-title-group">
          <div class="ga-accordion-meta">
            <span class="ga-file-pill">Q${idx + 1}</span>
            <span class="ga-fn-tag">${item.tag}</span>
          </div>
          <div class="ga-accordion-title">${item.q}</div>
        </div>
        <span class="ga-chevron">▾</span>
      </summary>
      <div class="ga-accordion-body">
        <p class="card-p" style="margin: 0.9rem 0 0;">${item.a}</p>
      </div>
    </details>
  `).join('');
  bindAccordionControls(list, 'qaExpandAll', 'qaCollapseAll');
}

// ─── 8B. EXPANDABLE CODE SNIPPETS (VERBATIM FROM submission/*.py) ─────────────
const P1_CODE_SNIPPETS = [
  {
    title: '1. 2-Layer Unidirectional StoryGRU Architecture',
    file: 'submission/train.py (L18–40)',
    symbol: 'class StoryGRU',
    formula: 'h_t = (1 - z_t) \\odot h_{t-1} + z_t \\odot \\tilde{h}_t, \\quad \\text{logits}_t = W_o\\,\\mathrm{drop}(h_t) + b_o',
    explanation: 'Maps 4,096 subword IDs to 256-dim embeddings, passes them through 2 stacked GRU layers (512 hidden units, dropout 0.15), and projects back to 4,096 vocabulary logits (22.54 MiB state_dict).',
    code: `class StoryGRU(nn.Module):
    def __init__(self, vocab_size=4096, embed_dim=256, hidden_size=512, num_layers=2, dropout=0.15):
        super().__init__()
        self.vocab_size = vocab_size
        self.embed_dim = embed_dim
        self.hidden_size = hidden_size
        self.num_layers = num_layers
        self.embed = nn.Embedding(vocab_size, embed_dim)
        self.drop = nn.Dropout(dropout)
        self.gru = nn.GRU(
            embed_dim,
            hidden_size,
            num_layers=num_layers,
            batch_first=True,
            dropout=dropout if num_layers > 1 else 0.0,
        )
        self.proj = nn.Linear(hidden_size, vocab_size)

    def forward(self, input_ids, hidden=None):
        x = self.drop(self.embed(input_ids))
        out, hidden = self.gru(x, hidden)
        logits = self.proj(self.drop(out))
        return logits, hidden`
  },
  {
    title: '2. Token-Weighted NLL & Perplexity Measurement',
    file: 'submission/evaluate_gru.py (L10–27)',
    symbol: 'def measure(...)',
    formula: '\\mathrm{NLL} = -\\frac{1}{N_{\\mathrm{tok}}} \\sum_{t=1}^{N_{\\mathrm{tok}}} \\log P_\\theta(y_t \\mid y_{<t}), \\quad \\mathrm{PPL} = e^{\\mathrm{NLL}}',
    explanation: 'Splits stories into 96-token windows, sums cross-entropy loss ignoring pad tokens, and divides by exact target token count. Achieves Val NLL = 2.9052 (84,975 tokens) and Test NLL = 2.9125 (87,427 tokens, PPL ≈ 18.4).',
    code: `def measure(model, rows, vocab, encode, window=96):
    import torch
    import torch.nn.functional as F
    windows=[]
    for row in rows:
        ids=encode(row['text'],vocab,add_boundaries=True)
        windows.extend((ids[s:s+window],ids[s+1:s+window+1]) for s in range(0,len(ids)-1,window))
    total=0.;tokens=0;pad=vocab['special_ids']['pad'];model.eval()
    with torch.inference_mode():
        for start in range(0,len(windows),16):
            batch=windows[start:start+16];length=max(len(x) for x,y in batch)
            x=torch.full((len(batch),length),pad,dtype=torch.long);y=torch.full_like(x,pad)
            for i,(a,b) in enumerate(batch):x[i,:len(a)]=torch.tensor(a);y[i,:len(b)]=torch.tensor(b)
            logits,_=model(x)
            total+=float(F.cross_entropy(logits.flatten(0,1),y.flatten(),ignore_index=pad,reduction='sum'))
            tokens+=int((y!=pad).sum())
    if not tokens:raise ValueError('No target tokens')
    return {'nll':total/tokens,'target_tokens':tokens}`
  },
  {
    title: '3. Heuristic Reranking Selector (_score_candidate)',
    file: 'submission/solution.py (L74–98)',
    symbol: 'def _score_candidate(...)',
    formula: 'S(x,y) = 1.5\\,\\mathrm{Ent}(x,y) + 1.2\\,\\mathrm{Div}_2(y) - 2.0\\,\\mathrm{Copy}_3(x,y) + 0.4\\,\\mathbb{I}_{\\mathrm{EOS}}(y) + 0.3\\,\\min\\!\\left(\\frac{|y|}{60},1\\right)',
    explanation: 'Hand-tuned selector (not learned weights!) that rewards opening entity retention, bigram diversity, clean sentence termination, and adequate length, while penalizing opening trigram copying.',
    code: `def _extract_entities(text):
    tokens = re.findall(r"\\b[A-Z][a-z]{1,20}\\b", text)
    stop = {"The", "In", "On", "At", "When", "As", "Before", "After", "They", "He", "She", "It", "One", "A", "An", "Outside", "Their", "While"}
    return [t for t in dict.fromkeys(tokens) if t not in stop]


def _score_candidate(opening, continuation):
    words = re.findall(r"[a-z]+(?:'[a-z]+)?|[0-9]+", continuation.lower())
    if len(words) < 5:
        return -10.0
    open_words = re.findall(r"[a-z]+(?:'[a-z]+)?|[0-9]+", opening.lower())
    open_tri = set(zip(open_words, open_words[1:], open_words[2:]))
    cont_tri = list(zip(words, words[1:], words[2:]))
    copy_rate = (sum(t in open_tri for t in cont_tri) / len(cont_tri)) if cont_tri else 0.0

    bigrams = list(zip(words, words[1:]))
    div = (len(set(bigrams)) / len(bigrams)) if bigrams else 0.0

    entities = _extract_entities(opening)
    ent_hits = sum(1 for e in entities if re.search(rf"\\b{re.escape(e)}\\b", continuation))
    ent_score = (ent_hits / len(entities)) if entities else 0.5

    ends_clean = 1.0 if re.search(r'[.!?]["\\\']?$', continuation.strip()) else 0.0
    len_bonus = min(len(words), 60) / 60.0
    return 1.5 * ent_score + 1.2 * div - 2.0 * copy_rate + 0.4 * ends_clean + 0.3 * len_bonus`
  },
  {
    title: '4. Multi-Candidate Budgeted Generation (HFSystem.generate)',
    file: 'submission/solution.py (L238–270)',
    symbol: 'HFSystem.generate',
    formula: 'K = 3, \\quad 3 \\times 84 = 252 \\le 256\\text{ native tokens}',
    explanation: 'Uses deterministic seed offsets [0, 1009, 2017] to generate 3 independent continuations with temperature=0.8, top_p=0.92, and repetition_penalty=1.18, then returns the highest-scoring candidate while logging all attempts.',
    code: `            best = None
            for idx, s_off in enumerate([0, 1009, 2017]):
                raw_out, n_tok, hit_eos = self._run_one(
                    input_ids,
                    int(seed) + s_off,
                    per_cand,
                    temperature=0.8,
                    top_p=0.92,
                    rep_penalty=1.18,
                )
                total_tokens += n_tok
                cont, stop_r = _cap_words(raw_out, max_words, hit_eos)
                sc = _score_candidate(prefix, cont)
                rec = {
                    "candidate": idx,
                    "seed": int(seed) + s_off,
                    "tokens": n_tok,
                    "score": round(sc, 4),
                    "stop_reason": stop_r,
                    "continuation": cont,
                }
                attempts.append(rec)
                if best is None or sc > best[0]:
                    best = (sc, cont, raw_out, stop_r)
            return {
                "status": "ok",
                "continuation": best[1],
                "raw_output": best[2],
                "stop_reason": best[3],
                "generated_native_tokens": total_tokens,
                "attempts": attempts,
            }`
  },
  {
    title: '5. Deterministic Continuity Rule Evaluator',
    file: 'submission/evaluator_solution.py (L44–109)',
    symbol: 'StoryRuleEvaluator.evaluate',
    formula: '\\text{Scores} \\in \\{0, 1, 2\\}^4,\\quad \\text{Runtime} < 1\\text{ ms/item}',
    explanation: 'Checks meta/quiz leakage, explicit opening-constraint contradictions (injured Jon climbing, closed bridge, Iris missing key, blue bag vs. medicine), and character-name drift with exact substring evidence quotes.',
    code: `        # Check meta-instruction / non-story output
        is_meta = bool(re.search(r"(###|Assistant:|User:|Write a |Here is a |Note:|Instructions:)", cont_clean))

        # 1. Factual consistency
        fc_score = 2
        fc_ev = []
        fc_exp = "No explicit factual contradiction or character-identity conflict with the opening was detected."

        contradiction_hit = None
        if re.search(r"ankle was injured.*could not climb", opening, re.I | re.S):
            m = re.search(r"\\bJon\\b[^.!?]*\\bclimbed\\b", cont_clean, re.I)
            if m:
                contradiction_hit = ("Jon's ankle was injured", m.group(0))
        if not contradiction_hit and re.search(r"bridge was closed", opening, re.I):
            m = re.search(r"\\b(crossed|walked across|drove over)\\s+the\\s+bridge\\b", cont_clean, re.I)
            if m:
                contradiction_hit = ("The bridge was closed", m.group(0))
        if not contradiction_hit and re.search(r"did not keep a copy", opening, re.I):
            m = re.search(r"\\bIris\\b[^.!?]*\\b(unlocked|used her key|pulled out her key)\\b", cont_clean, re.I)
            if m:
                contradiction_hit = ("Iris did not keep a copy", m.group(0))
        if not contradiction_hit and re.search(r"kept the blue bag,\\s*which contained only clothes", opening, re.I):
            m = re.search(r"\\b(blue bag|her bag)\\b[^.!?]*\\bmedicine\\b", cont_clean, re.I)
            if m:
                contradiction_hit = ("which contained only clothes", m.group(0))`
  },
  {
    title: '6. Human vs. Automatic Agreement & MAD Summary',
    file: 'submission/quality.py (L48–68)',
    symbol: 'def summarize(human, auto)',
    formula: '\\mathrm{ExactAgreement} = \\frac{\\sum \\mathbb{I}(a = b)}{|\\text{pairs}|} = \\frac{26}{60} = 43.3\\%, \\quad \\mathrm{MAD} = \\frac{\\sum |a - b|}{|\\text{pairs}|}',
    explanation: 'Course-provided script that aligns human_review.jsonl and automatic_review.jsonl across 15 overlapping items × 4 criteria (60 pairs), tracking exact matches, MAD, and automatic_pass_human_fail (a=2, b=0).',
    code: `def summarize(human, auto):
    h={key(r):r for r in human}
    result=[]
    for sid,variant in sorted({(r['system_id'],r['variant']) for r in auto}):
        selected=[r for r in auto if (r['system_id'],r['variant']) == (sid,variant)]
        for c in CRITERIA:
            scored=[r['criteria'][c]['score'] for r in selected if r['status']=='ok' and r['criteria'][c]['score'] is not None]
            pairs=[(r['criteria'][c]['score'],h[key(r)]['criteria'][c]['score']) for r in selected if key(r) in h and r['status']=='ok' and h[key(r)]['status']=='ok' and r['criteria'][c]['score'] is not None and h[key(r)]['criteria'][c]['score'] is not None]
            row={'system_id':sid,'variant':variant,'criterion':c,'selected':len(selected),
                 'paired':len(pairs),'exact_matches':sum(a==b for a,b in pairs),
                 'exact_agreement':sum(a==b for a,b in pairs)/len(pairs) if pairs else None,
                 'mean_absolute_difference':sum(abs(a-b) for a,b in pairs)/len(pairs) if pairs else None,
                 'automatic_pass_human_fail':sum(a==2 and b==0 for a,b in pairs),
                 'automatic_fail_human_pass':sum(a==0 and b==2 for a,b in pairs)}
            result.append(row)
    return result`
  }
];

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function initCodeSnippets() {
  const wrap = document.getElementById('p1CodeSnippets');
  if (!wrap) return;

  wrap.innerHTML = P1_CODE_SNIPPETS.map((s, idx) => `
    <details class="ga-accordion" ${idx === 0 ? 'open' : ''}>
      <summary class="ga-accordion-summary">
        <div class="ga-accordion-title-group">
          <div class="ga-accordion-title">${s.title}</div>
          <div class="ga-accordion-meta">
            <span class="ga-file-pill">${s.file}</span>
            <span class="ga-fn-tag">${s.symbol}</span>
          </div>
        </div>
        <span class="ga-chevron">▾</span>
      </summary>
      <div class="ga-accordion-body">
        <div class="math-block" style="margin-top: 0.9rem;">$$${s.formula}$$</div>
        <p class="card-p">${s.explanation}</p>
        <div class="ga-code-toolbar">
          <span>Python • Verbatim from ${s.file}</span>
          <button type="button" class="ga-copy-btn" data-snippet-idx="${idx}">📋 Copy Code</button>
        </div>
        <pre class="language-python"><code class="language-python">${escapeHtml(s.code)}</code></pre>
      </div>
    </details>
  `).join('');

  wrap.addEventListener('click', (e) => {
    const btn = e.target.closest('.ga-copy-btn');
    if (!btn) return;
    const idx = parseInt(btn.getAttribute('data-snippet-idx'), 10);
    const snippet = P1_CODE_SNIPPETS[idx];
    if (!snippet) return;
    navigator.clipboard.writeText(snippet.code).then(() => {
      const orig = btn.textContent;
      btn.textContent = '✓ Copied!';
      setTimeout(() => (btn.textContent = orig), 1500);
    });
  });

  bindAccordionControls(wrap, 'codeExpandAll', 'codeCollapseAll');
  wrap.querySelectorAll('details').forEach(d => {
    d.addEventListener('toggle', () => {
      if (d.open) renderMath(d);
    });
  });
  if (window.Prism) Prism.highlightAllUnder(wrap);
  renderMath(wrap);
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
