from core.memory_store import retrieve_memory
from core.llm import generate_explanation
from core.concept_memory import get_explanation, get_concept_memory, store_explanation
from agents.reflection_agent import ReflectionAgent


class TeachingAgent:
    def __init__(self, subject: str, class_number: int):
        self.subject = subject.capitalize()
        self.class_number = class_number

    def teach(self, question: str, student_id: str, concept_id: str) -> str:
        # Check if explanation already exists for this concept
        cached_explanation = get_explanation(student_id, concept_id)
        if cached_explanation:
            return cached_explanation

        # -----------------------------
        # 1. Reflection-aware intent
        # -----------------------------
        reflector = ReflectionAgent(student_id)
        reflection = reflector.reflect()

        teaching_intent = "normal"

        if any(c["concept_id"] == concept_id for c in reflection["weak_concepts"]):
            teaching_intent = "remedial"
        elif any(c["concept_id"] == concept_id for c in reflection["stable_concepts"]):
            teaching_intent = "revision"

        # -----------------------------
        # 2. Retrieve NCERT memory
        # -----------------------------
        results = retrieve_memory(
            query_text=question,
            subject=self.subject,
            class_number=self.class_number,
            concept_id=concept_id,
            limit=50
        )

        if not results:
            return "I don’t have content for this topic yet."

        context = "\n\n".join([r.payload["text"] for r in results])

        # -----------------------------
        # 3. Teaching style by intent
        # -----------------------------
        if teaching_intent == "remedial":
            teaching_style = (
                "Explain very slowly and simply. "
                "Use analogies and examples. "
                "Assume the student is confused."
            )
        elif teaching_intent == "revision":
            teaching_style = (
                "Give a short recap focusing on key definitions. "
                "Do not over-explain."
            )
        else:
            teaching_style = (
                "Explain clearly with examples suitable for a Class 6 student."
            )

        # -----------------------------
        # 4. Generate explanation
        # -----------------------------
        explanation = generate_explanation(
            context=context,
            question=question,
            teaching_style=teaching_style
        )

        # Store the explanation for future reuse
        concept_memory = get_concept_memory(student_id, concept_id)
        if concept_memory:
            store_explanation(concept_memory, explanation)

        return explanation