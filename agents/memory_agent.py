from core.concept_memory import (
    get_concept_memory,
    create_concept_memory,
    update_concept_memory
)


class MemoryAgent:
    def __init__(self, student_id, subject, class_number):
        self.student_id = student_id
        self.subject = subject
        self.class_number = class_number

    def _ensure_concept_memory(self, concept_id):
        memory = get_concept_memory(self.student_id, concept_id)
        if memory is None:
            create_concept_memory(
                self.student_id,
                self.subject,
                self.class_number,
                concept_id
            )
            memory = get_concept_memory(self.student_id, concept_id)
        return memory

    def get_confidence(self, concept_id) -> float:
        memory = self._ensure_concept_memory(concept_id)
        return memory.payload.get("confidence_score", 0.3)

    def on_explanation_given(self, concept_id):
        self._ensure_concept_memory(concept_id)

    def on_answer_correct(self, concept_id):
        memory = self._ensure_concept_memory(concept_id)
        update_concept_memory(memory, was_correct=True)

    def on_answer_wrong(self, concept_id):
        memory = self._ensure_concept_memory(concept_id)
        update_concept_memory(memory, was_correct=False)
