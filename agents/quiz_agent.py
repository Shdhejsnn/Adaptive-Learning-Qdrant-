from core.memory_store import retrieve_memory
import random


class QuizAgent:
    def __init__(self, subject: str, class_number: int):
        self.subject = subject
        self.class_number = class_number

    def generate_mcq(self, concept_id: str):
        """
        Generate MCQ STRICTLY from NCERT memory.
        No LLM usage. Fully deterministic.
        """

        # Fetch relevant NCERT memory
        results = retrieve_memory(
            query_text=concept_id.replace("_", " "),
            subject=self.subject,
            class_number=self.class_number,
            limit=3
        )

        if not results:
            raise ValueError("No NCERT memory found for MCQ generation")

        text = " ".join(r.payload["text"] for r in results)

        # Very simple rule-based MCQ (for now)
        if "iron" in text.lower() and "nickel" in text.lower():
            question = "Which of the following materials are attracted towards a magnet?"

            options = {
                "A": "Iron",
                "B": "Wood",
                "C": "Plastic",
                "D": "Glass"
            }

            correct_option = "A"

        else:
            # Fallback MCQ
            question = "Which statement is correct based on the NCERT text?"

            options = {
                "A": "All materials are attracted to magnets",
                "B": "Only some materials are attracted to magnets",
                "C": "Magnets attract plastic",
                "D": "Magnets attract wood"
            }

            correct_option = "B"

        return {
            "question": question,
            "options": options,
            "correct_option": correct_option
        }

    def evaluate_mcq(self, selected_option: str, correct_option: str) -> bool:
        return selected_option == correct_option
