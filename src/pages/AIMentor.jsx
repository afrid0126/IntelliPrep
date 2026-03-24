import { useState, useEffect, useRef } from 'react';
import { Send, Trash2, Bot, User, Sparkles, Loader } from 'lucide-react';
import { sendMentorMessage, fetchMentorHistory, clearMentorHistory } from '../api';

export default function AIMentor() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchMentorHistory().then(msgs => {
      if (msgs && msgs.length > 0) setMessages(msgs);
    });
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setSending(true);
    try {
      const res = await sendMentorMessage(userMsg);
      setMessages(prev => [...prev, { role: 'assistant', content: res.reply }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: '⚠️ Sorry, I encountered an error. Please try again.' }]);
    }
    setSending(false);
  };

  const handleClear = async () => {
    await clearMentorHistory();
    setMessages([]);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestions = [
    "Explain the concept of normalization in databases",
    "What's the difference between TCP and UDP?",
    "Give me study tips for operating systems",
    "How do I prepare for software engineering exams?",
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <h1>AI Mentor</h1>
          <p>Your personal AI tutor — ask anything about your studies</p>
        </div>
        {messages.length > 0 && (
          <button className="btn btn-outline" onClick={handleClear}>
            <Trash2 size={14} /> Clear Chat
          </button>
        )}
      </div>

      <div className="mentor-container">
        <div className="mentor-chat">
          {messages.length === 0 ? (
            <div className="mentor-welcome">
              <div className="mentor-welcome-icon">
                <Bot size={40} />
              </div>
              <h2>Hi! I'm your AI Mentor 👋</h2>
              <p>Ask me anything about your study topics, exam strategies, or concepts you're struggling with.</p>
              <div className="mentor-suggestions">
                {suggestions.map((s, i) => (
                  <button key={i} className="mentor-suggestion" onClick={() => { setInput(s); }}>
                    <Sparkles size={12} /> {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mentor-messages">
              {messages.map((msg, i) => (
                <div key={i} className={`mentor-msg ${msg.role}`}>
                  <div className="mentor-msg-avatar">
                    {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                  </div>
                  <div className="mentor-msg-content">
                    <div className="mentor-msg-role">{msg.role === 'user' ? 'You' : 'AI Mentor'}</div>
                    <div className="mentor-msg-text">{msg.content}</div>
                  </div>
                </div>
              ))}
              {sending && (
                <div className="mentor-msg assistant">
                  <div className="mentor-msg-avatar"><Bot size={16} /></div>
                  <div className="mentor-msg-content">
                    <div className="mentor-msg-role">AI Mentor</div>
                    <div className="mentor-msg-text mentor-typing">
                      <Loader size={14} className="spin" /> Thinking...
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          )}
        </div>

        <div className="mentor-input-bar">
          <input
            type="text"
            placeholder="Ask your AI mentor anything..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sending}
          />
          <button className="mentor-send-btn" onClick={handleSend} disabled={sending || !input.trim()}>
            <Send size={18} />
          </button>
        </div>
      </div>
    </>
  );
}
