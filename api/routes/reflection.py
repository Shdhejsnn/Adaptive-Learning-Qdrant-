from fastapi import APIRouter
from agents.reflection_agent import ReflectionAgent

router = APIRouter()


@router.get("/reflection/{student_id}")
def reflection(student_id: str):
    agent = ReflectionAgent(student_id)
    return agent.reflect()
