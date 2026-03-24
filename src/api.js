const API_BASE = "http://localhost:8000/api";

export async function fetchDashboard() {
  const res = await fetch(`${API_BASE}/dashboard`);
  if (!res.ok) return null;
  return res.json();
}

export async function fetchTopics() {
  const res = await fetch(`${API_BASE}/topics`);
  if (!res.ok) return [];
  return res.json();
}

export async function fetchStudyPlan() {
  const res = await fetch(`${API_BASE}/study-plan`);
  if (!res.ok) return null;
  return res.json();
}

export async function fetchPracticeQuestions(topic = null) {
  const url = topic ? `${API_BASE}/practice?topic=${encodeURIComponent(topic)}` : `${API_BASE}/practice`;
  const res = await fetch(url);
  if (!res.ok) return {};
  return res.json();
}

export async function uploadFile(file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE}/upload`, { method: "POST", body: formData });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Upload failed" }));
    throw new Error(err.detail || "Upload failed");
  }
  return res.json();
}

export async function submitQuizResult(topicTitle, totalQuestions, correctAnswers) {
  const res = await fetch(`${API_BASE}/quiz-result`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      topic_title: topicTitle,
      total_questions: totalQuestions,
      correct_answers: correctAnswers,
    }),
  });
  if (!res.ok) throw new Error("Failed to save quiz result");
  return res.json();
}

export async function fetchQuizResults() {
  const res = await fetch(`${API_BASE}/quiz-results`);
  if (!res.ok) return [];
  return res.json();
}

export async function regenerateStudyPlan(exam, duration, hoursPerDay) {
  const res = await fetch(`${API_BASE}/regenerate-study-plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ exam, duration, hours_per_day: hoursPerDay }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Failed to generate plan" }));
    throw new Error(err.detail || "Failed to generate plan");
  }
  return res.json();
}

export async function addTopic(title, subject) {
  const res = await fetch(`${API_BASE}/add-topic`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, subject }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Failed to add topic" }));
    throw new Error(err.detail || "Failed to add topic");
  }
  return res.json();
}

export async function generateQuestions(topicTitle) {
  const res = await fetch(`${API_BASE}/generate-questions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic_title: topicTitle }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Failed to generate questions" }));
    throw new Error(err.detail || "Failed to generate questions");
  }
  return res.json();
}

export async function fetchTopicDetail(title) {
  const res = await fetch(`${API_BASE}/topic/${encodeURIComponent(title)}`);
  if (!res.ok) return null;
  return res.json();
}

// ─── AI MENTOR ───
export async function sendMentorMessage(message) {
  const res = await fetch(`${API_BASE}/mentor`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  if (!res.ok) throw new Error("Failed to get AI response");
  return res.json();
}

export async function fetchMentorHistory() {
  const res = await fetch(`${API_BASE}/mentor/history`);
  if (!res.ok) return [];
  return res.json();
}

export async function clearMentorHistory() {
  const res = await fetch(`${API_BASE}/mentor/history`, { method: "DELETE" });
  return res.json();
}

// ─── FLASH CARDS ───
export async function fetchFlashcards(topic = null) {
  const url = topic ? `${API_BASE}/flashcards?topic=${encodeURIComponent(topic)}` : `${API_BASE}/flashcards`;
  const res = await fetch(url);
  if (!res.ok) return [];
  return res.json();
}

export async function generateFlashcards(topicTitle) {
  const res = await fetch(`${API_BASE}/flashcards/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic_title: topicTitle }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Failed to generate flashcards" }));
    throw new Error(err.detail || "Failed to generate flashcards");
  }
  return res.json();
}

export async function reviewFlashcard(cardId, correct) {
  const res = await fetch(`${API_BASE}/flashcards/${cardId}/review?correct=${correct}`, { method: "POST" });
  return res.json();
}

// ─── STUDY ROOMS ───
export async function fetchStudyRooms() {
  const res = await fetch(`${API_BASE}/study-rooms`);
  if (!res.ok) return [];
  return res.json();
}

export async function createStudyRoom(name, subject, description = "") {
  const res = await fetch(`${API_BASE}/study-rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, subject, description }),
  });
  if (!res.ok) throw new Error("Failed to create room");
  return res.json();
}

export async function joinStudyRoom(roomId) {
  const res = await fetch(`${API_BASE}/study-rooms/${roomId}/join`, { method: "POST" });
  return res.json();
}

// ─── UPLOADS ───
export async function fetchUploads() {
  const res = await fetch(`${API_BASE}/uploads`);
  if (!res.ok) return [];
  return res.json();
}

// ─── PYQ INTELLIGENCE ───
export async function fetchPYQAnalysis(topicTitle) {
  const res = await fetch(`${API_BASE}/pyq/${encodeURIComponent(topicTitle)}`);
  if (!res.ok) throw new Error("Failed to get PYQ analysis");
  return res.json();
}
