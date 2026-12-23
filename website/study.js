/**
 * GA Study Hub — From-Scratch Generative Algorithms Learning System
 * Course: Generative Algorithms | Prof. Zhan Amangeldiyev | AITU
 */

const GA_TOPICS = [
  {
    id: 'rules-vs-probs',
    category: 'ngrams',
    step: '01',
    title: 'Rule-Based Grammars vs. Probability Distributions',
    startHere: 'Before neural networks, text generators used hand-written templates like "[Subject] [Verb] [Object]". A rule-based grammar picks one option per slot, so its output space is strictly finite. Switching to a probability distribution over real text lets a model learn patterns directly from data instead of hard-coding every rule.',
    toyExample: 'If a template has 4 slots and each slot has 6 choices, total unique sentences = 6 × 6 × 6 × 6 = 1,296. Adding a second independent template doubles this to 2 × 1,296 = 2,592 (Lab 1, Part 1). In contrast, a unigram character distribution on Tiny Shakespeare learns P(" ") = 0.152316 directly from 1,115,394 characters.',
    formula: '|\\mathcal{L}_{\\text{grammar}}| = \\sum_{t=1}^{K} \\prod_{i=1}^{m_t} |S_{t,i}|, \\quad P_{\\text{unigram}}(c) = \\frac{\\text{count}(c)}{N}',
    variables: [
      ['K', 'Number of hand-written sentence templates (K=2 in Lab 1 TODO 1.2)'],
      ['|S_{t,i}|', 'Number of vocabulary options in slot i of template t (6 options each in Lab 1)'],
      ['\\text{count}(c) / N', 'Empirical frequency of character c divided by total corpus length N']
    ],
    trap: 'Common Trap: Unigram frequency sampling gets letter proportions right (e.g., ~15% spaces) but still produces gibberish words because it ignores which characters appear next to each other.',
    checkQ: 'Why can a rule-based grammar never surprise its author with a new grammatical structure?',
    checkA: 'Because its support is strictly bounded by the author-defined templates and slot lists; any sentence outside those combinations has zero probability.'
  },
  {
    id: 'ngram-mle',
    category: 'ngrams',
    step: '02',
    title: 'N-Gram Language Models & Markov Conditioning',
    startHere: 'To generate realistic spelling and phrasing, we need context. Instead of conditioning on the entire history since the beginning of the book, an N-gram model uses the Markov assumption: the next token depends only on the previous (n-1) characters or words.',
    toyExample: 'Suppose our corpus is "to be or not to be". For a character 3-gram (context length 2), after seeing "to", the next character is always " " (probability 1.0). In Lab 1 on Tiny Shakespeare, increasing n from 0 to 5 boosts spelling validity from 0.160 to 0.973!',
    formula: 'P(x_t \\mid x_{t-n+1:t-1}) = \\frac{\\text{count}(x_{t-n+1:t})}{\\text{count}(x_{t-n+1:t-1})}',
    variables: [
      ['x_t', 'Target character or word being predicted at position t'],
      ['n', 'Total N-gram window size (context length = n - 1)'],
      ['\\text{count}(\\cdot)', 'How many times that exact sequence appears in the training corpus']
    ],
    trap: 'Defense Trap: Bigger n is NOT always better! At n=6 on Tiny Shakespeare, verbatim copy_rate jumps above 0.10 (0.117), and by n=8, novelty3 collapses to 0.457 (less than half of 3-word phrases are novel).',
    checkQ: 'What happens in Lab 1 as n increases from 2 to 8?',
    checkA: 'Spelling validity (valid) rises from 0.428 to 0.998, but novelty3 drops from 0.996 to 0.457 and copy_rate rises from 0.000 to 0.379 — the classic quality vs. memorization trade-off.'
  },
  {
    id: 'temp-softmax',
    category: 'decoding',
    step: '03',
    title: 'Temperature Scaling (T) & Softmax',
    startHere: 'A model outputs raw scores (logits) for every possible next token. Softmax converts those scores into probabilities that sum to 1. Temperature T is a single knob applied before softmax that controls how bold or conservative the generator is.',
    toyExample: 'Suppose two tokens have logits z_1 = 4.0 and z_2 = 2.0. At T=1.0, exp(4)/[exp(4)+exp(2)] = 88.1%. At T=0.2 (cold), it becomes exp(20)/[exp(20)+exp(10)] = 99.995% (almost greedy!). At T=2.5 (hot), it flattens to exp(1.6)/[exp(1.6)+exp(0.8)] = 69.0%.',
    formula: 'P_T(x_i) = \\frac{\\exp(z_i / T)}{\\sum_{j=1}^{|V|} \\exp(z_j / T)}',
    variables: [
      ['z_i', 'Unnormalized logit (or log-count) for candidate token i'],
      ['T > 0', 'Temperature parameter: T < 1 sharpens, T = 1 is neutral, T > 1 flattens'],
      ['|V|', 'Vocabulary size']
    ],
    trap: 'Defense Trap: Setting T=0 (or very small T like 0.2) causes deterministic repetition loops ("the shall the shall..."). Pairing moderate order (n=5) with high temperature (T=3.0) won Lab 1 with SCORE = 0.920.',
    checkQ: 'Why did ORDER=5, TEMP=3.0 beat ORDER=5, TEMP=0.2 in Lab 1?',
    checkA: 'Order 5 already enforces valid English morphology (valid=0.958), so T=3.0 adds diversity (distinct2=0.998) and prevents verbatim copying (novelty3=0.962) without breaking spelling.'
  },
  {
    id: 'top-k-top-p',
    category: 'decoding',
    step: '04',
    title: 'Greedy, Top-k, Top-p (Nucleus) & Repetition Penalty',
    startHere: 'Even with temperature scaling, a 50,000-word vocabulary has a huge "long tail" of thousands of nonsense words with tiny probabilities (0.0001 each) that add up to real errors if sampled. Top-k and Top-p trim away that noisy tail before sampling.',
    toyExample: 'In Practical 1: our custom GRU uses top_k=40 (keep only the 40 most likely tokens). TinyStories-33M uses top_p=0.95 (keep the smallest set of top tokens whose probabilities sum to >= 95%). SmolLM2-360M uses top_p=0.90 and repetition_penalty=1.08.',
    formula: 'V^{(p)} = \\min\\left\\{ V\' \\subseteq V : \\sum_{x \\in V\'} P(x \\mid c) \\ge p \\right\\}',
    variables: [
      ['V^{(p)}', 'Nucleus set: smallest token subset covering cumulative probability p'],
      ['k', 'Fixed cutoff keeping only the top k highest-probability tokens'],
      ['\\text{rep\\_penalty}', 'Divides logits of already-generated tokens by >1.0 to discourage loops']
    ],
    trap: 'Common Trap: Top-k is rigid — when the model is very certain (only 2 good words), k=40 still lets 38 bad words in. Top-p (nucleus) adapts dynamically to uncertainty.',
    checkQ: 'Why did Qwen3-0.6B in Practical 1 use max_new_tokens=36 instead of 96?',
    checkA: 'On 4-thread CPU (float32), Qwen3-0.6B ran at ~1.7 tokens/s, so 96 tokens exceeded the 30-second per-request timeout. Capping at 36 tokens kept P90 latency at 15.39s with zero timeouts.'
  },
  {
    id: 'nll-perplexity',
    category: 'neural',
    step: '05',
    title: 'Cross-Entropy Loss, NLL & Perplexity',
    startHere: 'How do we train a neural network to predict the next token? We measure how surprised the model is when it sees the true next token in the training data. That surprise is Negative Log-Likelihood (NLL). Perplexity is simply exp(NLL) — think of it as "how many equally likely choices the model is confused between."',
    toyExample: 'If the model assigns P = 0.25 to the true next word, NLL = -ln(0.25) = 1.386 nats, and Perplexity = exp(1.386) = 4.0 (equivalent to guessing among 4 words). In Practical 1, our 2-layer GRU achieved validation NLL = 2.9052 (PPL ≈ 18.27) and test NLL = 2.9125.',
    formula: '\\mathcal{L}_{\\text{NLL}} = -\\frac{1}{N} \\sum_{t=1}^{N} \\log P_\\theta(x_t \\mid x_{<t}), \\quad \\text{PPL} = \\exp(\\mathcal{L}_{\\text{NLL}})',
    variables: [
      ['P_\\theta(x_t \\mid x_{<t})', 'Probability assigned by model $\\theta$ to the true token $x_t$'],
      ['N', 'Total target tokens evaluated (84,975 val tokens / 87,427 test tokens in Practical 1)'],
      ['\\text{PPL}', 'Effective vocabulary branching factor (lower is better)']
    ],
    trap: 'Defense Trap: Low NLL on training/validation data does NOT guarantee good story continuity! A small GRU can have decent NLL on short phrases yet still drift into surreal tropes ("Dad in the bowl") during free generation.',
    checkQ: 'If a model has NLL = 0, what is its Perplexity and what does that mean?',
    checkA: 'PPL = exp(0) = 1, meaning the model predicts every true next token with 100% certainty (P = 1.0).'
  },
  {
    id: 'gru-architecture',
    category: 'neural',
    step: '06',
    title: 'Gated Recurrent Units (GRU) from Scratch',
    startHere: 'Unlike N-gram models that only look back a fixed (n-1) steps, a Recurrent Neural Network maintains a hidden state vector h_t that summarizes everything read so far. A GRU adds two smart gates: an Update Gate (how much old memory to keep) and a Reset Gate (how much old memory to ignore when forming a new thought).',
    toyExample: 'In Practical 1, we trained a 2-layer unidirectional GRU (embed_dim=256, hidden_size=512, vocab_size=4096, dropout=0.15, 22.54 MiB) for 12 epochs with AdamW (lr=2e-3, cosine decay). Because it is compact, it loads in 0.06s and generates a story in 0.33s on CPU!',
    formula: 'z_t = \\sigma(W_z x_t + U_z h_{t-1}), \\quad r_t = \\sigma(W_r x_t + U_r h_{t-1}), \\quad h_t = (1 - z_t) \\odot h_{t-1} + z_t \\odot \\tilde{h}_t',
    variables: [
      ['z_t \\in (0,1)^d', 'Update gate: 1 means overwrite with new candidate, 0 means keep old h_{t-1}'],
      ['r_t \\in (0,1)^d', 'Reset gate: controls how much of $h_{t-1}$ enters candidate $\\tilde{h}_t$'],
      ['\\odot', 'Element-wise (Hadamard) multiplication']
    ],
    trap: 'Common Trap: GRUs process tokens sequentially (t=1, 2, 3...) and compress the whole story into a single 512-dim vector, which is why long-range entity tracking (like remembering Zavri or the missing key) is much weaker than in attention-based Transformers like SmolLM2-360M.',
    checkQ: 'Why is a GRU faster and smaller than an LSTM while still solving vanishing gradients?',
    checkA: 'A GRU merges the forget and input gates into a single update gate z_t and has no separate cell state c_t, reducing parameter count while still allowing additive gradient flow through (1 - z_t) * h_{t-1}.'
  },
  {
    id: 'surface-metrics',
    category: 'eval',
    step: '07',
    title: 'Surface Metrics: Valid, Distinct-n, Novelty-3 & Copy Rate',
    startHere: 'When evaluating generated text automatically, we check three basic questions: (1) Are the words real? (valid), (2) Does the model repeat itself? (distinct2), and (3) Is it just plagiarizing the prompt or training set? (novelty3 & copy_rate).',
    toyExample: 'Take the 5-word output: "the cat sat on the". Bigrams are: ("the cat"), ("cat sat"), ("sat on"), ("on the") → 4 unique out of 4 total → Distinct-2 = 1.0. If it said "the cat the cat the", bigrams are ("the cat"), ("cat the"), ("the cat"), ("cat the") → 2 unique / 4 = 0.50.',
    formula: '\\text{Distinct-2} = \\frac{|\\text{Unique Bigrams}|}{|\\text{Total Bigrams}|}, \\quad \\text{Novelty-3} = 1 - \\frac{|\\text{Copied 3-grams}|}{|\\text{Total 3-grams}|}',
    variables: [
      ['\\text{Distinct-2}', 'Measures lexical diversity; higher means less phrase repetition'],
      ['\\text{Novelty-3}', 'Fraction of 3-word spans not copied verbatim from the source'],
      ['\\text{valid}', 'Fraction of generated words present in the reference vocabulary']
    ],
    trap: 'Defense Trap (Lab 1 Part 8): A word unigram model (n=1) scores 0.870 on (valid × distinct2 × novelty3) even though its sentences make zero sense! Surface metrics CANNOT measure meaning or plot consistency.',
    checkQ: 'Why did word n=1 score 0.870 in Lab 1 despite having no grammar or coherence?',
    checkA: 'Every sampled word is a valid dictionary word (valid=1.0), and random word combinations rarely repeat bigrams (distinct2=0.993) or copy 3-word training spans (novelty3=0.876).'
  },
  {
    id: 'reranking-eval',
    category: 'eval',
    step: '08',
    title: 'Candidate Reranking & Continuity Evaluation',
    startHere: 'If a small model like TinyStories-33M sometimes repeats itself or forgets character names, we do not have to retrain it! We can sample 3 independent continuations within the token budget and pick the best one using a deterministic scoring function (reranking).',
    toyExample: 'In Practical 1, tinystories/improved samples 3 candidates of 84 tokens each (<= 252 tokens, inside the 256-token budget). This single change cut repeated bigrams 6.3× (0.0319 → 0.0051), cut opening trigram copying 8.1× (0.00364 → 0.00045), and raised Distinct-2 to 0.787.',
    formula: '\\hat{y} = \\arg\\max_{y_k \\in \\{y_1, y_2, y_3\\}} \\Big[ \\alpha\\,\\text{EntityRetain}(y_k) + \\beta\\,\\text{Distinct}_2(y_k) + \\gamma\\,\\text{CleanStop}(y_k) - \\delta\\,\\text{Copy}_3(y_k) \\Big]',
    variables: [
      ['y_1, y_2, y_3', 'Three independent 84-token candidate continuations'],
      ['\\text{EntityRetain}', 'Bonus for keeping opening character names (e.g., Zavri, Leah, Ben)'],
      ['\\text{CleanStop}', 'Bonus for ending cleanly on sentence punctuation']
    ],
    trap: 'Defense Trap: Rule-based evaluators (story_continuity_rules_v1) run in <1 ms and catch explicit name swaps or constraint contradictions, but they miss fluent off-topic drift (like saving bananas instead of finding a missing key). Meanwhile, 7B LLM judges (Prometheus-7B) timed out at 94.5s on 4-thread CPU.',
    checkQ: 'Why do we recommend SmolLM2-360M for Editors but TinyStories/improved for Writers?',
    checkA: 'SmolLM2-360M best preserves character identities and physical constraints (least editing needed), while TinyStories/improved gives the highest diversity (0.787) and lowest repetition at 3× faster median latency (7.19s vs 21.38s).'
  },
  {
    id: 'vae-elbo',
    category: 'deepgen',
    step: '09',
    title: 'Variational Autoencoders (VAE) & the ELBO',
    startHere: 'A standard Autoencoder compresses an image into a single point z and reconstructs it — but if you pick a random point z, it decodes to garbage because the latent space has "holes". A VAE fixes this by encoding each input into a smooth Gaussian distribution and forcing all distributions to overlap nicely around N(0, I).',
    toyExample: 'An encoder outputs mean μ = 0.5 and std σ = 0.2. Instead of passing μ directly, we sample ε ~ N(0, 1) (say ε = 1.0) and compute z = μ + σ·ε = 0.5 + 0.2(1.0) = 0.7. This "reparameterization trick" lets gradients flow back through μ and σ during backprop!',
    formula: '\\mathcal{L}_{\\text{ELBO}}(\\theta, \\phi; x) = \\mathbb{E}_{q_\\phi(z|x)}[\\log p_\\theta(x|z)] - D_{\\text{KL}}\\big(q_\\phi(z|x) \\,\\|\\, \\mathcal{N}(0, I)\\big)',
    variables: [
      ['q_\\phi(z|x)', 'Encoder network predicting latent mean $\\mu$ and variance $\\sigma^2$'],
      ['p_\\theta(x|z)', 'Decoder network reconstructing x from latent sample z'],
      ['D_{\\text{KL}}', 'KL-divergence penalty keeping the latent space smooth and sampleable']
    ],
    trap: 'Common Trap: If the KL term weight is too strong, the encoder ignores x and sets q(z|x) = N(0, I) everywhere ("posterior collapse"). If KL weight is 0, it becomes a plain autoencoder with holes.',
    checkQ: 'Why do we need the reparameterization trick z = μ + σ ⊙ ε in a VAE?',
    checkA: 'You cannot backpropagate gradients through a random sampling node z ~ N(μ, σ²). Moving the randomness into an independent noise variable ε ~ N(0, I) makes z a deterministic, differentiable function of μ and σ.'
  },
  {
    id: 'gan-minimax',
    category: 'deepgen',
    step: '10',
    title: 'GANs: Minimax Game & Mode Collapse',
    startHere: 'Instead of computing explicit probabilities like N-grams or VAEs, a Generative Adversarial Network (GAN) sets up a two-player game: a Generator G tries to forge realistic samples from random noise z, while a Discriminator D tries to tell real data apart from G\'s fakes.',
    toyExample: 'Imagine G is a counterfeiter and D is a detective. Early on, D spots fakes easily (D(G(z)) ≈ 0). G uses D\'s gradient signal to improve until D can do no better than a 50/50 coin flip (D*(x) = 0.5 everywhere).',
    formula: '\\min_G \\max_D V(D, G) = \\mathbb{E}_{x \\sim p_{\\text{data}}}[\\log D(x)] + \\mathbb{E}_{z \\sim p_z}[\\log(1 - D(G(z)))]',
    variables: [
      ['G(z)', 'Generator mapping latent noise $z \\sim p_z$ to synthetic data'],
      ['D(x) \\in (0,1)', 'Discriminator probability that x came from real data'],
      ['p_{\\text{data}}', 'True underlying data distribution']
    ],
    trap: 'Common Trap (Mode Collapse): G discovers one single output (e.g., one digit "8") that fools D and produces ONLY that output for every noise vector z — high visual quality, zero diversity!',
    checkQ: 'At the theoretical optimum D*(x) = 1/2, what divergence is the Generator minimizing?',
    checkA: 'The Jensen-Shannon (JS) divergence between the real data distribution p_data and the generated distribution p_G.'
  },
  {
    id: 'ddpm-diffusion',
    category: 'deepgen',
    step: '11',
    title: 'Diffusion Models (DDPM): Forward & Reverse Denoising',
    startHere: 'Diffusion models avoid both VAE blurriness and GAN mode collapse by breaking generation into hundreds of tiny, easy steps. First, the forward process slowly adds Gaussian noise to a clean image until it becomes pure static. Then, a neural network learns to predict and subtract that noise one step at a time.',
    toyExample: 'If ᾱ_t = 0.64 at step t, then √ᾱ_t = 0.8 and √(1 - ᾱ_t) = 0.6. The noisy image is simply x_t = 0.8·x_0 + 0.6·ε. The U-Net takes (x_t, t) and predicts ε̂, trained with simple MSE loss ||ε - ε̂||².',
    formula: 'x_t = \\sqrt{\\bar{\\alpha}_t}\\, x_0 + \\sqrt{1 - \\bar{\\alpha}_t}\\, \\epsilon, \\quad \\mathcal{L}_{\\text{simple}} = \\mathbb{E}_{t, x_0, \\epsilon}\\big[\\|\\epsilon - \\epsilon_\\theta(x_t, t)\\|^2\\big]',
    variables: [
      ['\\bar{\\alpha}_t', 'Cumulative signal retention $\\prod_{s=1}^t (1 - \\beta_s)$ at step $t$'],
      ['\\epsilon \\sim \\mathcal{N}(0, I)', 'True Gaussian noise added to clean sample x_0'],
      ['\\epsilon_\\theta(x_t, t)', 'Denoising network trained to predict the noise $\\epsilon$']
    ],
    trap: 'Common Trap: Because x_t can be computed in closed form for any t in one shot, training is super fast and stable — but sampling at inference time requires running T sequential denoising steps (though DDIM/Flow Matching speed this up).',
    checkQ: 'Why do we not need to run t sequential steps during DDPM training?',
    checkA: 'Because the sum of Gaussians is Gaussian: q(x_t | x_0) has a closed-form formula using √ᾱ_t, so we can jump directly to any random timestep t in one operation.'
  },
  {
    id: 'course-synthesis',
    category: 'eval',
    step: '12',
    title: 'Lab 1 & Practical 1 Synthesis (Master Summary)',
    startHere: 'Everything in Week 1 connects into one unified story: Lab 1 taught us how statistical generators trade off validity vs. novelty using n and T, and Practical 1 scaled that exact insight to neural models (GRU, TinyStories, SmolLM2, Qwen3) under real CPU latency, memory, and continuity constraints.',
    toyExample: 'Lab 1 Winner: ORDER=5, TEMP=3.0 (SCORE=0.920, valid=0.958, distinct2=0.998, novelty3=0.962). Practical 1 Editor Pick: SmolLM2-360M (best continuity, 71.0 words, 2.53 GiB RSS). Practical 1 Writer Pick: TinyStories/improved (Distinct-2=0.787, 6.3× less repetition, 7.19s median).',
    formula: '\\text{Quality} = \\text{Fluency} + \\text{Diversity} + \\text{Constraint Continuity}',
    variables: [
      ['\\text{Lab 1}', 'Tiny Shakespeare (1,115,394 chars), 81-config grid search'],
      ['\\text{Practical 1}', '420 CPU requests (5 systems × 28 openings × 3 seeds), 100% deterministic replay'],
      ['\\text{Evaluator}', 'story_continuity_rules_v1 (<1 ms, 3/3 checks passed) + 15 human ratings']
    ],
    trap: 'Final Defense Rule: Never trust a single automatic metric! Always pair quantitative diversity/copy metrics with controlled perturbation checks and human reading.',
    checkQ: 'What is the single most important takeaway across both Lab 1 and Practical 1?',
    checkA: 'Automatic surface metrics (valid, distinct2, novelty3, or rule-based scores) are fast and useful for spotting repetition or explicit errors, but human semantic inspection is essential to catch incoherence and off-topic narrative drift.'
  }
];

let activeCategory = 'all';
let activeTopicId = GA_TOPICS[0].id;
let isTestMode = false;
let completedIds = new Set(JSON.parse(localStorage.getItem('ga_completed_topics') || '[]'));
let readerFontSize = Math.min(20, Math.max(14, parseInt(localStorage.getItem('ga_study_font') || '16', 10)));

function applyFontSize() {
  document.documentElement.style.setProperty('--reader-font-size', `${readerFontSize}px`);
  localStorage.setItem('ga_study_font', String(readerFontSize));
}

function updateThemeIcon() {
  const btn = document.getElementById('btn-theme-toggle');
  if (!btn) return;
  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  btn.textContent = isDark ? '☀️' : '🌙';
}

function closeMobileSidebar() {
  const sidebar = document.getElementById('study-sidebar');
  const backdrop = document.getElementById('study-backdrop');
  const toggleBtn = document.getElementById('btn-sidebar-toggle');
  if (sidebar) sidebar.classList.remove('mobile-open');
  if (backdrop) backdrop.classList.remove('open');
  if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
}

function renderMathIn(el) {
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

window.addEventListener('load', () => renderMathIn(document.getElementById('study-reader-content')));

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
    const qOk = !query || t.title.toLowerCase().includes(query) || t.startHere.toLowerCase().includes(query) || t.toyExample.toLowerCase().includes(query);
    return catOk && qOk;
  });

  if (!filtered.length) {
    list.innerHTML = `<div style="padding: 1.5rem 1rem; color: var(--text-muted); text-align: center; font-size: 0.88rem;">No matching lessons found.</div>`;
    return;
  }

  list.innerHTML = filtered.map(t => {
    const mastered = completedIds.has(t.id);
    const active = t.id === activeTopicId;
    return `
      <div class="topic-item ${active ? 'active' : ''} ${mastered ? 'mastered' : ''}" role="button" tabindex="0" onclick="selectTopic('${t.id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectTopic('${t.id}');}">
        <span class="topic-check">${mastered ? '✓' : t.step}</span>
        <div class="topic-meta">
          <div class="topic-num-tag">Lesson ${t.step} • ${t.category.toUpperCase()}</div>
          <div class="topic-title">${t.title}</div>
        </div>
      </div>
    `;
  }).join('');
}

function selectTopic(id) {
  activeTopicId = id;
  renderSidebar();
  closeMobileSidebar();

  const t = GA_TOPICS.find(x => x.id === id) || GA_TOPICS[0];
  const idx = GA_TOPICS.findIndex(x => x.id === t.id);
  const prevTopic = idx > 0 ? GA_TOPICS[idx - 1] : null;
  const nextTopic = idx < GA_TOPICS.length - 1 ? GA_TOPICS[idx + 1] : null;
  const reader = document.getElementById('study-reader-content');
  const isDone = completedIds.has(t.id);

  reader.innerHTML = `
    <div class="topic-header">
      <div class="topic-breadcrumb">
        <span>Generative Algorithms</span>
        <span>/</span>
        <span>${t.category.toUpperCase()}</span>
        <span>/</span>
        <span>Lesson ${t.step} of ${GA_TOPICS.length}</span>
      </div>
      <h1 class="topic-main-title">${t.title}</h1>
      <div class="topic-stats-row">
        <button class="btn-tool btn-mastered ${isDone ? 'active' : ''}" onclick="toggleDone('${t.id}')">
          ${isDone ? '✓ Mastered' : '○ Mark as Mastered'}
        </button>
      </div>
    </div>

    <div class="study-section">
      <h2 class="study-section-title"><span class="section-icon">🎯</span> 1. Start Here (Plain-English Intuition)</h2>
      <div class="ga-lesson-card accent-blue"><p>${t.startHere}</p></div>
    </div>

    <div class="study-section">
      <h2 class="study-section-title"><span class="section-icon">🧮</span> 2. Worked Toy Example (Step-by-Step)</h2>
      <div class="ga-lesson-card accent-emerald"><p>${t.toyExample}</p></div>
    </div>

    <div class="formula-hero-card">
      <div class="formula-card-top">
        <span class="formula-card-tag">📐 3. Core Equation</span>
        <div class="formula-actions">
          <button class="btn-subtle" onclick="document.getElementById('formula-box').classList.toggle('blurred')">
            ${isTestMode ? '👁️ Toggle Blur' : '🙈 Hide / Quiz'}
          </button>
        </div>
      </div>
      <div class="formula-display-box ${isTestMode ? 'blurred' : ''}" id="formula-box" onclick="this.classList.remove('blurred')">
        $$${t.formula}$$
      </div>
    </div>

    <div class="study-section">
      <h2 class="study-section-title"><span class="section-icon">🔤</span> Variable Breakdown</h2>
      <div class="variable-table-wrap">
        <table class="variable-table">
          <thead>
            <tr><th>Symbol</th><th>Meaning &amp; Role</th></tr>
          </thead>
          <tbody>
            ${t.variables.map(([sym, desc]) => `
              <tr>
                <td class="variable-symbol">$${sym}$</td>
                <td>${desc}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="study-section">
      <h2 class="study-section-title"><span class="section-icon">⚠️</span> 4. Common Pitfalls &amp; Defense Traps</h2>
      <div class="ga-lesson-card accent-amber"><p>${t.trap}</p></div>
    </div>

    <div class="study-section">
      <h2 class="study-section-title"><span class="section-icon">💡</span> 5. Active Recall Check</h2>
      <div class="ga-lesson-card accent-purple">
        <p><strong>Q:</strong> ${t.checkQ}</p>
        <button class="btn-subtle" style="margin-top: 0.75rem; padding: 0.45rem 0.85rem;" onclick="document.getElementById('recall-ans').style.display='block'; this.style.display='none';">Reveal Model Answer</button>
        <p id="recall-ans" style="display: none; margin-top: 0.85rem; color: var(--accent-emerald);"><strong>Model Answer:</strong> ${t.checkA}</p>
      </div>
    </div>

    <div class="topic-nav-footer">
      ${prevTopic ? `<button class="btn-nav-topic" onclick="selectTopic('${prevTopic.id}')">← ${prevTopic.step}. ${prevTopic.title}</button>` : '<span></span>'}
      ${nextTopic ? `<button class="btn-nav-topic" onclick="selectTopic('${nextTopic.id}')">${nextTopic.step}. ${nextTopic.title} →</button>` : '<span></span>'}
    </div>

    <div class="ga-kbd-hint">
      Tips: Press <strong>← / →</strong> for Prev/Next lesson • <strong>Ctrl/⌘+K</strong> to search • <strong>A− / A+</strong> for reading comfort
    </div>
  `;

  renderMathIn(reader);
  document.getElementById('study-main-scroll').scrollTo({ top: 0, behavior: 'smooth' });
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
  const kbdHint = document.getElementById('kbd-shortcut-hint');
  if (kbdHint) {
    kbdHint.textContent = /Mac|iPhone|iPad/i.test(navigator.platform) ? '⌘K' : 'Ctrl+K';
  }
  applyFontSize();
  updateThemeIcon();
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

  const searchInput = document.getElementById('study-search-input');
  searchInput.addEventListener('input', renderSidebar);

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

  document.getElementById('btn-font-dec').addEventListener('click', () => {
    readerFontSize = Math.max(14, readerFontSize - 1);
    applyFontSize();
  });

  document.getElementById('btn-font-inc').addEventListener('click', () => {
    readerFontSize = Math.min(20, readerFontSize + 1);
    applyFontSize();
  });

  document.getElementById('btn-theme-toggle').addEventListener('click', () => {
    const html = document.documentElement;
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    localStorage.setItem('ga_theme', next);
    updateThemeIcon();
  });

  const toggleBtn = document.getElementById('btn-sidebar-toggle');
  const sidebar = document.getElementById('study-sidebar');
  const backdrop = document.getElementById('study-backdrop');
  toggleBtn.addEventListener('click', () => {
    if (window.innerWidth <= 768) {
      const open = sidebar.classList.toggle('mobile-open');
      backdrop.classList.toggle('open', open);
      toggleBtn.setAttribute('aria-expanded', String(open));
    } else {
      const collapsed = sidebar.classList.toggle('collapsed');
      toggleBtn.setAttribute('aria-expanded', String(!collapsed));
    }
  });
  backdrop.addEventListener('click', closeMobileSidebar);

  document.addEventListener('keydown', e => {
    const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      searchInput.focus();
      return;
    }
    if (e.key === 'Escape') {
      if (inInput) {
        searchInput.value = '';
        searchInput.blur();
        renderSidebar();
      }
      closeMobileSidebar();
      return;
    }
    if (inInput) return;

    const idx = GA_TOPICS.findIndex(x => x.id === activeTopicId);
    if ((e.key === 'ArrowRight' || e.key === 'j') && idx < GA_TOPICS.length - 1) {
      selectTopic(GA_TOPICS[idx + 1].id);
    } else if ((e.key === 'ArrowLeft' || e.key === 'k') && idx > 0) {
      selectTopic(GA_TOPICS[idx - 1].id);
    }
  });
});
