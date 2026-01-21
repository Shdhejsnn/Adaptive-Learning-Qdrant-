from agents.teaching_agent import TeachingAgent
from agents.memory_agent import MemoryAgent
from agents.quiz_agent import QuizAgent
from agents.reflection_agent import ReflectionAgent


if __name__ == "__main__":
    student_id = "S001"
    subject = "science"
    class_number = 6
    concept_id = "magnetic_materials"

    teaching_agent = TeachingAgent(subject, class_number)
    memory_agent = MemoryAgent(student_id, subject.capitalize(), class_number)
    quiz_agent = QuizAgent(subject, class_number)
    reflection_agent = ReflectionAgent(student_id)

    # -------------------------
    # Teaching phaseC
    # -------------------------
    explanation = teaching_agent.teach(
        question="Explain magnetic and non-magnetic materials",
        student_id=student_id,
        concept_id=concept_id
    )

    print("\n=== TEACHER EXPLANATION ===\n")
    print(explanation)

    # Memory event: explanation given
    memory_agent.on_explanation_given(concept_id)

    # -------------------------
    # Quiz phase
    # -------------------------
    print("\n=== QUIZ TIME ===\n")

    mcq = quiz_agent.generate_mcq(concept_id)

    print(mcq["question"])
    for key, value in mcq["options"].items():
        print(f"{key}. {value}")

    student_choice = input("\nEnter your option (A/B/C/D): ").strip().upper()

    is_correct = quiz_agent.evaluate_mcq(
        selected_option=student_choice,
        correct_option=mcq["correct_option"]
    )

    if is_correct:
        print("\n✅ Correct answer!")
        memory_agent.on_answer_correct(concept_id)
    else:
        print(f"\n❌ Incorrect. Correct answer was {mcq['correct_option']}")
        memory_agent.on_answer_wrong(concept_id)

    # -------------------------
    # Reflection phase (AFTER learning)
    # -------------------------
    reflection_report = reflection_agent.reflect()

    print("\n=== REFLECTION REPORT ===")
    print("Weak concepts:", reflection_report["weak_concepts"])
    print("Stable concepts:", reflection_report["stable_concepts"])
