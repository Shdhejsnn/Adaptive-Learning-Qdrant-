from fastapi import APIRouter
from pydantic import BaseModel
from agents.quiz_agent import QuizAgent
from agents.memory_agent import MemoryAgent

router = APIRouter()


class QuizRequest(BaseModel):
    student_id: str
    subject: str
    class_number: int
    concept_id: str
    selected_option: str | None = None


@router.post("/quiz")
def quiz(payload: QuizRequest):
    quiz_agent = QuizAgent(
        subject=payload.subject,
        class_number=payload.class_number
    )

    memory_agent = MemoryAgent(
        student_id=payload.student_id,
        subject=payload.subject.capitalize(),
        class_number=payload.class_number
    )

    mcq = quiz_agent.generate_mcq(payload.concept_id)

    if payload.selected_option:
        is_correct = quiz_agent.evaluate_mcq(
            payload.selected_option,
            mcq["correct_option"]
        )

        if is_correct:
            memory_agent.on_answer_correct(payload.concept_id)
        else:
            memory_agent.on_answer_wrong(payload.concept_id)

        return {
            "question": mcq["question"],
            "options": mcq["options"],
            "correct": is_correct,
            "correct_option": mcq["correct_option"]
        }

    return mcq
