import sqlite3
import json
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "neuralprep.db")


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def init_db():
    conn = get_db()
    c = conn.cursor()

    c.execute("""
        CREATE TABLE IF NOT EXISTS dashboard (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            total_topics INTEGER DEFAULT 0,
            questions_solved INTEGER DEFAULT 0,
            accuracy REAL DEFAULT 0,
            quiz_sessions INTEGER DEFAULT 0,
            streak_days INTEGER DEFAULT 0,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS topics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            subject TEXT NOT NULL,
            mastery REAL DEFAULT 0,
            questions_attempted INTEGER DEFAULT 0,
            correct INTEGER DEFAULT 0,
            status TEXT DEFAULT 'Not Started',
            content TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS study_plan (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            day TEXT NOT NULL,
            type TEXT NOT NULL,
            topic TEXT NOT NULL,
            completed INTEGER DEFAULT 0,
            plan_name TEXT DEFAULT 'AI Generated Plan',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS practice_questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            topic_title TEXT NOT NULL,
            question TEXT NOT NULL,
            difficulty TEXT NOT NULL,
            options TEXT NOT NULL,
            answer INTEGER NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS quiz_results (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            topic_title TEXT NOT NULL,
            total_questions INTEGER NOT NULL,
            correct_answers INTEGER NOT NULL,
            score REAL NOT NULL,
            completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS uploads (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            extracted_length INTEGER DEFAULT 0,
            topics_generated INTEGER DEFAULT 0,
            status TEXT DEFAULT 'processing',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS flashcards (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            topic_title TEXT NOT NULL,
            front TEXT NOT NULL,
            back TEXT NOT NULL,
            difficulty TEXT DEFAULT 'Medium',
            times_reviewed INTEGER DEFAULT 0,
            correct_count INTEGER DEFAULT 0,
            next_review TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS study_rooms (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            subject TEXT NOT NULL,
            description TEXT DEFAULT '',
            members INTEGER DEFAULT 1,
            max_members INTEGER DEFAULT 10,
            is_active INTEGER DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS mentor_chats (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Seed default study rooms if none exist
    existing_rooms = c.execute("SELECT COUNT(*) FROM study_rooms").fetchone()[0]
    if existing_rooms == 0:
        default_rooms = [
            ("GATE CSE Preparation", "Computer Science", "Preparing for GATE CSE 2026 — algorithms, OS, DBMS, networking", 5, 10),
            ("Database Masters", "Database Systems", "Deep dive into SQL, normalization, indexing, and transactions", 3, 8),
            ("OS Concepts Study Group", "Operating Systems", "CPU scheduling, memory management, file systems", 7, 12),
            ("Networking Ninjas", "Computer Networks", "TCP/IP, OSI model, routing protocols, and security", 4, 10),
        ]
        for name, subject, desc, members, max_m in default_rooms:
            c.execute(
                "INSERT INTO study_rooms (name, subject, description, members, max_members) VALUES (?,?,?,?,?)",
                (name, subject, desc, members, max_m)
            )

    conn.commit()
    conn.close()


# ─── Dashboard ───
def get_dashboard(conn):
    row = conn.execute("SELECT * FROM dashboard ORDER BY id DESC LIMIT 1").fetchone()
    if row:
        return dict(row)
    return {
        "total_topics": 0,
        "questions_solved": 0,
        "accuracy": 0,
        "quiz_sessions": 0,
        "streak_days": 0,
    }


def update_dashboard(conn):
    """Recalculate dashboard stats from actual data."""
    total_topics = conn.execute("SELECT COUNT(*) FROM topics").fetchone()[0]
    questions_solved = conn.execute("SELECT COALESCE(SUM(questions_attempted), 0) FROM topics").fetchone()[0]
    total_correct = conn.execute("SELECT COALESCE(SUM(correct), 0) FROM topics").fetchone()[0]
    accuracy = round((total_correct / questions_solved * 100), 1) if questions_solved > 0 else 0
    quiz_sessions = conn.execute("SELECT COUNT(*) FROM quiz_results").fetchone()[0]

    # Check if dashboard row exists
    existing = conn.execute("SELECT id FROM dashboard LIMIT 1").fetchone()
    if existing:
        conn.execute("""
            UPDATE dashboard SET total_topics=?, questions_solved=?, accuracy=?, 
            quiz_sessions=?, updated_at=CURRENT_TIMESTAMP WHERE id=?
        """, (total_topics, questions_solved, accuracy, quiz_sessions, existing[0]))
    else:
        conn.execute("""
            INSERT INTO dashboard (total_topics, questions_solved, accuracy, quiz_sessions, streak_days)
            VALUES (?, ?, ?, ?, 0)
        """, (total_topics, questions_solved, accuracy, quiz_sessions))
    conn.commit()


# ─── Topics ───
def get_all_topics(conn):
    rows = conn.execute("SELECT * FROM topics ORDER BY id").fetchall()
    return [dict(r) for r in rows]


def save_topics(conn, topics_list):
    """Clear old topics and insert new ones."""
    conn.execute("DELETE FROM topics")
    for t in topics_list:
        conn.execute(
            "INSERT INTO topics (title, subject, mastery, questions_attempted, correct, status, content) VALUES (?,?,?,?,?,?,?)",
            (t["title"], t["subject"], t.get("mastery", 0), t.get("questions_attempted", 0),
             t.get("correct", 0), t.get("status", "Not Started"), t.get("content", ""))
        )
    conn.commit()


def get_topic_by_title(conn, title):
    row = conn.execute("SELECT * FROM topics WHERE title=?", (title,)).fetchone()
    if row:
        return dict(row)
    return None


# ─── Study Plan ───
def get_study_plan(conn):
    rows = conn.execute("SELECT * FROM study_plan ORDER BY id").fetchall()
    return [dict(r) for r in rows]


def save_study_plan(conn, plan_days, plan_name="AI Generated Plan"):
    """Clear old plan and insert new one."""
    conn.execute("DELETE FROM study_plan")
    for d in plan_days:
        conn.execute(
            "INSERT INTO study_plan (day, type, topic, plan_name) VALUES (?,?,?,?)",
            (d.get("day", ""), d.get("type", "Learn"), d.get("topic") or "\u2014", plan_name)
        )
    conn.commit()


# ─── Practice Questions ───
def get_practice_questions(conn, topic_title=None):
    if topic_title:
        rows = conn.execute(
            "SELECT * FROM practice_questions WHERE topic_title=? ORDER BY id", (topic_title,)
        ).fetchall()
    else:
        rows = conn.execute("SELECT * FROM practice_questions ORDER BY topic_title, id").fetchall()

    # Group by topic
    result = {}
    for r in rows:
        r = dict(r)
        topic = r["topic_title"]
        if topic not in result:
            result[topic] = []
        result[topic].append({
            "id": r["id"],
            "question": r["question"],
            "difficulty": r["difficulty"],
            "options": json.loads(r["options"]),
            "answer": r["answer"],
        })
    return result


def save_practice_questions(conn, questions_dict):
    """Clear old questions and insert new ones."""
    conn.execute("DELETE FROM practice_questions")
    for topic_title, questions in questions_dict.items():
        for q in questions:
            conn.execute(
                "INSERT INTO practice_questions (topic_title, question, difficulty, options, answer) VALUES (?,?,?,?,?)",
                (topic_title, q["question"], q["difficulty"], json.dumps(q["options"]), q["answer"])
            )
    conn.commit()


# ─── Quiz Results ───
def save_quiz_result(conn, topic_title, total_questions, correct_answers):
    score = round((correct_answers / total_questions * 100), 1) if total_questions > 0 else 0
    conn.execute(
        "INSERT INTO quiz_results (topic_title, total_questions, correct_answers, score) VALUES (?,?,?,?)",
        (topic_title, total_questions, correct_answers, score)
    )

    # Update topic stats
    conn.execute("""
        UPDATE topics SET 
            questions_attempted = questions_attempted + ?,
            correct = correct + ?,
            mastery = CASE 
                WHEN (correct + ?) * 100.0 / (questions_attempted + ?) > 80 THEN (correct + ?) * 100.0 / (questions_attempted + ?)
                ELSE (correct + ?) * 100.0 / (questions_attempted + ?)
            END,
            status = CASE 
                WHEN (correct + ?) * 100.0 / (questions_attempted + ?) >= 80 THEN 'Mastered'
                WHEN (correct + ?) * 100.0 / (questions_attempted + ?) >= 50 THEN 'Revision'
                WHEN (questions_attempted + ?) > 0 THEN 'Learning'
                ELSE 'Not Started'
            END
        WHERE title = ?
    """, (total_questions, correct_answers,
          correct_answers, total_questions,
          correct_answers, total_questions,
          correct_answers, total_questions,
          correct_answers, total_questions,
          correct_answers, total_questions,
          total_questions,
          topic_title))
    conn.commit()

    # Mark matching study plan day as completed
    conn.execute("""
        UPDATE study_plan SET completed = 1 
        WHERE topic = ? AND completed = 0 AND type IN ('Learn', 'Test')
        AND id = (
            SELECT id FROM study_plan 
            WHERE topic = ? AND completed = 0 AND type IN ('Learn', 'Test')
            ORDER BY id LIMIT 1
        )
    """, (topic_title, topic_title))
    conn.commit()

    # Recalculate dashboard
    update_dashboard(conn)


def get_quiz_results(conn):
    rows = conn.execute("SELECT * FROM quiz_results ORDER BY completed_at DESC LIMIT 20").fetchall()
    return [dict(r) for r in rows]


# ─── Uploads ───
def save_upload(conn, filename, extracted_length, topics_generated):
    conn.execute(
        "INSERT INTO uploads (filename, extracted_length, topics_generated, status) VALUES (?,?,?,?)",
        (filename, extracted_length, topics_generated, "completed")
    )
    conn.commit()


def get_uploads(conn):
    rows = conn.execute("SELECT * FROM uploads ORDER BY created_at DESC").fetchall()
    return [dict(r) for r in rows]
