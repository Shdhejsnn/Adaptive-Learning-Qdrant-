from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from agents.teaching_agent import TeachingAgent
from agents.memory_agent import MemoryAgent
from agents.reflection_agent import ReflectionAgent
from agents.quiz_agent import QuizAgent
from api.catalog import (
    get_available_classes,
    get_available_subjects,
    get_available_chapters,
    get_revision_queue
)
from core.memory_store import retrieve_memory, init_memory_collection
from core.concept_memory import get_concept_memory, debug_get_concept_memory
from core.gamification import (
    init_gamification_collection,
    get_user_gamification_stats,
    create_gamification_stats,
    add_xp,
    update_streak,
    check_and_award_badges,
    BADGES
)

# --------------------------------------------------
# APP SETUP
# --------------------------------------------------

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],        # frontend access
    allow_credentials=True,
    allow_methods=["*"],        # POST, OPTIONS, etc
    allow_headers=["*"],
)

# Initialize collections on startup
@app.on_event("startup")
async def startup():
    init_memory_collection()
    init_gamification_collection()

# --------------------------------------------------
# REQUEST SCHEMA
# --------------------------------------------------

class TeachRequest(BaseModel):
    student_id: str
    subject: str
    class_number: int
    concept_id: str
    question: str


class QuizRequest(BaseModel):
    student_id: str
    subject: str
    class_number: int
    concept_id: str
    selected_option: str | None = None


class ChatRequest(BaseModel):
    student_id: str
    subject: str
    class_number: int
    concept_id: str
    message: str


# --------------------------------------------------
# API ENDPOINT
# --------------------------------------------------

@app.post("/api/teach")
def teach(request: TeachRequest):
    """
    Main teaching endpoint used by frontend
    """
    try:
        # Validate inputs
        student_id = str(request.student_id).strip()
        subject = str(request.subject).strip().lower()
        concept_id = str(request.concept_id).strip()
        question = str(request.question).strip()
        
        if not all([student_id, subject, concept_id, question]):
            raise HTTPException(status_code=400, detail="Missing required fields")

        # Initialize memory agent FIRST
        memory_agent = MemoryAgent(
            student_id=student_id,
            subject=subject.capitalize(),
            class_number=request.class_number
        )

        # Ensure concept memory exists BEFORE teaching
        memory_agent._ensure_concept_memory(concept_id)

        # Initialize teaching agent
        teaching_agent = TeachingAgent(
            subject=subject,
            class_number=request.class_number
        )

        reflection_agent = ReflectionAgent(student_id)

        # Teaching phase
        explanation = teaching_agent.teach(
            question=question,
            student_id=student_id,
            concept_id=concept_id
        )

        # Only update memory if explanation was successful (not the default error message)
        if explanation and "don't have content" not in explanation.lower():
            # Touch memory (explanation seen)
            memory_agent.on_explanation_given(concept_id)

        # Reflection report
        reflection = reflection_agent.reflect()

        # Return response to frontend
        return {
            "explanation": str(explanation) if explanation else "",
            "reflection": reflection
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in teach endpoint: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# --------------------------------------------------
# HEALTH CHECK (optional but useful)
# --------------------------------------------------

@app.post("/api/quiz")
def quiz(request: QuizRequest):
    """
    Quiz endpoint for generating MCQs and evaluating answers
    """
    quiz_agent = QuizAgent(
        subject=request.subject,
        class_number=request.class_number
    )

    memory_agent = MemoryAgent(
        student_id=request.student_id,
        subject=request.subject.capitalize(),
        class_number=request.class_number
    )

    mcq = quiz_agent.generate_mcq(request.concept_id)

    if request.selected_option:
        is_correct = quiz_agent.evaluate_mcq(
            request.selected_option,
            mcq["correct_option"]
        )

        if is_correct:
            memory_agent.on_answer_correct(request.concept_id)
        else:
            memory_agent.on_answer_wrong(request.concept_id)

        return {
            "question": mcq["question"],
            "options": mcq["options"],
            "correct": is_correct,
            "correct_option": mcq["correct_option"]
        }

    return mcq


@app.post("/api/chat")
def chat(request: ChatRequest):
    """
    Chat endpoint - allow students to ask follow-up questions 
    to the teacher within the context of the chapter they're learning.
    """
    try:
        student_id = str(request.student_id).strip()
        subject = str(request.subject).strip().lower()
        concept_id = str(request.concept_id).strip()
        message = str(request.message).strip()

        if not all([student_id, subject, concept_id, message]):
            raise HTTPException(status_code=400, detail="Missing required fields")

        # Get the stored explanation for context
        concept_memory = get_concept_memory(student_id, concept_id)
        
        if not concept_memory:
            return {
                "response": "Please start learning this chapter first using the 'Start Learning' button.",
                "error": True
            }
        
        stored_explanation = concept_memory.payload.get("explanation")
        
        if not stored_explanation:
            return {
                "response": "Please start learning this chapter first using the 'Start Learning' button.",
                "error": True
            }
        
        # Retrieve NCERT content for the topic
        results = retrieve_memory(
            query_text=message,
            subject=subject.capitalize(),
            class_number=request.class_number,
            limit=5
        )
        
        if not results:
            return {
                "response": "I don't have content for this topic yet.",
                "error": True
            }
        
        ncert_context = "\n\n".join([r.payload["text"] for r in results])
        
        # Build conversation context
        conversation_context = f"""
You are a CBSE teacher who has already taught the student about this topic.

CHAPTER CONTEXT (what was already taught):
{stored_explanation}

NCERT CONTENT (for reference):
{ncert_context}

Student Follow-up Question:
{message}

Answer the student's question using ONLY the chapter context and NCERT content provided above.
Keep your answer focused, clear, and suitable for a Class {request.class_number} student.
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
        
        return {"response": response.text.strip(), "error": False}
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in chat endpoint: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/reflection/{student_id}")
def reflection(student_id: str):
    """
    Get reflection/progress report for a student
    """
    agent = ReflectionAgent(student_id)
    return agent.reflect()


# --------------------------------------------------
# HEALTH CHECK (optional but useful)
# --------------------------------------------------

# --------------------------------------------------
# CATALOG ENDPOINTS (Dynamic Data)
# --------------------------------------------------

@app.get("/api/classes")
def get_classes():
    """Get all available classes"""
    return {"classes": get_available_classes()}


@app.get("/api/subjects/{class_number}")
def get_subjects(class_number: int):
    """Get all available subjects for a class"""
    return {"subjects": get_available_subjects(class_number)}


@app.get("/api/chapters/{class_number}/{subject}")
def get_chapters(class_number: int, subject: str):
    """Get all available chapters/concepts for a class and subject"""
    return {"chapters": get_available_chapters(class_number, subject)}


@app.get("/api/revision/{student_id}/{class_number}")
def get_revision(student_id: str, class_number: int):
    """Get revision queue for a student"""
    return {"revision_queue": get_revision_queue(student_id, class_number)}


@app.get("/api/orchestrate/{student_id}/{class_number}")
def orchestrate(student_id: str, class_number: int):
    """
    Orchestration endpoint - decides what the student should do next
    Returns recommended actions based on learning state
    """
    from agents.reflection_agent import ReflectionAgent
    
    agent = ReflectionAgent(student_id)
    reflection = agent.reflect()
    
    recommendations = []
    
    # Priority 1: Weak concepts
    if reflection.get("weak_concepts"):
        recommendations.append({
            "type": "practice",
            "priority": "high",
            "concepts": reflection["weak_concepts"][:3],
            "message": "Focus on these concepts that need more practice"
        })
    
    # Priority 2: Decaying concepts
    if reflection.get("decaying_concepts"):
        recommendations.append({
            "type": "revision",
            "priority": "medium",
            "concepts": reflection["decaying_concepts"][:2],
            "message": "Review these concepts you haven't seen in a while"
        })
    
    # Priority 3: Recommended next
    if reflection.get("recommended_next"):
        recommendations.append({
            "type": "learn",
            "priority": "low",
            "concepts": reflection["recommended_next"],
            "message": "Continue learning these new concepts"
        })
    
    return {
        "recommendations": recommendations,
        "summary": {
            "weak_count": len(reflection.get("weak_concepts", [])),
            "learning_count": len(reflection.get("learning_concepts", [])),
            "stable_count": len(reflection.get("stable_concepts", []))
        }
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/")
def root():
    return {"status": "Backend is running"}


# GAMIFICATION ENDPOINTS
# --------------------------------------------------

@app.get("/api/gamification/stats/{student_id}")
def get_gamification_stats(student_id: str):
    """Get gamification stats for a student"""
    stats_point = get_user_gamification_stats(student_id)
    
    if not stats_point:
        stats_point = create_gamification_stats(student_id)
    
    payload = stats_point.payload if stats_point else {}
    
    # Format badges with details
    badges_earned = []
    for badge_id in payload.get("badges_earned", []):
        if badge_id in BADGES:
            badges_earned.append({
                "id": badge_id,
                **BADGES[badge_id]
            })
    
    return {
        "total_xp": payload.get("total_xp", 0),
        "level": payload.get("level", 1),
        "current_streak": payload.get("current_streak", 0),
        "longest_streak": payload.get("longest_streak", 0),
        "concepts_learned": payload.get("concepts_learned", 0),
        "concepts_mastered": payload.get("concepts_mastered", 0),
        "quizzes_taken": payload.get("quizzes_taken", 0),
        "perfect_quizzes": payload.get("perfect_quizzes", 0),
        "badges_earned": badges_earned,
        "last_learning_date": payload.get("last_learning_date")
    }


@app.post("/api/gamification/record-learning/{student_id}")
def record_learning_session(student_id: str):
    """Record a learning session and update stats"""
    try:
        # Award XP
        stats = add_xp(student_id, 10, "learning")
        
        # Update streak
        stats = update_streak(student_id)
        
        # Check for badge awards
        awarded_badges = check_and_award_badges(student_id, stats)
        
        return {
            "success": True,
            "xp_gained": 10,
            "new_level": stats.get("level"),
            "badges_awarded": awarded_badges
        }
    except Exception as e:
        print(f"Error recording learning: {e}")
        return {
            "success": False,
            "error": str(e)
        }


@app.get("/api/gamification/badges")
def get_all_badges():
    """Get all available badges"""
    return {
        "badges": [
            {
                "id": badge_id,
                **badge_info
            }
            for badge_id, badge_info in BADGES.items()
        ]
    }


# DEBUG ENDPOINT
@app.get("/api/debug/memory/{student_id}/{concept_id}")
def debug_memory(student_id: str, concept_id: str):
    """Debug endpoint to see what's stored in concept memory"""
    memory = debug_get_concept_memory(student_id, concept_id)
    return {
        "student_id": student_id,
        "concept_id": concept_id,
        "memory": memory
    }


@app.get("/api/cached-explanation/{student_id}/{concept_id}")
def get_cached_explanation(student_id: str, concept_id: str):
    """
    Fast endpoint to get just the cached explanation if it exists.
    Returns empty if no explanation is cached.
    """
    from core.concept_memory import get_explanation
    
    explanation = get_explanation(student_id, concept_id)
    return {
        "explanation": explanation,
        "cached": explanation is not None
    }
