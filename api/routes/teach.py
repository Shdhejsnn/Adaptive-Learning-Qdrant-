from fastapi import APIRouter
from pydantic import BaseModel
from agents.teaching_agent import TeachingAgent
from agents.memory_agent import MemoryAgent

router = APIRouter()


class TeachRequest(BaseModel):
    student_id: str
    subject: str
    class_number: int
    concept_id: str
    question: str


@router.post("/teach")
def teach(payload: TeachRequest):
    memory_agent = MemoryAgent(
        student_id=payload.student_id,
        subject=payload.subject.capitalize(),
        class_number=payload.class_number
    )

    # Ensure concept memory exists BEFORE teaching
    memory_agent._ensure_concept_memory(payload.concept_id)

    teaching_agent = TeachingAgent(
        subject=payload.subject,
        class_number=payload.class_number
    )

    explanation = teaching_agent.teach(
        question=payload.question,
        student_id=payload.student_id,
        concept_id=payload.concept_id
    )

    # Touch memory lifecycle
    memory_agent.on_explanation_given(payload.concept_id)

    return {"explanation": explanation}
