import { useState, useRef } from 'react';
import { Upload as UploadIcon, FileText, CheckCircle, Loader, AlertCircle } from 'lucide-react';
import { uploadFile } from '../api';
import { useNavigate } from 'react-router-dom';

export default function Upload() {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(0);
  const fileInput = useRef(null);
  const navigate = useNavigate();

  const handleFiles = async (fileList) => {
    const f = fileList[0];
    if (!f) return;

    setFile(f);
    setProcessing(true);
    setResult(null);
    setError(null);
    setProgress(10);

    // Simulate progress while waiting for API
    const progressInterval = setInterval(() => {
      setProgress(p => Math.min(p + 5, 85));
    }, 500);

    try {
      const data = await uploadFile(f);
      clearInterval(progressInterval);
      setProgress(100);
      setResult(data);
    } catch (err) {
      clearInterval(progressInterval);
      setProgress(0);
      setError(err.message || "Upload failed. Make sure the backend is running.");
    }
    setProcessing(false);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Upload</h1>
          <p>Upload study materials for AI-powered analysis</p>
        </div>
      </div>

      <div
        className={`upload-area${dragging ? ' dragging' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => !processing && fileInput.current?.click()}
      >
        <input
          ref={fileInput}
          type="file"
          accept=".pdf,.docx,.txt,.pptx"
          style={{ display: 'none' }}
          onChange={e => e.target.files.length && handleFiles(e.target.files)}
        />
        <div className="upload-icon"><UploadIcon size={28} /></div>
        <h3>Drag & drop your study materials</h3>
        <p>or <span className="browse-link">browse files</span> to upload</p>
        <div className="upload-formats">
          <span className="format-badge">PDF</span>
          <span className="format-badge">DOCX</span>
          <span className="format-badge">PPTX</span>
          <span className="format-badge">TXT</span>
        </div>
      </div>

      {/* File progress */}
      {file && (
        <div className="upload-progress">
          <div className="upload-file-item">
            <div className="upload-file-icon"><FileText size={20} /></div>
            <div className="upload-file-info">
              <h4>{file.name}</h4>
              <div className="upload-bar">
                <div className="upload-bar-fill" style={{ width: `${progress}%` }} />
              </div>
              {processing && (
                <span style={{ fontSize: 11, color: '#8b8ba3', marginTop: 4, display: 'block' }}>
                  {progress < 30 ? 'Extracting text...' : progress < 70 ? 'Generating with AI...' : 'Saving to database...'}
                </span>
              )}
            </div>
            {processing ? (
              <Loader size={18} style={{ color: '#7c3aed', animation: 'spin 1s linear infinite' }} />
            ) : result ? (
              <CheckCircle size={18} style={{ color: '#22c55e' }} />
            ) : error ? (
              <AlertCircle size={18} style={{ color: '#ef4444' }} />
            ) : null}
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{ maxWidth: 700, margin: '20px auto' }}>
          <div className="stat-card" style={{ flexDirection: 'column', gap: 12, borderColor: '#ef4444' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertCircle size={18} style={{ color: '#ef4444' }} />
              <span style={{ fontWeight: 600, color: '#ef4444' }}>Error</span>
            </div>
            <p style={{ fontSize: 13, color: '#8b8ba3' }}>{error}</p>
            <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={() => { setFile(null); setError(null); }}>
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* Success */}
      {result && (
        <div style={{ maxWidth: 700, margin: '20px auto' }}>
          <div className="stat-card" style={{ flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle size={18} style={{ color: '#22c55e' }} />
              <span style={{ fontWeight: 600, color: '#22c55e' }}>Processing Complete — Data Saved to Database!</span>
            </div>
            <p style={{ fontSize: 13, color: '#8b8ba3', lineHeight: 1.5 }}>
              Successfully extracted text and generated study materials using AI.
              All data has been stored in the database.
            </p>
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, color: '#5a5a72' }}>📄 {result.extracted_length?.toLocaleString()} characters extracted</span>
              <span style={{ fontSize: 12, color: '#5a5a72' }}>📚 {result.topics_generated} topics generated</span>
              <span style={{ fontSize: 12, color: '#5a5a72' }}>❓ {result.questions_generated} questions created</span>
              <span style={{ fontSize: 12, color: '#5a5a72' }}>📅 {result.study_plan_days} day study plan</span>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <button className="btn btn-primary" onClick={() => navigate('/')}>View Dashboard</button>
              <button className="btn btn-outline" onClick={() => navigate('/topics')}>View Topics</button>
              <button className="btn btn-outline" onClick={() => navigate('/practice')}>Start Practice</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </>
  );
}
