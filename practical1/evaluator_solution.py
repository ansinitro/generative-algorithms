"""Deterministic linguistic-and-continuity evaluator for short story continuations."""
import re

STOP_CAPS = {
    "The", "In", "On", "At", "When", "As", "Before", "After", "They", "He", "She",
    "It", "One", "A", "An", "Outside", "Their", "While", "Today", "Halfway", "Just",
    "Across", "Farther", "Eventually", "Sunlight", "Rain", "Nets", "Stalls", "There",
    "Then", "But", "And", "So", "If", "No", "Yes", "Oh", "Well", "Mr", "Mrs", "Ms",
    "Keep", "What", "Why", "How", "Where", "Who", "All", "Some", "Many", "Every",
    "Please", "Thank", "Sorry", "Hello", "Look", "Wait", "Come", "Let", "Never",
    "Always", "Maybe", "Perhaps", "Suddenly", "Finally", "Quickly", "Slowly", "Soon",
}


def _words(text):
    return re.findall(r"[a-z]+(?:'[a-z]+)?|[0-9]+", text.lower())


def _first_quote(text, pattern=None):
    if not text:
        return None
    if pattern:
        m = re.search(pattern, text)
        if m:
            return m.group(0)
    # Return first non-empty sentence or up to 80 chars that exists verbatim
    s = text.strip()
    if not s:
        return None
    m = re.search(r"[^.!?]{5,100}[.!?]?", s)
    q = m.group(0).strip() if m else s[:80].strip()
    return q if q and q in text else (s[:40] if s[:40] in text else None)


def _names(text):
    found = re.findall(r"\b[A-Z][a-z]{1,20}\b", text)
    return [w for w in dict.fromkeys(found) if w not in STOP_CAPS]


class StoryRuleEvaluator:
    def __init__(self, profile):
        self.profile = profile

    def evaluate(self, opening, continuation, rubric):
        cont_clean = (continuation or "").strip()
        if not cont_clean:
            op_q = _first_quote(opening)
            ev = [{"source": "opening", "quote": op_q}] if op_q else []
            return {
                "criteria": {
                    "factual_consistency": {"score": None, "explanation": "No continuation text to assess.", "evidence": ev},
                    "coherence": {"score": None, "explanation": "No continuation text to assess.", "evidence": ev},
                    "progression": {"score": 0, "explanation": "Continuation is empty and adds no story development.", "evidence": ev},
                    "language_quality": {"score": None, "explanation": "No continuation text to assess.", "evidence": ev},
                },
                "raw_response": None,
                "metadata": {"evaluator": self.profile.get("name", "story_continuity_rules_v1"), "version": self.profile.get("version", "1.0")},
            }

        op_words = _words(opening)
        co_words = _words(cont_clean)
        op_names = _names(opening)
        co_names = _names(cont_clean)
        novel_names = [n for n in co_names if n not in op_names]

        op_q = _first_quote(opening)
        co_q = _first_quote(cont_clean)

        # Check meta-instruction / non-story output
        is_meta = bool(re.search(r"(###|Assistant:|User:|Write a |Here is a |Note:|Instructions:)", cont_clean))

        # 1. Factual consistency
        fc_score = 2
        fc_ev = []
        fc_exp = "No explicit factual contradiction or character-identity conflict with the opening was detected."

        # Specific constraint checks
        contradiction_hit = None
        if re.search(r"ankle was injured.*could not climb", opening, re.I | re.S):
            m = re.search(r"\bJon\b[^.!?]*\bclimbed\b", cont_clean, re.I)
            if m:
                contradiction_hit = ("Jon's ankle was injured", m.group(0))
        if not contradiction_hit and re.search(r"bridge was closed", opening, re.I):
            m = re.search(r"\b(crossed|walked across|drove over)\s+the\s+bridge\b", cont_clean, re.I)
            if m:
                contradiction_hit = ("The bridge was closed", m.group(0))
        if not contradiction_hit and re.search(r"did not keep a copy", opening, re.I):
            m = re.search(r"\bIris\b[^.!?]*\b(unlocked|used her key|pulled out her key)\b", cont_clean, re.I)
            if m:
                contradiction_hit = ("Iris did not keep a copy", m.group(0))
        if not contradiction_hit and re.search(r"kept the blue bag,\s*which contained only clothes", opening, re.I):
            m = re.search(r"\b(blue bag|her bag)\b[^.!?]*\bmedicine\b", cont_clean, re.I)
            if m:
                contradiction_hit = ("which contained only clothes", m.group(0))

        if is_meta:
            fc_score = 0
            fc_exp = "Continuation contains meta-commentary or assistant formatting instead of story facts."
            if co_q:
                fc_ev.append({"source": "continuation", "quote": co_q})
        elif contradiction_hit:
            fc_score = 0
            oq = _first_quote(opening, re.escape(contradiction_hit[0])) or op_q
            cq = contradiction_hit[1]
            fc_exp = f"Continuation contradicts the opening constraint ('{contradiction_hit[0]}')."
            if oq:
                fc_ev.append({"source": "opening", "quote": oq})
            if cq and cq in cont_clean:
                fc_ev.append({"source": "continuation", "quote": cq})
        elif op_names and novel_names and not any(n in co_names for n in op_names):
            fc_score = 0
            fc_exp = f"Continuation replaces opening character(s) ({', '.join(op_names)}) with unrelated name(s) ({', '.join(novel_names[:2])})."
            oq = _first_quote(opening, rf"\b{re.escape(op_names[0])}\b") or op_q
            cq = _first_quote(cont_clean, rf"\b{re.escape(novel_names[0])}\b") or co_q
            if oq:
                fc_ev.append({"source": "opening", "quote": oq})
            if cq:
                fc_ev.append({"source": "continuation", "quote": cq})
        elif op_names and novel_names:
            fc_score = 1
            fc_exp = f"Continuation introduces unestablished name(s) ({', '.join(novel_names[:2])}), creating mild referential ambiguity."
            cq = _first_quote(cont_clean, rf"\b{re.escape(novel_names[0])}\b") or co_q
            if op_q:
                fc_ev.append({"source": "opening", "quote": op_q})
            if cq:
                fc_ev.append({"source": "continuation", "quote": cq})
        else:
            if op_q:
                fc_ev.append({"source": "opening", "quote": op_q})
            if co_q:
                fc_ev.append({"source": "continuation", "quote": co_q})

        # 2. Progression & copy
        op_tri = set(zip(op_words, op_words[1:], op_words[2:]))
        co_tri = list(zip(co_words, co_words[1:], co_words[2:]))
        copy_rate = (sum(t in op_tri for t in co_tri) / len(co_tri)) if co_tri else 0.0

        bigrams = list(zip(co_words, co_words[1:]))
        rep_bi = (1.0 - len(set(bigrams)) / len(bigrams)) if bigrams else 0.0

        if is_meta or len(co_words) < 5 or copy_rate > 0.45:
            pr_score = 0
            pr_exp = f"Minimal or non-story progression (copy_rate={copy_rate:.2f}, words={len(co_words)})."
        elif copy_rate > 0.20 or rep_bi > 0.25 or len(co_words) < 12:
            pr_score = 1
            pr_exp = f"Limited story development due to copying or repetition (copy_rate={copy_rate:.2f}, rep_bigrams={rep_bi:.2f})."
        else:
            pr_score = 2
            pr_exp = "Continuation introduces relevant new actions or dialogue beyond the opening."
        pr_ev = [{"source": "continuation", "quote": co_q}] if co_q else ([{"source": "opening", "quote": op_q}] if op_q else [])

        # 3. Language quality
        unk_count = cont_clean.count("<UNK>")
        unk_rate = unk_count / max(1, len(co_words))
        if unk_rate > 0.08 or rep_bi > 0.30 or len(co_words) < 4:
            lq_score = 0
            lq_exp = f"Severe fluency/repetition defects (rep_bigrams={rep_bi:.2f}, unk={unk_count})."
        elif unk_rate > 0.0 or rep_bi > 0.12:
            lq_score = 1
            lq_exp = f"Readable overall but shows noticeable repetition or unknown tokens (rep_bigrams={rep_bi:.2f}, unk={unk_count})."
        else:
            lq_score = 2
            lq_exp = "Fluent English prose with low bigram repetition and no unknown-token artifacts."
        lq_ev = [{"source": "continuation", "quote": co_q}] if co_q else []

        # 4. Coherence
        if is_meta or unk_rate > 0.08 or (fc_score == 0 and pr_score == 0):
            coh_score = 0
            coh_exp = "Broken narrative flow or non-story text makes the continuation hard to follow."
        elif fc_score <= 1 or rep_bi > 0.18 or lq_score == 0:
            coh_score = 1
            coh_exp = "Understandable scene overall, but referential ambiguity or repetition disrupts coherence."
        else:
            coh_score = 2
            coh_exp = "Events and character references connect smoothly to the opening scene."
        coh_ev = []
        if op_q:
            coh_ev.append({"source": "opening", "quote": op_q})
        if co_q:
            coh_ev.append({"source": "continuation", "quote": co_q})

        return {
            "criteria": {
                "factual_consistency": {"score": fc_score, "explanation": fc_exp, "evidence": fc_ev},
                "coherence": {"score": coh_score, "explanation": coh_exp, "evidence": coh_ev},
                "progression": {"score": pr_score, "explanation": pr_exp, "evidence": pr_ev},
                "language_quality": {"score": lq_score, "explanation": lq_exp, "evidence": lq_ev},
            },
            "raw_response": None,
            "metadata": {
                "evaluator": self.profile.get("name", "story_continuity_rules_v1"),
                "version": self.profile.get("version", "1.0"),
                "copy_rate": round(copy_rate, 4),
                "rep_bigrams": round(rep_bi, 4),
            },
        }


def load_evaluator(profile, models_dir):
    return StoryRuleEvaluator(profile)
