<h1 align="center">
  🧠 IntelliPrep — AI-Powered Exam Preparation Platform
</h1>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/FastAPI-0.110-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/Groq-LLaMA_3.3_70B-F55036?style=for-the-badge&logo=meta&logoColor=white" />
  <img src="https://img.shields.io/badge/SQLite-Database-003B57?style=for-the-badge&logo=sqlite&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" />
</p>

<p align="center">
  <b>IntelliPrep</b> transforms your study materials into a personalized AI learning engine. Upload any document — and instantly get AI-generated topics, study plans, practice questions, flash cards, and a smart tutor.
</p>

---

## ✨ Features

### 📂 Smart Document Processing
- Upload **PDF, DOCX, PPTX, TXT** files
- AI extracts content and auto-generates structured study data using **Groq LLaMA 3.3 70B**

### 🗺️ AI Study Plan Generator
- Personalized **14–21 day** study roadmaps
- Spaced-repetition scheduling: **Learn → Revise → Test → Rest**
- Regenerate plans based on exam name and duration

### 📚 Topics & Deep Dive
- Automatically identifies **8–12 key topics** per upload
- Each topic has detailed **300–500 word study notes** with markdown formatting
- Visual mastery tracking per topic

### 🎯 Practice & Quizzes
- **9 questions per topic** — 3 Easy, 3 Medium, 3 Hard
- Instant answer feedback with score tracking
- Quiz history saved to database

### 🤖 AI Mentor Chat
- Real-time chat tutor powered by **Groq LLM**
- Maintains conversation history for context-aware responses
- Explains concepts, solves doubts, and suggests strategies

### 🔍 PYQ Intelligence
- Analyses **Previous Year Question** patterns per topic
- Predicts high-frequency areas and upcoming exam trends
- Provides exam-specific tips and key focus areas

### 🃏 Flash Cards
- AI-generated **10 flash cards per topic**
- Front: question/concept | Back: detailed explanation
- Review tracking (correct/incorrect)

### 🏠 Collaborative Study Rooms
- Create and join virtual study rooms by subject
- Built-in **Pomodoro timer**, collaborative whiteboard, and group chat UI

### 📊 Analytics Dashboard
- Tracks: Topics covered, Questions solved, Accuracy %, Quiz sessions
- **Forgetting Curve** visualization (Ebbinghaus model)
- **Study Streak** tracker (Mon–Sun)

### 🌓 Light / Dark Mode
- One-click toggle between dark and light themes
- **Blue / Orange / Yellow** color palette throughout
- Preference persisted in `localStorage`

---

## 🔄 How It Works

```mermaid
flowchart TD
    A([👤 User]) -->|Uploads PDF/DOCX/PPTX/TXT| B[📂 Upload Endpoint\n/api/upload]

    B --> C[🔍 Text Extractor\nPyPDF2 / python-docx\npython-pptx / plain text]

    C -->|Extracted Text ≤ 15,000 chars| D[🤖 Groq LLM\nLLaMA 3.3 70B]

    D -->|Structured JSON response| E[(🗄️ SQLite Database)]

    E --> F[📚 Topics\n+ Study Notes]
    E --> G[🗓️ Study Plan\n14–21 Days]
    E --> H[🎯 Practice Questions\n3 Easy + 3 Med + 3 Hard]

    F --> I[📖 Topic Detail Page]
    G --> J[📅 Study Plan Page]
    H --> K[🧪 Practice / Quiz Page]

    A -->|Chat message| L[🤖 AI Mentor\n/api/mentor]
    L -->|Groq LLM Chat| L

    A -->|Select topic| M[🔍 PYQ Intelligence\n/api/pyq/:topic]
    M -->|Groq LLM Analysis| M

    A -->|Select topic| N[🃏 Flash Cards\n/api/flashcards/generate]
    N -->|Groq LLM Cards| N

    K -->|Submit score| O[📊 Analytics Dashboard\nStreak · Accuracy · Forgetting Curve]
    L --> O
    N --> O

    subgraph Frontend ["⚛️ React Frontend (Vite)"]
        I
        J
        K
        O
        P[🏠 Study Rooms]
        Q[🌓 Dark / Light Mode]
    end

    subgraph Backend ["🐍 FastAPI Backend"]
        B
        C
        D
        L
        M
        N
    end
```

---

## 🖥️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, React Router, Lucide Icons |
| **Styling** | Vanilla CSS with CSS Custom Properties (Dark/Light theme) |
| **Backend** | Python, FastAPI, Uvicorn |
| **AI / LLM** | Groq API — LLaMA 3.3 70B Versatile |
| **Database** | SQLite (via Python `sqlite3`) |
| **File Parsing** | PyPDF2, python-docx, python-pptx |
| **HTTP Client** | httpx (async-capable) |
| **Config** | python-dotenv |

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** ≥ 18 and npm
- **Python** ≥ 3.10
- A **Groq API Key** → [Get one free at console.groq.com](https://console.groq.com)

---

### 1️⃣ Clone the repo

```bash
git clone https://github.com/afrid0126/IntelliPrep.git
cd IntelliPrep
```

---

### 2️⃣ Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # macOS/Linux

# Install dependencies
pip install fastapi uvicorn httpx python-dotenv PyPDF2 python-docx python-pptx

# Create your .env file
echo GROQ_API_KEY=your_groq_api_key_here > .env

# Start the backend server
python main.py
```

Backend runs at: **http://localhost:8000**

---

### 3️⃣ Frontend Setup

```bash
# From the project root
npm install
npm run dev
```

Frontend runs at: **http://localhost:5173**

---

## 📁 Project Structure

```
IntelliPrep/
├── backend/
│   ├── main.py          # FastAPI app & all API endpoints
│   ├── database.py      # SQLite schema & query helpers
│   └── .env             # GROQ_API_KEY (not committed)
├── src/
│   ├── components/
│   │   └── Layout.jsx   # Sidebar + top-bar with theme toggle
│   ├── context/
│   │   └── ThemeContext.jsx  # Dark/Light mode context
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── Topics.jsx
│   │   ├── TopicDetail.jsx
│   │   ├── StudyPlan.jsx
│   │   ├── Practice.jsx
│   │   ├── Analytics.jsx
│   │   ├── Upload.jsx
│   │   ├── AIMentor.jsx
│   │   ├── PYQIntelligence.jsx
│   │   ├── FlashCards.jsx
│   │   └── StudyRooms.jsx
│   ├── index.css        # Full CSS design system (dark + light)
│   └── App.jsx          # Routes
├── index.html
├── vite.config.js
└── package.json
```

---

## 🔌 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/upload` | Upload file → generate all content |
| `GET` | `/api/dashboard` | Fetch dashboard stats |
| `GET` | `/api/topics` | List all topics |
| `GET` | `/api/topic/{title}` | Topic details & notes |
| `GET` | `/api/study-plan` | Current study plan |
| `POST` | `/api/regenerate-study-plan` | Generate new plan via AI |
| `GET` | `/api/practice` | Practice questions (filter by topic) |
| `POST` | `/api/quiz-result` | Submit quiz score |
| `POST` | `/api/mentor` | AI Mentor chat message |
| `GET` | `/api/mentor/history` | Chat history |
| `POST` | `/api/flashcards/generate` | Generate flash cards for topic |
| `GET` | `/api/flashcards` | Fetch all flash cards |
| `GET` | `/api/pyq/{topic_title}` | PYQ pattern analysis |
| `GET` | `/api/study-rooms` | List active study rooms |
| `POST` | `/api/study-rooms` | Create a new study room |

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss what you'd like to change.

---

## 📄 License

This project is licensed under the **MIT License**.

---

<p align="center">
  Built with ❤️ at <b>Malla Reddy University</b> · Hackathon 2026
</p>
<p align="center">
  <a href="https://github.com/afrid0126/IntelliPrep">⭐ Star this repo if it helped you!</a>
</p>
