import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { type RootState, type AppDispatch } from '../store';
import { fetchComplaints, fetchComplaintsCount, deleteComplaint } from '../store/complaintSlice';
import { 
  Eye, 
  ChevronLeft, 
  ChevronRight, 
  FileText, 
  RefreshCw,
  Trash2
} from 'lucide-react';

interface ComplaintsListProps {
  onBackToForm: () => void;
  onViewDetails: (complaint: any) => void;
}

const ComplaintsList: React.FC<ComplaintsListProps> = ({ onBackToForm, onViewDetails }) => {
  const dispatch = useDispatch<AppDispatch>();
  const complaints = useSelector((state: RootState) => state.complaint.complaintList);
  const totalComplaints = useSelector((state: RootState) => state.complaint.totalComplaints);
  const loading = useSelector((state: RootState) => state.complaint.loading);
  const error = useSelector((state: RootState) => state.complaint.error);

  const [page, setPage] = useState(1);
  const limit = 10;

  useEffect(() => {
    dispatch(fetchComplaintsCount());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchComplaints({ page, limit }));
  }, [dispatch, page, totalComplaints]);

  const handleRefresh = () => {
    dispatch(fetchComplaintsCount());
    dispatch(fetchComplaints({ page, limit }));
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this complaint? This action cannot be undone.')) {
      try {
        await dispatch(deleteComplaint(id)).unwrap();
      } catch (err) {
        console.error('Failed to delete complaint:', err);
      }
    }
  };

  const totalPages = Math.ceil(totalComplaints / limit) || 1;

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const handlePrevPage = () => {
    if (page > 1) setPage(page - 1);
  };

  const handleNextPage = () => {
    if (page < totalPages) setPage(page + 1);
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
    <div className="complaints-list-container animate-fade-in">
      <div className="list-header">
        <div className="list-title-area">
          <h1>Logged Customer Complaints</h1>
          <p>Browsing {totalComplaints} total QMS complaints</p>
        </div>
        <div className="list-header-actions">
          <button 
            onClick={handleRefresh} 
            className="btn btn-secondary btn-icon"
            title="Refresh list"
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button onClick={onBackToForm} className="btn btn-primary">
            Log New Complaint
          </button>
        </div>
      </div>

      {error && (
        <div className="error-alert">
          <p>Error: {error}</p>
        </div>
      )}

      {/* Main List Table */}
      <div className="table-wrapper">
        {complaints.length === 0 ? (
          <div className="empty-state">
            <FileText size={48} className="empty-state-icon" />
            <h3>No complaints recorded yet</h3>
            <p>Go back to the log form and log your first customer complaint.</p>
            <button onClick={onBackToForm} className="btn btn-primary" style={{ marginTop: '1rem' }}>
              Log First Complaint
            </button>
          </div>
        ) : (
          <table className="complaints-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Product</th>
                <th>Strength</th>
                <th>Batch #</th>
                <th>Customer</th>
                <th>Source</th>
                <th>Severity</th>
                <th>Created At</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map((item) => (
                <tr 
                  key={item.id} 
                  onClick={() => onViewDetails(item)}
                  className="table-row-hoverable"
                >
                  <td className="col-id">#{item.id}</td>
                  <td className="col-product"><strong>{item.product_name || 'N/A'}</strong></td>
                  <td>{item.product_strength_grade || 'N/A'}</td>
                  <td><code>{item.batch_lot_number || 'N/A'}</code></td>
                  <td>{item.customer_name || 'N/A'}</td>
                  <td>{item.complaint_source || 'N/A'}</td>
                  <td>
                    <span className={`badge-severity ${String(item.initial_severity).toLowerCase() || 'minor'}`}>
                      {item.initial_severity || 'Minor'}
                    </span>
                  </td>
                  <td>{formatDate(item.created_at)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        className="btn-view-details"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewDetails(item);
                        }}
                        title="View details"
                      >
                        <Eye size={16} />
                      </button>
                      <button 
                        className="btn-action-delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(item.id);
                        }}
                        title="Delete complaint"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination Controls */}
      {complaints.length > 0 && (
        <div className="pagination-bar">
          <div className="pagination-info">
            Showing Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalComplaints} entries total)
          </div>
          <div className="pagination-actions">
            <button 
              onClick={handlePrevPage} 
              disabled={page === 1}
              className="btn btn-secondary btn-pagination"
            >
              <ChevronLeft size={16} />
              Previous
            </button>
            <div className="pagination-numbers">
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`btn-page-number ${page === p ? 'active' : ''}`}
                >
                  {p}
                </button>
              ))}
            </div>
            <button 
              onClick={handleNextPage} 
              disabled={page === totalPages}
              className="btn btn-secondary btn-pagination"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ComplaintsList;
