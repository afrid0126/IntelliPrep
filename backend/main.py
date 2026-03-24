import os
import json
import tempfile
import re
import httpx
from contextlib import asynccontextmanager
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

from database import (
    init_db, get_db,
    get_dashboard, update_dashboard,
    get_all_topics, save_topics, get_topic_by_title,
    get_study_plan, save_study_plan,
    get_practice_questions, save_practice_questions,
    save_quiz_result, get_quiz_results,
    save_upload, get_uploads,
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB on startup
    init_db()
    yield

app = FastAPI(title="NeuralPrep AI Backend", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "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")


# ─── MASTER PROMPT ───
MASTER_PROMPT = """You are an AI exam prep assistant. Given the following extracted text from study materials, generate a comprehensive JSON response with EXACTLY this structure:

{{
  "dashboard": {{
    "total_topics": <number of topics you generate>,
    "questions_solved": 0,
    "accuracy": 0,
    "quiz_sessions": 0,
    "streak_days": 0
  }},
  "topics": [
    {{
      "title": "<specific topic title from the content>",
      "subject": "<broader subject area>",
      "mastery": 0,
      "questions_attempted": 0,
      "correct": 0,
      "status": "Not Started",
      "content": "<DETAILED study notes for this topic. Write 300-500 words covering: key concepts, definitions, important points, examples, and how the topic connects to other topics. Use clear headings with ## and bullet points with - for readability. Make it comprehensive enough for a student to learn from.>"
    }}
  ],
  "study_plan": [
    {{
      "day": "Day 1",
      "type": "Learn",
      "topic": "<topic title matching one from topics array>"
    }}
  ],
  "practice_questions": {{
    "<exact topic title>": [
      {{
        "question": "<clear question text>",
        "difficulty": "Easy",
        "options": ["option A", "option B", "option C", "option D"],
        "answer": 0
      }}
    ]
  }}
}}

RULES:
- Generate 8-12 topics from the content
- For each topic, write a DETAILED "content" field with 300-500 words of study notes using markdown formatting (## headings, - bullet points, **bold** for key terms)
- Generate a 14-21 day study plan with types: Learn, Revise, Test, Rest
- Generate 9 practice questions per topic with exactly 4 options each
- IMPORTANT: For EACH topic, generate EXACTLY 3 Easy questions, 3 Medium questions, and 3 Hard questions. Each question MUST have its difficulty field set accordingly.
- Easy questions: basic recall and definitions
- Medium questions: application and understanding
- Hard questions: analysis, problem-solving, and tricky edge cases
- answer must be the index (0-3) of the correct option
- Respond ONLY with valid JSON. No markdown, no explanation, no code fences.

EXTRACTED TEXT:
---
{text}
---"""


# ─── TEXT EXTRACTION ───
def extract_text_from_file(filepath: str, filename: str) -> str:
    ext = filename.lower().rsplit('.', 1)[-1]

    if ext == 'txt':
        with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
            return f.read()
    elif ext == 'pdf':
        try:
            import PyPDF2
            with open(filepath, 'rb') as f:
                reader = PyPDF2.PdfReader(f)
                return "\n".join(page.extract_text() or "" for page in reader.pages)
        except ImportError:
            raise HTTPException(500, "PyPDF2 not installed")
    elif ext == 'docx':
        try:
            import docx
            doc = docx.Document(filepath)
            return "\n".join(p.text for p in doc.paragraphs)
        except ImportError:
            raise HTTPException(500, "python-docx not installed")
    elif ext == 'pptx':
        try:
            from pptx import Presentation
            prs = Presentation(filepath)
            text_parts = []
            for slide in prs.slides:
                for shape in slide.shapes:
                    if hasattr(shape, "text"):
                        text_parts.append(shape.text)
            return "\n".join(text_parts)
        except ImportError:
            raise HTTPException(500, "python-pptx not installed")
    else:
        raise HTTPException(400, f"Unsupported file format: .{ext}")


# ─── GROQ API CALL ───
def call_groq(prompt):
    """Call Groq API and handle potential JSON errors with robust cleaning."""
    if not GROQ_API_KEY:
        raise HTTPException(500, "GROQ_API_KEY environment variable not set.")

    response = httpx.post(
        "https://api.groq.com/openai/v1/chat/completions",
        headers={
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json",
        },
        json={
            "model": "llama-3.3-70b-versatile",
            "messages": [
                {"role": "system", "content": "You are a helpful AI that generates structured JSON for exam preparation. ALWAYS respond with valid, balanced JSON only. Never include extra text, explanations, or trailing commas."},
                {"role": "user", "content": prompt},
            ],
            "temperature": 0.5, # Lower temperature for more stable JSON
            "max_tokens": 8000,
        },
        timeout=180.0,
    )

    if response.status_code != 200:
        raise HTTPException(500, f"Groq API error: {response.text}")

    content = response.json()["choices"][0]["message"]["content"].strip()

    def clean_json(s):
        """Clean common LLM JSON formatting errors."""
        # 1. Remove markdown code blocks if present
        if s.startswith("```"):
            s = re.sub(r'^```(?:json)?\s*', '', s)
            s = re.sub(r'\s*```$', '', s)
        
        # 2. Try to find the first `{` and last `}` to strip any leading/trailing garbage
        start = s.find('{')
        end = s.rfind('}')
        if start != -1 and end != -1:
            s = s[start:end+1]
        
        # 3. Handle specific common syntax errors like trailing commas before closing braces/brackets
        s = re.sub(r',\s*([\}\]])', r'\1', s)
        return s

    # First attempt: standard parse
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        # Second attempt: cleaned parse
        try:
            cleaned = clean_json(content)
            return json.loads(cleaned)
        except json.JSONDecodeError as e:
            print(f"DEBUG: JSON CLEANING FAILED: {str(e)}")
            print(f"DEBUG: FULL CONTENT START: {content[:200]}...")
            print(f"DEBUG: FULL CONTENT END: {content[-200:]}...")
            # If it still fails, it might be a truncated response or a fundamental syntax issue
            raise HTTPException(500, f"AI returned invalid JSON: {str(e)}")


# ═══════════════════════════════════════════
# API ENDPOINTS
# ═══════════════════════════════════════════

# ─── Health ───
@app.get("/api/health")
def health():
    return {"status": "ok", "groq_configured": bool(GROQ_API_KEY)}


# ─── Upload & Generate ───
@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):
    """Upload a file → extract text → send to Groq → save everything to DB."""
    suffix = '.' + file.filename.rsplit('.', 1)[-1]
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name

    try:
        # Extract text
        text = extract_text_from_file(tmp_path, file.filename)
        if not text.strip():
            raise HTTPException(400, "No text could be extracted from the file")

        # Truncate if too long
        if len(text) > 15000:
            text = text[:15000]

        # Call Groq LLM
        prompt = MASTER_PROMPT.format(text=text)
        result = call_groq(prompt)

        # Save everything to database
        conn = get_db()
        try:
            # Save topics
            if "topics" in result:
                save_topics(conn, result["topics"])

            # Save study plan
            if "study_plan" in result:
                save_study_plan(conn, result["study_plan"], "AI Generated Plan")

            # Save practice questions
            if "practice_questions" in result:
                save_practice_questions(conn, result["practice_questions"])

            # Update dashboard stats
            update_dashboard(conn)

            # Log the upload
            topics_count = len(result.get("topics", []))
            save_upload(conn, file.filename, len(text), topics_count)

            return {
                "success": True,
                "filename": file.filename,
                "extracted_length": len(text),
                "topics_generated": topics_count,
                "questions_generated": sum(len(qs) for qs in result.get("practice_questions", {}).values()),
                "study_plan_days": len(result.get("study_plan", [])),
            }
        finally:
            conn.close()
    finally:
        os.unlink(tmp_path)


# ─── Dashboard ───
@app.get("/api/dashboard")
def api_dashboard():
    conn = get_db()
    try:
        data = get_dashboard(conn)
        return data
    finally:
        conn.close()


# ─── Topics ───
@app.get("/api/topics")
def api_topics():
    conn = get_db()
    try:
        return get_all_topics(conn)
    finally:
        conn.close()


# ─── Topic Detail ───
@app.get("/api/topic/{title}")
def api_topic_detail(title: str):
    conn = get_db()
    try:
        topic = get_topic_by_title(conn, title)
        if not topic:
            raise HTTPException(404, "Topic not found")
        return topic
    finally:
        conn.close()


# ─── Study Plan ───
@app.get("/api/study-plan")
def api_study_plan():
    conn = get_db()
    try:
        days = get_study_plan(conn)
        return {
            "name": days[0]["plan_name"] if days else "No Plan",
            "total_days": len(days),
            "completed_days": sum(1 for d in days if d.get("completed")),
            "hours_per_day": 4,
            "days": days,
        }
    finally:
        conn.close()


# ─── Practice Questions ───
@app.get("/api/practice")
def api_practice(topic: Optional[str] = None):
    conn = get_db()
    try:
        return get_practice_questions(conn, topic)
    finally:
        conn.close()


# ─── Submit Quiz Result ───
class QuizSubmission(BaseModel):
    topic_title: str
    total_questions: int
    correct_answers: int

@app.post("/api/quiz-result")
def api_submit_quiz(submission: QuizSubmission):
    conn = get_db()
    try:
        save_quiz_result(conn, submission.topic_title, submission.total_questions, submission.correct_answers)
        return {"success": True, "message": "Quiz result saved"}
    finally:
        conn.close()


# ─── Quiz History ───
@app.get("/api/quiz-results")
def api_quiz_results():
    conn = get_db()
    try:
        return get_quiz_results(conn)
    finally:
        conn.close()


# ─── Uploads History ───
@app.get("/api/uploads")
def api_uploads():
    conn = get_db()
    try:
        return get_uploads(conn)
    finally:
        conn.close()


# ─── Regenerate Study Plan ───
class StudyPlanRequest(BaseModel):
    exam: str = "GATE CSE"
    duration: int = 14
    hours_per_day: int = 4

STUDY_PLAN_PROMPT = """You are an AI exam prep assistant. Generate a study plan as a JSON array.

The student is preparing for: {exam}
Duration: {duration} days, {hours_per_day} hours per day.

Available topics to schedule:
{topics_list}

Generate a JSON response with EXACTLY this structure:
{{
  "study_plan": [
    {{"day": "Day 1", "type": "Learn", "topic": "<topic from the list>"}},
    {{"day": "Day 2", "type": "Revise", "topic": "<topic from the list>"}},
    {{"day": "Day 3", "type": "Test", "topic": "<topic from the list>"}},
    {{"day": "Day 4", "type": "Rest", "topic": "—"}}
  ]
}}

RULES:
- Generate exactly {duration} days
- Use types: Learn, Revise, Test, Rest
- Distribute topics evenly with spaced repetition
- Include Rest days every 3-5 days
- Respond ONLY with valid JSON. No markdown, no explanation.
"""

@app.post("/api/regenerate-study-plan")
def api_regenerate_study_plan(req: StudyPlanRequest):
    conn = get_db()
    try:
        topics = get_all_topics(conn)
        if not topics:
            raise HTTPException(400, "No topics found. Please upload study materials first.")

        topics_list = "\n".join(f"- {t['title']} ({t['subject']})" for t in topics)
        prompt = STUDY_PLAN_PROMPT.format(
            exam=req.exam, duration=req.duration,
            hours_per_day=req.hours_per_day, topics_list=topics_list
        )
        result = call_groq(prompt)

        plan_days = result.get("study_plan", [])
        if not plan_days:
            raise HTTPException(500, "AI did not generate a valid study plan")

        plan_name = f"{req.exam} - {req.duration} Day Plan"
        save_study_plan(conn, plan_days, plan_name)

        return {"success": True, "plan_name": plan_name, "total_days": len(plan_days)}
    finally:
        conn.close()


# ─── Add Topic ───
class AddTopicRequest(BaseModel):
    title: str
    subject: str

@app.post("/api/add-topic")
def api_add_topic(req: AddTopicRequest):
    conn = get_db()
    try:
        conn.execute(
            "INSERT INTO topics (title, subject, mastery, questions_attempted, correct, status) VALUES (?,?,?,?,?,?)",
            (req.title, req.subject, 0, 0, 0, "Not Started")
        )
        conn.commit()
        update_dashboard(conn)
        return {"success": True, "message": f"Topic '{req.title}' added"}
    finally:
        conn.close()


# ─── Generate Questions for a Topic ───
class GenerateQuestionsRequest(BaseModel):
    topic_title: str

QUESTIONS_PROMPT = """Generate exactly 9 practice questions for the topic: "{topic_title}"

Respond with EXACTLY this JSON structure:
{{
  "questions": [
    {{
      "question": "<clear question text>",
      "difficulty": "Easy",
      "options": ["option A", "option B", "option C", "option D"],
      "answer": 0
    }}
  ]
}}

RULES:
- Generate EXACTLY 9 questions with exactly 4 options each
- MUST include EXACTLY 3 Easy, 3 Medium, and 3 Hard questions
- Easy questions: basic recall, definitions, simple facts
- Medium questions: application, comparison, understanding concepts
- Hard questions: analysis, problem-solving, tricky scenarios, edge cases
- Set the "difficulty" field to exactly "Easy", "Medium", or "Hard" for each question
- answer must be the index (0-3) of the correct option
- Respond ONLY with valid JSON. No markdown, no explanation.
"""

@app.post("/api/generate-questions")
def api_generate_questions(req: GenerateQuestionsRequest):
    conn = get_db()
    try:
        prompt = QUESTIONS_PROMPT.format(topic_title=req.topic_title)
        result = call_groq(prompt)

        questions = result.get("questions", [])
        if not questions:
            raise HTTPException(500, "AI did not generate valid questions")

        # Save to DB (append, don't replace all)
        for q in questions:
            conn.execute(
                "INSERT INTO practice_questions (topic_title, question, difficulty, options, answer) VALUES (?,?,?,?,?)",
                (req.topic_title, q["question"], q["difficulty"], json.dumps(q["options"]), q["answer"])
            )
        conn.commit()

        return {"success": True, "topic": req.topic_title, "questions_generated": len(questions)}
    finally:
        conn.close()


# ─── AI MENTOR CHAT ───
class MentorMessage(BaseModel):
    message: str

MENTOR_SYSTEM = """You are NeuralPrep AI Mentor — a friendly, encouraging exam preparation tutor.
You help students understand concepts, solve doubts, suggest study strategies, and motivate them.
Keep responses concise (2-4 paragraphs max). Use markdown formatting for clarity.
If asked about a specific topic, provide clear explanations with examples."""

@app.post("/api/mentor")
def api_mentor_chat(msg: MentorMessage):
    conn = get_db()
    try:
        # Get recent chat history for context
        rows = conn.execute("SELECT role, content FROM mentor_chats ORDER BY id DESC LIMIT 10").fetchall()
        history = [{"role": r["role"], "content": r["content"]} for r in reversed(rows)]

        # Save user message
        conn.execute("INSERT INTO mentor_chats (role, content) VALUES (?, ?)", ("user", msg.message))
        conn.commit()

        # Build messages for Groq
        import httpx
        messages = [{"role": "system", "content": MENTOR_SYSTEM}] + history + [{"role": "user", "content": msg.message}]

        response = httpx.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"},
            json={"model": "llama-3.3-70b-versatile", "messages": messages, "temperature": 0.7, "max_tokens": 1500},
            timeout=60.0,
        )

        if response.status_code != 200:
            raise HTTPException(500, f"Groq API error: {response.text}")

        reply = response.json()["choices"][0]["message"]["content"]

        # Save assistant reply
        conn.execute("INSERT INTO mentor_chats (role, content) VALUES (?, ?)", ("assistant", reply))
        conn.commit()

        return {"reply": reply}
    finally:
        conn.close()


@app.get("/api/mentor/history")
def api_mentor_history():
    conn = get_db()
    try:
        rows = conn.execute("SELECT role, content, created_at FROM mentor_chats ORDER BY id").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@app.delete("/api/mentor/history")
def api_clear_mentor_history():
    conn = get_db()
    try:
        conn.execute("DELETE FROM mentor_chats")
        conn.commit()
        return {"success": True}
    finally:
        conn.close()


# ─── FLASH CARDS ───
FLASHCARD_PROMPT = """Generate 10 flashcards for the topic: "{topic_title}"

Respond with EXACTLY this JSON structure:
{{
  "flashcards": [
    {{
      "front": "<question or concept on front of card>",
      "back": "<answer or explanation on back of card>",
      "difficulty": "Easy"
    }}
  ]
}}

RULES:
- Generate exactly 10 flashcards
- Mix difficulties: Easy, Medium, Hard
- Front should be a clear question or key term
- Back should be a concise but complete answer
- Respond ONLY with valid JSON. No markdown, no explanation.
"""

@app.post("/api/flashcards/generate")
def api_generate_flashcards(req: GenerateQuestionsRequest):
    conn = get_db()
    try:
        prompt = FLASHCARD_PROMPT.format(topic_title=req.topic_title)
        result = call_groq(prompt)
        cards = result.get("flashcards", [])
        if not cards:
            raise HTTPException(500, "AI did not generate valid flashcards")

        for c_item in cards:
            conn.execute(
                "INSERT INTO flashcards (topic_title, front, back, difficulty) VALUES (?,?,?,?)",
                (req.topic_title, c_item["front"], c_item["back"], c_item.get("difficulty", "Medium"))
            )
        conn.commit()
        return {"success": True, "topic": req.topic_title, "cards_generated": len(cards)}
    finally:
        conn.close()


@app.get("/api/flashcards")
def api_flashcards(topic: Optional[str] = None):
    conn = get_db()
    try:
        if topic:
            rows = conn.execute("SELECT * FROM flashcards WHERE topic_title=? ORDER BY id", (topic,)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM flashcards ORDER BY topic_title, id").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@app.post("/api/flashcards/{card_id}/review")
def api_review_flashcard(card_id: int, correct: bool = True):
    conn = get_db()
    try:
        if correct:
            conn.execute("UPDATE flashcards SET times_reviewed = times_reviewed + 1, correct_count = correct_count + 1 WHERE id=?", (card_id,))
        else:
            conn.execute("UPDATE flashcards SET times_reviewed = times_reviewed + 1 WHERE id=?", (card_id,))
        conn.commit()
        return {"success": True}
    finally:
        conn.close()


# ─── STUDY ROOMS ───
class CreateRoomRequest(BaseModel):
    name: str
    subject: str
    description: str = ""

@app.get("/api/study-rooms")
def api_study_rooms():
    conn = get_db()
    try:
        rows = conn.execute("SELECT * FROM study_rooms WHERE is_active=1 ORDER BY created_at DESC").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@app.post("/api/study-rooms")
def api_create_study_room(req: CreateRoomRequest):
    conn = get_db()
    try:
        conn.execute(
            "INSERT INTO study_rooms (name, subject, description) VALUES (?,?,?)",
            (req.name, req.subject, req.description)
        )
        conn.commit()
        return {"success": True, "message": f"Room '{req.name}' created"}
    finally:
        conn.close()


@app.post("/api/study-rooms/{room_id}/join")
def api_join_room(room_id: int):
    conn = get_db()
    try:
        conn.execute("UPDATE study_rooms SET members = members + 1 WHERE id=? AND members < max_members", (room_id,))
        conn.commit()
        return {"success": True}
    finally:
        conn.close()


# ─── PYQ INTELLIGENCE ───
PYQ_PROMPT = """You are an AI exam analysis expert. Analyze previous year question patterns for: "{topic_title}"

Respond with EXACTLY this JSON structure:
{{
  "analysis": {{
    "frequency": "<how often this topic appears: High/Medium/Low>",
    "importance": <1-10 score>,
    "trend": "<Increasing/Stable/Decreasing>",
    "common_question_types": ["<type1>", "<type2>", "<type3>"],
    "key_areas": ["<area1>", "<area2>", "<area3>"],
    "prediction": "<brief prediction for upcoming exams>",
    "tips": ["<tip1>", "<tip2>", "<tip3>"]
  }}
}}

Respond ONLY with valid JSON.
"""

@app.get("/api/pyq/{topic_title}")
def api_pyq_analysis(topic_title: str):
    prompt = PYQ_PROMPT.format(topic_title=topic_title)
    result = call_groq(prompt)
    analysis = result.get("analysis", result)
    return {"topic": topic_title, "analysis": analysis}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

