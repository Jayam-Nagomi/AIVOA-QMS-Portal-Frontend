import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Sparkles,
  UploadCloud,
  FileText,
  Send,
  RefreshCw,
  Save,
  AlertCircle,
  Calendar,
  CheckCircle2,
  HelpCircle,
  BrainCircuit,
  Plus,
  User,
  ShieldCheck
} from 'lucide-react';
import { type RootState, type AppDispatch } from '../store';
import {
  updateFormField,
  resetForm,
  addChatMessage,
  extractComplaintData,
  saveComplaint,
  checkBackendHealth,
  sendChatMessage
} from '../store/complaintSlice';

const LogComplaintForm: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Select values from store
  const form = useSelector((state: RootState) => state.complaint.form);
  const backendConnected = useSelector((state: RootState) => state.complaint.backendConnected);
  const extractionProgress = useSelector((state: RootState) => state.complaint.extractionProgress);
  const isExtracting = useSelector((state: RootState) => state.complaint.isExtracting);
  const copilotChat = useSelector((state: RootState) => state.complaint.copilotChat);
  const error = useSelector((state: RootState) => state.complaint.error);
  const loading = useSelector((state: RootState) => state.complaint.loading);
  const isTyping = useSelector((state: RootState) => state.complaint.isTyping);

  // Local state
  const [chatInput, setChatInput] = useState('');
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [isAttachmentMenuOpen, setIsAttachmentMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Auto scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [copilotChat, isTyping]);

  // Health check on mount and interval
  useEffect(() => {
    dispatch(checkBackendHealth());
    const interval = setInterval(() => {
      dispatch(checkBackendHealth());
    }, 5000);
    return () => clearInterval(interval);
  }, [dispatch]);

  // Form field change handler
  const handleInputChange = (field: keyof typeof form, value: string) => {
    dispatch(updateFormField({ field, value }));
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcessing(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileProcessing(e.target.files[0]);
    }
  };

  const handleFileProcessing = async (file: File) => {
    // Read local file as text for extraction
    const reader = new FileReader();
    reader.onload = async (e) => {
      const text = e.target?.result as string;
      if (text) {
        dispatch(addChatMessage({ role: 'user', content: `Uploaded document: ${file.name}` }));
        dispatch(extractComplaintData(text));
      }
    };
    reader.readAsText(file);
  };

  // Paste Text handler
  const handlePasteSubmit = () => {
    if (pastedText.trim()) {
      dispatch(addChatMessage({ role: 'user', content: `Pasted complaint text: "${pastedText.slice(0, 100)}..."` }));
      dispatch(extractComplaintData(pastedText));
      setIsPasteModalOpen(false);
      setPastedText('');
    }
  };

  // Chat message submit handler
  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMessage = chatInput;
    setChatInput('');
    dispatch(sendChatMessage(userMessage));
  };

  // Save/Submit Form handler
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(saveComplaint(form))
      .unwrap()
      .then(() => {
        setToast({ message: 'Complaint saved successfully!', type: 'success' });
        setTimeout(() => setToast(null), 3000);
      })
      .catch((err) => {
        setToast({ message: err.message || 'Failed to save complaint', type: 'error' });
        setTimeout(() => setToast(null), 3000);
      });
  };

  return (
    <div className="main-layout">
      {/* LEFT PANE - Complaint Form */}
      <form onSubmit={handleFormSubmit} className="pane animate-fade-in" id="complaint-form-pane">
        <div className="form-header">
          <div className="form-title">
            <h1 id="main-title">Log Customer Complaint</h1>
            <p>API & FDF Quality Assurance Module</p>
          </div>
          <span className="badge-pending">Pending Triage</span>
        </div>

        {/* Section 1: Origin & Customer Details */}
        <div className="form-section">
          <h2 className="section-title">1. Origin & Customer Details</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="complaint_source">Complaint Source</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  id="complaint_source"
                  placeholder="Awaiting AI extraction..."
                  className="awaiting-ai"
                  value={form.complaint_source}
                  onChange={(e) => handleInputChange('complaint_source', e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="customer_name">Customer Name</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  id="customer_name"
                  placeholder="Awaiting AI extraction..."
                  className="awaiting-ai"
                  value={form.customer_name}
                  onChange={(e) => handleInputChange('customer_name', e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Product & Batch Identification */}
        <div className="form-section">
          <h2 className="section-title">2. Product & Batch Identification</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="product_name">Product Name</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  id="product_name"
                  placeholder="Awaiting AI extraction..."
                  className="awaiting-ai"
                  value={form.product_name}
                  onChange={(e) => handleInputChange('product_name', e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="product_strength_grade">Product Strength/Grade</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  id="product_strength_grade"
                  placeholder="Awaiting AI extraction..."
                  className="awaiting-ai"
                  value={form.product_strength_grade}
                  onChange={(e) => handleInputChange('product_strength_grade', e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="batch_lot_number">Batch/Lot Number</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  id="batch_lot_number"
                  placeholder="Awaiting AI extraction..."
                  className="awaiting-ai"
                  value={form.batch_lot_number}
                  onChange={(e) => handleInputChange('batch_lot_number', e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="manufacturing_date">Manufacturing Date</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  id="manufacturing_date"
                  placeholder="Awaiting AI extraction..."
                  className={!form.manufacturing_date ? "awaiting-ai" : ""}
                  value={form.manufacturing_date}
                  onChange={(e) => handleInputChange('manufacturing_date', e.target.value)}
                />
                <Calendar className="date-picker-icon" />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="expiry_date">Expiry Date</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  id="expiry_date"
                  placeholder="Awaiting AI extraction..."
                  className={!form.expiry_date ? "awaiting-ai" : ""}
                  value={form.expiry_date}
                  onChange={(e) => handleInputChange('expiry_date', e.target.value)}
                />
                <Calendar className="date-picker-icon" />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="quantity_affected">Quantity Affected</label>
              <div className="input-wrapper unit-input">
                <input
                  type="text"
                  id="quantity_affected"
                  placeholder="Awaiting AI extraction..."
                  className="awaiting-ai"
                  value={form.quantity_affected}
                  onChange={(e) => handleInputChange('quantity_affected', e.target.value)}
                />
                <span className="input-unit">kg</span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Complaint Details */}
        <div className="form-section">
          <h2 className="section-title">3. Complaint Details</h2>
          
          <div className="form-group">
            <label htmlFor="complaint_type">Complaint Type</label>
            <div className="input-wrapper">
              <input
                type="text"
                id="complaint_type"
                placeholder="Awaiting AI extraction..."
                className={!form.complaint_type ? "awaiting-ai" : ""}
                value={form.complaint_type}
                onChange={(e) => handleInputChange('complaint_type', e.target.value)}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginTop: '1.25rem' }}>
            <label htmlFor="detailed_description">Detailed Complaint Description</label>
            <div className="input-wrapper">
              <textarea
                id="detailed_description"
                rows={4}
                placeholder="Awaiting AI extraction..."
                className={!form.detailed_description ? "awaiting-ai" : ""}
                value={form.detailed_description}
                onChange={(e) => handleInputChange('detailed_description', e.target.value)}
                />
              </div>
            </div>
          </div>

        {/* Section 4: AI Copilot Risk Assessment */}
        <div className="form-section">
          <h2 className="section-title">4. Initial Risk Assessment</h2>
          
          <div className="ai-copilot-assessment-card">
            <div className="ai-copilot-card-header">
              <ShieldCheck className="ai-copilot-shield-icon" size={18} />
              <h3>AI copilot risk assessment</h3>
            </div>
            
            <div className="ai-copilot-card-grid">
              <div className="form-group">
                <label htmlFor="initial_severity">Severity (Suggested)</label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    id="initial_severity"
                    placeholder="Awaiting AI analysis..."
                    className={!form.initial_severity ? "awaiting-ai" : ""}
                    value={form.initial_severity}
                    onChange={(e) => handleInputChange('initial_severity', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="suggested_next_action">Suggested Next Action</label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    id="suggested_next_action"
                    placeholder="Awaiting AI analysis..."
                    className={!form.suggested_next_action ? "awaiting-ai" : ""}
                    value={form.suggested_next_action}
                    onChange={(e) => handleInputChange('suggested_next_action', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="form-group" style={{ marginTop: '1rem' }}>
              <label htmlFor="initial_risk_assessment">Initial Risk Assessment</label>
              <div className="input-wrapper">
                <textarea
                  id="initial_risk_assessment"
                  rows={2}
                  placeholder="Awaiting AI analysis..."
                  className={!form.initial_risk_assessment ? "awaiting-ai" : ""}
                  value={form.initial_risk_assessment}
                  onChange={(e) => handleInputChange('initial_risk_assessment', e.target.value)}
                  style={{ resize: 'vertical' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Actions bar */}
        <div className="form-actions">
          <button
            type="button"
            id="reset-form-btn"
            className="btn btn-secondary"
            onClick={() => dispatch(resetForm())}
          >
            <RefreshCw size={16} />
            Reset Form
          </button>
          <button
            type="submit"
            id="save-complaint-btn"
            className="btn btn-primary"
            disabled={loading}
          >
            <Save size={16} />
            {loading ? 'Saving...' : 'Save Complaint'}
          </button>
        </div>
      </form>

      {/* RIGHT PANE - AI Complaint Assistant */}
      <div className="pane animate-fade-in" id="ai-assistant-pane" style={{ animationDelay: '0.1s' }}>
        <div className="assistant-header">
          <div className="assistant-title">
            <Sparkles className="ai-icon-spark" />
            <h2>AI Complaint Intake Assistant</h2>
          </div>
          <span className="badge-beta">Beta</span>
        </div>

        {/* AI Copilot Chat panel with Drag-and-Drop capability */}
        <div 
          className={`copilot-section ${dragActive ? 'drag-active' : ''}`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          id="copilot-section-wrapper"
        >
          <div className="copilot-label">AI Assistant</div>
          
          {/* Extraction Progress (Only visible when extracting) */}
          {isExtracting && (
            <div className="progress-container animate-fade-in" id="progress-container" style={{ margin: '1rem', borderStyle: 'dashed' }}>
              <div className="progress-header">
                <span>Extraction Progress</span>
                <span>{extractionProgress}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-bar" style={{ width: `${extractionProgress}%` }}></div>
              </div>
              <p className="progress-desc">
                Analyzing document content and extracting key details...
              </p>
            </div>
          )}

          <div className="copilot-messages" id="chat-messages-container">
            {copilotChat.map((msg, index) => (
              <div key={index} className={`message-bubble ${msg.role}`}>
                <div className="message-avatar">
                  {msg.role === 'assistant' ? <BrainCircuit size={16} /> : <User size={16} />}
                </div>
                <div className="message-content">
                  {msg.content}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="message-bubble assistant typing">
                <div className="message-avatar">
                  <BrainCircuit size={16} />
                </div>
                <div className="message-content typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleChatSubmit} className="copilot-input-container" style={{ position: 'relative' }}>
            {/* Attachment Menu Backdrop */}
            {isAttachmentMenuOpen && (
              <div 
                className="attachment-menu-backdrop" 
                onClick={() => setIsAttachmentMenuOpen(false)}
              />
            )}

            {/* Attachment Menu Popup */}
            {isAttachmentMenuOpen && (
              <div className="attachment-menu-popup animate-fade-in">
                <button
                  type="button"
                  className="attachment-menu-item"
                  onClick={() => {
                    fileInputRef.current?.click();
                    setIsAttachmentMenuOpen(false);
                  }}
                >
                  <UploadCloud size={16} />
                  <span>Upload Document</span>
                </button>
                <button
                  type="button"
                  className="attachment-menu-item"
                  onClick={() => {
                    setIsPasteModalOpen(true);
                    setIsAttachmentMenuOpen(false);
                  }}
                >
                  <FileText size={16} />
                  <span>Paste Complaint Text</span>
                </button>
              </div>
            )}

            {/* Plus Icon Trigger Button */}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsAttachmentMenuOpen(prev => !prev)}
              style={{
                background: 'transparent',
                border: 'none',
                padding: '0.25rem',
                marginRight: '0.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--gray-500)',
                cursor: 'pointer'
              }}
              title="Add attachment or paste text"
            >
              <Plus size={20} />
            </button>

            <input
              type="file"
              ref={fileInputRef}
              style={{ display: 'none' }}
              onChange={handleFileChange}
              accept=".pdf,.docx,.txt,.eml"
            />

            <input
              type="text"
              placeholder="Ask me anything about this complaint..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              id="chat-input"
            />
            <button type="submit" className="copilot-send-btn" id="send-chat-btn">
              <Send size={14} />
            </button>
          </form>
        </div>

        <p className="copilot-disclaimer">
          AI responses may contain errors. Please verify information.
        </p>
      </div>

      {/* Paste Modal */}
      {isPasteModalOpen && (
        <div className="textarea-dialog-backdrop">
          <div className="textarea-dialog animate-fade-in">
            <h3>Paste Complaint Text or Email</h3>
            <textarea
              placeholder="Paste raw text here... e.g. Customer reported that Batch #9871 of Product X showed discoloration..."
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              id="paste-textarea"
            />
            <div className="textarea-dialog-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsPasteModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handlePasteSubmit}
                id="submit-pasted-text-btn"
              >
                Analyze & Extract
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification Snackbar */}
      {toast && (
        <div className={`toast-notification ${toast.type} animate-slide-in`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};

export default LogComplaintForm;
