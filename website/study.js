/**
 * GA Study Hub — Generative Algorithms Formula & Concept Sprint
 * Course: Generative Algorithms | Prof. Zhan Amangeldiyev | AITU
 */

const GA_TOPICS = [
  {
    id: 'ngram-mle',
    category: 'ngrams',
    title: 'N-Gram Markov Conditioning (MLE)',
    formula: 'P(x_t \\mid x_{t-n+1:t-1}) = \\frac{\\text{count}(x_{t-n+1:t})}{\\text{count}(x_{t-n+1:t-1})}',
    variables: [
      ['x_t', 'Target token or character at step t'],
      ['n', 'Context order (n=5 achieved best balance in Lab 1)'],
      ['\\text{count}(\\cdot)', 'Empirical frequency in the training corpus']
    ],
    intuition: 'Approximates full sequence probability via the (n-1)-th order Markov assumption. As n grows, spelling validity rises (0.973 at n=5) but verbatim memorization spikes (copy_rate = 0.117 at n=6, novelty3 = 0.457 at n=8).'
  },
  {
    id: 'temp-softmax',
    category: 'ngrams',
    title: 'Temperature-Scaled Softmax',
    formula: 'P_T(x_i) = \\frac{\\exp(z_i / T)}{\\sum_j \\exp(z_j / T)}',
    variables: [
      ['z_i', 'Unnormalized logit (or log-probability) for token i'],
      ['T > 0', 'Temperature scalar controlling distribution sharpness'],
      ['T \\to 0', 'Collapses to greedy argmax (causes repetition loops)']
    ],
    intuition: 'Dividing logits by T > 1 flattens peaks and boosts tail exploration (Lab 1 winner: ORDER=5, TEMP=3.0 → SCORE 0.920). Dividing by T < 1 sharpens peaks toward deterministic output.'
  },
  {
    id: 'top-p-nucleus',
    category: 'ngrams',
    title: 'Top-p (Nucleus) & Top-k Sampling',
    formula: 'V^{(p)} = \\min\\left\\{ V\' \\subseteq V : \\sum_{x \\in V\'} P(x \\mid c) \\ge p \\right\\}',
    variables: [
      ['V^{(p)}', 'Smallest vocabulary subset whose cumulative probability >= p'],
      ['p', 'Nucleus threshold (e.g., p=0.90 in SmolLM2, p=0.92 in TS/improved)'],
      ['k', 'Fixed top-k cutoff (e.g., top_k=40 in Practical 1 GRU)']
    ],
    intuition: 'Truncates the unreliable long tail of low-probability tokens dynamically (top-p) or statically (top-k) before renormalizing and sampling.'
  },
  {
    id: 'nll-perplexity',
    category: 'neural',
    title: 'Autoregressive NLL & Perplexity',
    formula: '\\mathcal{L}_{\\text{NLL}} = -\\frac{1}{N} \\sum_{t=1}^{N} \\log P_\\theta(x_t \\mid x_{<t}), \\quad \\text{PPL} = \\exp(\\mathcal{L}_{\\text{NLL}})',
    variables: [
      ['\\mathcal{L}_{\\text{NLL}}', 'Mean negative log-likelihood per target token'],
      ['\\theta', 'Model parameters (e.g., 2-layer GRU or Transformer)'],
      ['\\text{PPL}', 'Effective branching factor (Practical 1 GRU val NLL = 2.9052)']
    ],
    intuition: 'Measures how well the model predicts held-out tokens. Lower NLL means higher probability assigned to real sequences, though NLL alone does not guarantee long-range story continuity.'
  },
  {
    id: 'gru-gating',
    category: 'neural',
    title: 'GRU Update & Reset Gates',
    formula: 'z_t = \\sigma(W_z x_t + U_z h_{t-1}), \\quad r_t = \\sigma(W_r x_t + U_r h_{t-1}), \\quad h_t = (1 - z_t) \\odot h_{t-1} + z_t \\odot \\tilde{h}_t',
    variables: [
      ['z_t', 'Update gate: balances keeping old state h_{t-1} vs. new candidate'],
      ['r_t', 'Reset gate: controls how much past state informs candidate \\tilde{h}_t'],
      ['h_t', 'Hidden state (hidden_size=512, 2 layers in Practical 1)']
    ],
    intuition: 'Solves vanishing gradients in recurrent sequence models with fewer parameters than LSTMs, enabling 0.33s CPU inference in Practical 1.'
  },
  {
    id: 'distinct-novelty',
    category: 'eval',
    title: 'Distinct-2 & Novelty-3 Metrics',
    formula: '\\text{Distinct-2} = \\frac{|\\text{Unique Bigrams}|}{|\\text{Total Bigrams}|}, \\quad \\text{Novelty-3} = 1 - \\frac{|\\text{Copied 3-grams}|}{|\\text{Total 3-grams}|}',
    variables: [
      ['\\text{Distinct-2}', 'Ratio of unique 2-word spans (Practical 1 TS/improved = 0.787)'],
      ['\\text{Novelty-3}', 'Fraction of 3-word spans absent from the training/opening text']
    ],
    intuition: 'Quantifies lexical diversity and anti-memorization. Must be paired with human or semantic checks, because random word unigrams score high on Distinct-2/Novelty-3 despite zero coherence.'
  },
  {
    id: 'reranking-obj',
    category: 'eval',
    title: 'Multi-Candidate Continuity Reranking',
    formula: '\\hat{y} = \\arg\\max_{y_k \\in \\{y_1, y_2, y_3\\}} \\Big[ \\alpha \\cdot \\text{EntityRetain}(y_k) + \\beta \\cdot \\text{Distinct}_2(y_k) + \\gamma \\cdot \\text{CleanStop}(y_k) - \\delta \\cdot \\text{Copy}_3(y_k) \\Big]',
    variables: [
      ['y_1, y_2, y_3', '3 sampled 84-token candidates (<= 252 tokens total)'],
      ['\\text{EntityRetain}', 'Overlap with opening character names and key entities'],
      ['\\text{Copy}_3', 'Opening trigram copy rate penalty']
    ],
    intuition: 'Used in Practical 1 tinystories/improved: cuts repeated bigrams 6.3x (0.0319 → 0.0051) and opening trigram copying 8.1x (0.00364 → 0.00045) within the 256-token budget.'
  },
  {
    id: 'vae-elbo',
    category: 'deepgen',
    title: 'VAE Evidence Lower Bound (ELBO)',
    formula: '\\mathcal{L}_{\\text{ELBO}}(\\theta, \\phi; x) = \\mathbb{E}_{q_\\phi(z|x)}[\\log p_\\theta(x|z)] - D_{\\text{KL}}(q_\\phi(z|x) \\,\\|\\, p(z))',
    variables: [
      ['q_\\phi(z|x)', 'Encoder / approximate posterior'],
      ['p_\\theta(x|z)', 'Decoder likelihood (reconstruction term)'],
      ['D_{\\text{KL}}', 'KL regularization pulling latent posterior toward prior N(0, I)']
    ],
    intuition: 'Balances accurate reconstruction against a smooth, sampleable latent space via the reparameterization trick z = \\mu + \\sigma \\odot \\epsilon.'
  },
  {
    id: 'gan-minimax',
    category: 'deepgen',
    title: 'GAN Minimax Objective',
    formula: '\\min_G \\max_D V(D, G) = \\mathbb{E}_{x \\sim p_{\\text{data}}}[\\log D(x)] + \\mathbb{E}_{z \\sim p_z}[\\log(1 - D(G(z)))]',
    variables: [
      ['G(z)', 'Generator mapping latent noise z to data space'],
      ['D(x)', 'Discriminator estimating probability x is real'],
      ['p_{\\text{data}}', 'True empirical data distribution']
    ],
    intuition: 'At the Nash equilibrium (D*(x) = 1/2), minimizing V(D*, G) minimizes the Jensen-Shannon divergence between p_data and p_G.'
  },
  {
    id: 'ddpm-forward',
    category: 'deepgen',
    title: 'DDPM Forward Noising & Denoising Loss',
    formula: 'q(x_t \\mid x_0) = \\mathcal{N}(x_t; \\sqrt{\\bar{\\alpha}_t} x_0, (1 - \\bar{\\alpha}_t)I), \\quad \\mathcal{L}_{\\text{simple}} = \\mathbb{E}_{t, x_0, \\epsilon}\\big[\\|\\epsilon - \\epsilon_\\theta(x_t, t)\\|^2\\big]',
    variables: [
      ['\\bar{\\alpha}_t', 'Cumulative noise schedule product \\prod_{s=1}^t (1 - \\beta_s)'],
      ['\\epsilon \\sim \\mathcal{N}(0, I)', 'Standard Gaussian noise injected at step t'],
      ['\\epsilon_\\theta(x_t, t)', 'Neural network trained to predict the injected noise']
    ],
    intuition: 'Diffusion models corrupt data into isotropic Gaussian noise over T steps and learn the reverse denoising score function to synthesize sharp, diverse samples.'
  }
];

let activeCategory = 'all';
let activeTopicId = GA_TOPICS[0].id;
let isTestMode = false;
let completedIds = new Set(JSON.parse(localStorage.getItem('ga_completed_topics') || '[]'));

function renderMathIn(el) {
  if (window.renderMathInElement && el) {
    renderMathInElement(el, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false }
      ],
      throwOnError: false
    });
  }
}

function updateProgress() {
  const pct = Math.round((completedIds.size / GA_TOPICS.length) * 100);
  document.getElementById('progress-stats').textContent = `${completedIds.size} / ${GA_TOPICS.length} (${pct}%)`;
  document.getElementById('progress-bar-fill').style.width = `${pct}%`;
}

function renderSidebar() {
  const query = (document.getElementById('study-search-input').value || '').toLowerCase();
  const list = document.getElementById('sidebar-topics-list');
  const filtered = GA_TOPICS.filter(t => {
    const catOk = activeCategory === 'all' || t.category === activeCategory;
    const qOk = !query || t.title.toLowerCase().includes(query) || t.intuition.toLowerCase().includes(query);
    return catOk && qOk;
  });

  list.innerHTML = filtered.map(t => `
    <div class="topic-item ${t.id === activeTopicId ? 'active' : ''}" onclick="selectTopic('${t.id}')">
      <span class="topic-status">${completedIds.has(t.id) ? '✅' : '○'}</span>
      <span class="topic-name">${t.title}</span>
    </div>
  `).join('');
}

function selectTopic(id) {
  activeTopicId = id;
  renderSidebar();
  const t = GA_TOPICS.find(x => x.id === id) || GA_TOPICS[0];
  const reader = document.getElementById('study-reader-content');
  const isDone = completedIds.has(t.id);

  reader.innerHTML = `
    <div class="topic-header">
      <span class="topic-badge">${t.category.toUpperCase()}</span>
      <h1>${t.title}</h1>
      <button class="btn-subtle" onclick="toggleDone('${t.id}')">
        ${isDone ? '✓ Mastered' : 'Mark as Mastered'}
      </button>
    </div>

    <div class="formula-card ${isTestMode ? 'blurred-formula' : ''}" id="formula-box" onclick="this.classList.remove('blurred-formula')">
      <div class="formula-label">Core Equation ${isTestMode ? '(Click to Reveal)' : ''}</div>
      <div class="formula-math">$$${t.formula}$$</div>
    </div>

    <div class="section-box">
      <h3>Variable Breakdown</h3>
      <div class="vars-grid">
        ${t.variables.map(([sym, desc]) => `
          <div class="var-row">
            <code class="var-sym">$${sym}$</code>
            <span class="var-desc">${desc}</span>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="section-box">
      <h3>Intuition &amp; Course Context</h3>
      <p>${t.intuition}</p>
    </div>
  `;
  renderMathIn(reader);
}

window.selectTopic = selectTopic;
window.toggleDone = function (id) {
  if (completedIds.has(id)) completedIds.delete(id);
  else completedIds.add(id);
  localStorage.setItem('ga_completed_topics', JSON.stringify([...completedIds]));
  updateProgress();
  selectTopic(id);
};

document.addEventListener('DOMContentLoaded', () => {
  updateProgress();
  renderSidebar();
  selectTopic(activeTopicId);

  document.querySelectorAll('.subject-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.subject-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      activeCategory = pill.getAttribute('data-category');
      renderSidebar();
    });
  });

  document.getElementById('study-search-input').addEventListener('input', renderSidebar);

  document.getElementById('btn-mode-study').addEventListener('click', () => {
    isTestMode = false;
    document.getElementById('btn-mode-study').classList.add('active');
    document.getElementById('btn-mode-exam').classList.remove('active');
    selectTopic(activeTopicId);
  });

  document.getElementById('btn-mode-exam').addEventListener('click', () => {
    isTestMode = true;
    document.getElementById('btn-mode-exam').classList.add('active');
    document.getElementById('btn-mode-study').classList.remove('active');
    selectTopic(activeTopicId);
  });

  document.getElementById('btn-theme-toggle').addEventListener('click', () => {
    const html = document.documentElement;
    html.setAttribute('data-theme', html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      document.getElementById('study-search-input').focus();
    }
  });
});
