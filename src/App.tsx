import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { type RootState, type AppDispatch } from './store';
import { deleteComplaint } from './store/complaintSlice';
import { Pill, Sun, Moon, FileText, Plus, X, ShieldCheck, Calendar, Trash2 } from 'lucide-react';
import LogComplaintForm from './components/LogComplaintForm';
import ComplaintsList from './components/ComplaintsList';

function App() {
  const backendConnected = useSelector((state: RootState) => state.complaint.backendConnected);
  const [view, setView] = useState<'form' | 'list'>('form');
  const [selectedComplaint, setSelectedComplaint] = useState<any | null>(null);
  
  const dispatch = useDispatch<AppDispatch>();

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this complaint? This action cannot be undone.')) {
      try {
        await dispatch(deleteComplaint(id)).unwrap();
        setSelectedComplaint(null);
      } catch (err) {
        console.error('Failed to delete complaint:', err);
      }
    }
  };
  
  // Detect system preference as initial state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('aivoa-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  // Apply theme class to document element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('aivoa-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString(undefined, { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="app-container">
      {/* Top Navbar */}
      <header className="app-navbar">
        <div className="navbar-brand" style={{ cursor: 'pointer' }} onClick={() => setView('form')}>
          <Pill className="brand-icon" />
          <span>AIVOA QMS Portal</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {/* Navigation View Toggle Button */}
          <button 
            type="button"
            id="view-toggle-btn"
            className="btn btn-secondary"
            onClick={() => setView(view === 'form' ? 'list' : 'form')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem', padding: '0.5rem 1rem' }}
          >
            {view === 'form' ? (
              <>
                <FileText size={16} />
                Show Complaints
              </>
            ) : (
              <>
                <Plus size={16} />
                Log New Complaint
              </>
            )}
          </button>

          {/* Theme Toggle Button */}
          <button 
            type="button"
            id="theme-toggle-btn"
            className="btn btn-secondary"
            onClick={toggleTheme}
            style={{ padding: '0.5rem', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          {/* Backend Connectivity Status Badge */}
          <div className="connection-status" id="backend-status-badge">
            <span className={`status-dot ${backendConnected ? 'connected' : 'disconnected'}`}></span>
            <span>{backendConnected ? 'Backend Connected' : 'Disconnected from Backend'}</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main>
        {view === 'form' ? (
          <LogComplaintForm />
        ) : (
          <ComplaintsList 
            onBackToForm={() => setView('form')} 
            onViewDetails={(complaint) => setSelectedComplaint(complaint)}
          />
        )}
      </main>

      {/* Complaint Detail Modal Overlay (Rendered at root layout to escape stacking contexts) */}
      {selectedComplaint && (
        <div className="modal-backdrop" onClick={() => setSelectedComplaint(null)}>
          <div className="modal-content animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                <ShieldCheck size={20} className="modal-title-icon" />
                <h2>Complaint ID #{selectedComplaint.id} Details</h2>
              </div>
              <button className="modal-close-btn" onClick={() => setSelectedComplaint(null)}>
                <X size={18} />
              </button>
            </div>
            
            <div className="modal-body">
              <div className="modal-section-grid">
                {/* Left block - Info sections */}
                <div className="modal-info-pane">
                  {/* Section 1 */}
                  <div className="modal-section">
                    <h3 className="section-title">1. Origin & Customer Details</h3>
                    <div className="modal-fields-grid">
                      <div className="modal-field">
                        <span className="field-label">Complaint Source</span>
                        <span className="field-val">{selectedComplaint.complaint_source || 'N/A'}</span>
                      </div>
                      <div className="modal-field">
                        <span className="field-label">Customer Name</span>
                        <span className="field-val">{selectedComplaint.customer_name || 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Section 2 */}
                  <div className="modal-section">
                    <h3 className="section-title">2. Product & Batch Identification</h3>
                    <div className="modal-fields-grid">
                      <div className="modal-field">
                        <span className="field-label">Product Name</span>
                        <span className="field-val">{selectedComplaint.product_name || 'N/A'}</span>
                      </div>
                      <div className="modal-field">
                        <span className="field-label">Product Strength/Grade</span>
                        <span className="field-val">{selectedComplaint.product_strength_grade || 'N/A'}</span>
                      </div>
                      <div className="modal-field">
                        <span className="field-label">Batch/Lot Number</span>
                        <span className="field-val"><code>{selectedComplaint.batch_lot_number || 'N/A'}</code></span>
                      </div>
                      <div className="modal-field">
                        <span className="field-label">Quantity Affected</span>
                        <span className="field-val">{selectedComplaint.quantity_affected || 'N/A'}</span>
                      </div>
                      <div className="modal-field">
                        <span className="field-label">Manufacturing Date</span>
                        <span className="field-val">{selectedComplaint.manufacturing_date || 'N/A'}</span>
                      </div>
                      <div className="modal-field">
                        <span className="field-label">Expiry Date</span>
                        <span className="field-val">{selectedComplaint.expiry_date || 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Section 3 */}
                  <div className="modal-section">
                    <h3 className="section-title">3. Complaint Details</h3>
                    <div className="modal-field-block">
                      <span className="field-label">Complaint Type</span>
                      <span className="field-val">{selectedComplaint.complaint_type || 'N/A'}</span>
                    </div>
                    <div className="modal-field-block" style={{ marginTop: '0.75rem' }}>
                      <span className="field-label">Detailed Complaint Description</span>
                      <div className="modal-desc-box">
                        {selectedComplaint.detailed_description || 'No description provided.'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right block - AI Assessment Card */}
                <div className="modal-assessment-pane">
                  <div className="ai-copilot-assessment-card">
                    <div className="ai-copilot-card-header">
                      <ShieldCheck className="ai-copilot-shield-icon" size={18} />
                      <h3>AI copilot risk assessment</h3>
                    </div>
                    
                    <div className="ai-copilot-card-grid">
                      <div className="assessment-field">
                        <span className="field-label">Severity (Suggested)</span>
                        <div className="assessment-val-badge">
                          <span className={`badge-severity ${String(selectedComplaint.initial_severity).toLowerCase() || 'minor'}`}>
                            {selectedComplaint.initial_severity || 'Minor'}
                          </span>
                        </div>
                      </div>
                      <div className="assessment-field">
                        <span className="field-label">Suggested Next Action</span>
                        <div className="assessment-val-text">
                          {selectedComplaint.suggested_next_action || 'N/A'}
                        </div>
                      </div>
                    </div>

                    <div className="assessment-field" style={{ marginTop: '1.25rem' }}>
                      <span className="field-label">Initial Risk Assessment</span>
                      <div className="assessment-val-textarea">
                        {selectedComplaint.initial_risk_assessment || 'N/A'}
                      </div>
                    </div>
                  </div>

                  <div className="modal-system-meta">
                    <div className="meta-row">
                      <Calendar size={14} />
                      <span>Logged on: {formatDate(selectedComplaint.created_at)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="modal-footer" style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
              <button 
                className="btn btn-danger" 
                onClick={() => handleDelete(selectedComplaint.id)}
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <Trash2 size={16} />
                Delete Complaint
              </button>
              <button className="btn btn-secondary" onClick={() => setSelectedComplaint(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
