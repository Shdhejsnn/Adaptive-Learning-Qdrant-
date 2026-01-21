from fastapi import APIRouter
from pydantic import BaseModel
from core.memory_store import retrieve_memory
from core.concept_memory import get_concept_memory
from core.llm import generate_explanation

router = APIRouter()


class ChatRequest(BaseModel):
    student_id: str
    subject: str
    class_number: int
    concept_id: str
    message: str


@router.post("/chat")
def chat(payload: ChatRequest):
    """
    Allow students to ask follow-up questions to the teacher 
    within the context of the chapter they're learning.
    """
    
    # Get the stored explanation for context
    concept_memory = get_concept_memory(payload.student_id, payload.concept_id)
    
    if not concept_memory:
        return {"response": "Please start learning this chapter first using the 'Start Learning' button."}
    
    stored_explanation = concept_memory.payload.get("explanation")
    
    if not stored_explanation:
        return {"response": "Please start learning this chapter first using the 'Start Learning' button."}
    
    # Retrieve NCERT content for the topic
    results = retrieve_memory(
        query_text=payload.message,
        subject=payload.subject.capitalize(),
        class_number=payload.class_number,
        limit=5
    )
    
    if not results:
        return {"response": "I don't have content for this topic yet."}
    
    ncert_context = "\n\n".join([r.payload["text"] for r in results])
    
    # Build conversation context
    conversation_context = f"""
You are a CBSE teacher who has already taught the student about this topic.

CHAPTER CONTEXT (what was already taught):
{stored_explanation}

NCERT CONTENT (for reference):
{ncert_context}

Student Follow-up Question:
{payload.message}

Answer the student's question using ONLY the chapter context and NCERT content provided above.
Keep your answer focused, clear, and suitable for a Class {payload.class_number} student.
"""
    
    from google import genai
    import os
    from dotenv import load_dotenv
    
    load_dotenv()
    client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
    
    response = client.models.generate_content(
        model="models/gemini-flash-latest",
        contents=conversation_context
    )
    
    return {"response": response.text.strip()}
