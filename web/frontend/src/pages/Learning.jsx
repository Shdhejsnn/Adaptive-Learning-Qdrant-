import { useState } from "react";
import { askTeach, getQuiz } from "../services/api";

export default function Learning() {
  const [explanation, setExplanation] = useState("");
  const [quiz, setQuiz] = useState(null);

  async function startLearning() {
    const data = await askTeach({
      student_id: "S001",
      subject: "science",
      class_number: 6,
      concept_id: "magnetic_materials",
      question: "Explain magnetic and non-magnetic materials"
    });

    setExplanation(data.explanation);
  }

  async function loadQuiz() {
    const q = await getQuiz({
      student_id: "S001",
      subject: "science",
      class_number: 6,
      concept_id: "magnetic_materials"
    });

    setQuiz(q);
  }

  return (
    <div style={{ padding: 20 }}>
      <button onClick={startLearning}>Start Learning</button>

      {explanation && (
        <>
          <h3>Explanation</h3>
          <p>{explanation}</p>
          <button onClick={loadQuiz}>Take Quiz</button>
        </>
      )}

      {quiz && (
        <>
          <h3>{quiz.question}</h3>
          {Object.entries(quiz.options).map(([k, v]) => (
            <div key={k}>{k}. {v}</div>
          ))}
        </>
      )}
    </div>
  );
}
