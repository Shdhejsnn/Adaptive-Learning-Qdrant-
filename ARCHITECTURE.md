# System Architecture

The system is composed of independent agents.
Each agent has a single responsibility and must not overlap.

Agents communicate only through data, not assumptions.
## Core Agents (Frozen)
### 1. TeachingAgent

Responsibility:
- Explains concepts to the student.

Inputs:
- Student question
- Retrieved source content
- Student memory state

Outputs:
- Explanation text only

Rules:
- Must use ONLY retrieved source content
- Must adapt explanation depth to memory confidence
- Must never access raw databases directly
- Must never update memory

### 2. MemoryAgent

Responsibility:
- Maintains long-term learning memory.

Inputs:
- Student ID
- Concept ID
- Learning events (correct, wrong, seen)

Outputs:
- Memory object (confidence, status, lifecycle)

Rules:
- Owns all memory lifecycle logic
- Applies decay, reinforcement, and status changes
- Must never generate text
- Must never teach or quiz

### 3. QuizAgent

Responsibility:
- Tests conceptual understanding.

Inputs:
- Concept ID
- Source content

Outputs:
- One question per attempt
- Clear correctness signal

Rules:
- Questions must be grounded in source
- No trick questions
- No adaptive teaching logic
- Must not modify memory directly

### 4. ReflectionAgent

Responsibility:
- Analyzes learning patterns over time.

Inputs:
- Student memory objects

Outputs:
- Weak concepts
- Stable concepts
- Learning insights

Rules:
- Must not teach
- Must not quiz
- Must not change memory directly
- Only observes and reports

### 5. Orchestrator (Implicit)

Responsibility:
- Controls flow between agents.

Rules:
- Calls agents in correct order
- Passes data explicitly
- Does not contain business logic
