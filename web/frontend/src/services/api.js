const API_BASE_URL = "http://localhost:8000/api";

// Student context management
export function getStudentContext() {
  const stored = localStorage.getItem("studentContext");
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      return null;
    }
  }
  return null;
}

export function saveStudentContext(context) {
  localStorage.setItem("studentContext", JSON.stringify(context));
}

export function getStudentId() {
  const context = getStudentContext();
  return context?.student_id || "S001";
}

export function getClassNumber() {
  const context = getStudentContext();
  return context?.class_number || 6;
}

export function logoutStudent() {
  localStorage.removeItem("studentContext");
}

// Helper function for API calls
async function apiCall(endpoint, options = {}) {
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    },
    ...options
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`API request failed: ${res.status} ${errorText}`);
  }

  return res.json();
}

// Catalog endpoints (dynamic data)
export async function getClasses() {
  return apiCall("/classes");
}

export async function getSubjects(classNumber) {
  return apiCall(`/subjects/${classNumber}`);
}

export async function getChapters(classNumber, subject) {
  return apiCall(`/chapters/${classNumber}/${subject}`);
}

export async function getRevisionQueue() {
  const context = getStudentContext();
  if (!context) throw new Error("Student context not set");
  return apiCall(`/revision/${context.student_id}/${context.class_number}`);
}

export async function getOrchestration() {
  const context = getStudentContext();
  if (!context) throw new Error("Student context not set");
  return apiCall(`/orchestrate/${context.student_id}/${context.class_number}`);
}

// Get cached explanation if available (without teaching)
export async function getCachedExplanation(subject, conceptId) {
  const context = getStudentContext();
  if (!context) throw new Error("Student context not set");
  
  try {
    const response = await apiCall(`/cached-explanation/${context.student_id}/${conceptId}`);
    
    // Check if explanation exists
    if (response.cached && response.explanation) {
      return {
        explanation: response.explanation,
        cached: true
      };
    }
    
    return null;
  } catch (err) {
    // If endpoint fails, just return null
    return null;
  }
}

// Get explanation for a concept
export async function getExplanation(subject, conceptId, question) {
  const context = getStudentContext();
  if (!context) throw new Error("Student context not set");
  
  // Ensure all values are primitive types (no circular refs, no objects)
  const payload = {
    student_id: String(context.student_id || ""),
    subject: String(subject || ""),
    class_number: Number(context.class_number || 6),
    concept_id: String(conceptId || ""),
    question: String(question || `Explain ${String(conceptId || "").replace(/_/g, " ")}`)
  };
  
  return apiCall("/teach", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

// Get quiz for a concept
export async function getQuiz(subject, conceptId, selectedOption = null) {
  const context = getStudentContext();
  if (!context) throw new Error("Student context not set");
  
  // Ensure all values are primitive types
  const payload = {
    student_id: String(context.student_id || ""),
    subject: String(subject || ""),
    class_number: Number(context.class_number || 6),
    concept_id: String(conceptId || "")
  };

  if (selectedOption !== null && selectedOption !== undefined) {
    payload.selected_option = String(selectedOption);
  }

  return apiCall("/quiz", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

// Chat with teacher about a concept
export async function chatWithTeacher(subject, conceptId, message) {
  const context = getStudentContext();
  if (!context) throw new Error("Student context not set");
  
  const payload = {
    student_id: String(context.student_id || ""),
    subject: String(subject || ""),
    class_number: Number(context.class_number || 6),
    concept_id: String(conceptId || ""),
    message: String(message || "")
  };

  return apiCall("/chat", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

// Get reflection/progress report
export async function getReflection() {
  const context = getStudentContext();
  if (!context) throw new Error("Student context not set");
  return apiCall(`/reflection/${context.student_id}`);
}

// Get concept status from reflection data
export function getConceptStatus(reflection, conceptId) {
  if (!reflection) return null;

  const allConcepts = [
    ...reflection.weak_concepts || [],
    ...reflection.learning_concepts || [],
    ...reflection.stable_concepts || []
  ];

  const concept = allConcepts.find(c => c.concept_id === conceptId);
  
  if (!concept) {
    // Not yet studied - check if it's in reflection's recommended
    const isRecommended = reflection.recommended_next?.some(
      c => c.concept_id === conceptId
    );
    return { status: "new", confidence: 0, isRecommended };
  }

  // Determine status from confidence
  const confidence = concept.confidence || 0;
  let status = "new";
  if (confidence < 0.4) status = "weak";
  else if (confidence < 0.75) status = "learning";
  else if (confidence < 0.9) status = "stable";
  else status = "archived";

  return {
    status,
    confidence,
    attempts: concept.attempts || 0
  };
}

// Gamification endpoints
export async function getGamificationStats(studentId) {
  return apiCall(`/gamification/stats/${studentId}`);
}

export async function recordLearningSession(studentId) {
  return apiCall(`/gamification/record-learning/${studentId}`, {
    method: "POST"
  });
}

export async function getAllBadges() {
  return apiCall("/gamification/badges");
}

// Legacy function for compatibility
export async function askQuestion(payload) {
  return getExplanation(
    payload.subject,
    payload.concept_id,
    payload.question
  );
}