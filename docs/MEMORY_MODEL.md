# Memory Model v2 (Long-Term Learning Memory)

This model represents how learning is stored, evolved, and forgotten.
Memory is NOT chat history. It is structured intelligence.
## Memory Object (Concept-Level)

Each concept learned by a student is stored as ONE evolving memory object.

Fields:
- memory_type: concept_mastery
- student_id: string
- concept_id: string
- subject: string
- class: number

- attempts: integer
- correct_attempts: integer
- wrong_attempts: integer

- confidence_score: float (0.0 → 1.0)
- importance_score: float (0.0 → 1.0)

- status: enum
  - weak
  - learning
  - stable
  - archived

- last_result: enum
  - correct
  - wrong
  - null

- last_seen: ISO timestamp
## Confidence Score (Core Signal)

confidence_score is the single source of truth.

Rules:
- Starts at 0.3 for new concepts
- Reinforced on correct answers
- Penalized on wrong answers
- Decays over time without interaction
- Clamped between 0.0 and 1.0

No other metric overrides confidence.
## Lifecycle States

The system derives status ONLY from confidence_score.

Rules:
- confidence < 0.4  → weak
- 0.4 ≤ confidence < 0.75 → learning
- 0.75 ≤ confidence < 0.9 → stable
- confidence ≥ 0.9 → archived

Archived concepts are:
- Not shown often
- Used only for revision checks
## Memory Decay

If a concept is not interacted with for N days:

- confidence decreases gradually
- status may regress (stable → learning → weak)

This mimics human forgetting.

Decay Rules:
- Time-based
- Applied BEFORE any new interaction
- Never deletes memory
## Reinforcement

Correct answers:
- Increase confidence slightly
- Stronger boost if concept is weak

Wrong answers:
- Decrease confidence
- Stronger penalty if concept was stable

This prevents fake mastery.
## Why This Works

Most AI systems:
- Store chat logs
- Use sliding windows
- Forget arbitrarily

This system:
- Stores meaning, not text
- Evolves memory
- Decays naturally
- Separates knowledge from interaction

This enables real long-term learning.
