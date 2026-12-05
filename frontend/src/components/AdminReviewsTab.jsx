import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Edit3, Save, Star, Trash2, X } from 'lucide-react';
import { api } from '../api';

export default function AdminReviewsTab({ notify, onRefreshAll }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all | pending | approved
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    role_or_course: '',
    rating: 5,
    review_text: '',
    status: 'pending'
  });
  const [saving, setSaving] = useState(false);

  const loadReviews = async () => {
    try {
      const res = await api.getAdminReviews();
      setReviews(Array.isArray(res.reviews) ? res.reviews : []);
    } catch (err) {
      if (notify) notify(err.message || 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const pendingCount = reviews.filter((r) => r.status !== 'approved').length;
  const approvedCount = reviews.filter((r) => r.status === 'approved').length;
  const filtered =
    filter === 'all'
      ? reviews
      : filter === 'pending'
      ? reviews.filter((r) => r.status !== 'approved')
      : reviews.filter((r) => r.status === 'approved');

  const handleToggleStatus = async (review) => {
    const nextStatus = review.status === 'approved' ? 'pending' : 'approved';
    try {
      const res = await api.updateAdminReview(review.id, { status: nextStatus });
      setReviews((prev) => prev.map((r) => (r.id === review.id ? res.review : r)));
      if (onRefreshAll) onRefreshAll();
      if (notify) notify(nextStatus === 'approved' ? 'Review approved and published!' : 'Review moved back to Pending.');
    } catch (err) {
      if (notify) notify(err.message || 'Failed to update review status');
    }
  };

  const startEdit = (review) => {
    setEditingId(review.id);
    setEditForm({
      name: review.name || '',
      role_or_course: review.role_or_course || '',
      rating: Number(review.rating || 5),
      review_text: review.review_text || '',
      status: review.status === 'approved' ? 'approved' : 'pending'
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingId) return;
    setSaving(true);
    try {
      const res = await api.updateAdminReview(editingId, editForm);
      setReviews((prev) => prev.map((r) => (r.id === editingId ? res.review : r)));
      setEditingId(null);
      if (onRefreshAll) onRefreshAll();
      if (notify) notify('Review updated successfully!');
    } catch (err) {
      if (notify) notify(err.message || 'Failed to update review');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (review) => {
    if (!window.confirm(`Permanently delete the review by "${review.name}"?`)) return;
    try {
      await api.deleteAdminReview(review.id);
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
      if (editingId === review.id) setEditingId(null);
      if (onRefreshAll) onRefreshAll();
      if (notify) notify('Review deleted permanently.');
    } catch (err) {
      if (notify) notify(err.message || 'Failed to delete review');
    }
  };

  return (
    <div className="card">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16
        }}
      >
        <div>
          <h3 style={{ margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Star size={18} color="#F59E0B" fill="#F59E0B" /> Learner Reviews Management
          </h3>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--slate)' }}>
            Approve pending submissions, edit review details, or delete unwanted reviews. Only <strong>Approved</strong> reviews appear publicly.
          </p>
        </div>

        <div className="filter-pills" style={{ margin: 0 }}>
          <button type="button" className={`filter-pill ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
            All ({reviews.length})
          </button>
          <button type="button" className={`filter-pill ${filter === 'pending' ? 'active' : ''}`} onClick={() => setFilter('pending')}>
            Pending ({pendingCount})
          </button>
          <button type="button" className={`filter-pill ${filter === 'approved' ? 'active' : ''}`} onClick={() => setFilter('approved')}>
            Approved ({approvedCount})
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 28, textAlign: 'center', color: 'var(--slate)' }}>Loading reviews...</div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: 28, textAlign: 'center', color: 'var(--slate)' }}>
          No reviews found in this filter.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filtered.map((r) => {
            const isEditing = editingId === r.id;
            const isApproved = r.status === 'approved';
            return (
              <div
                key={r.id}
                style={{
                  padding: 16,
                  borderRadius: 12,
                  border: isApproved ? '1px solid var(--border)' : '1px solid rgba(245, 158, 11, 0.6)',
                  background: isApproved ? 'var(--cream)' : 'rgba(245, 158, 11, 0.06)'
                }}
              >
                {isEditing ? (
                  <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                      <div>
                        <label className="label">Reviewer Name</label>
                        <input
                          className="input"
                          required
                          value={editForm.name}
                          onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="label">Course / Role</label>
                        <input
                          className="input"
                          value={editForm.role_or_course}
                          onChange={(e) => setEditForm((f) => ({ ...f, role_or_course: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="label">Rating (1–5)</label>
                        <select
                          className="input"
                          value={editForm.rating}
                          onChange={(e) => setEditForm((f) => ({ ...f, rating: Number(e.target.value) }))}
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>
                              {n} Star{n > 1 ? 's' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="label">Status</label>
                        <select
                          className="input"
                          value={editForm.status}
                          onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
                        >
                          <option value="approved">Approved</option>
                          <option value="pending">Pending</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="label">Review Text</label>
                      <textarea
                        className="input"
                        rows={3}
                        required
                        value={editForm.review_text}
                        onChange={(e) => setEditForm((f) => ({ ...f, review_text: e.target.value }))}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingId(null)}>
                        <X size={14} /> Cancel
                      </button>
                      <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                        <Save size={14} /> {saving ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 300px', minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                        <strong style={{ fontSize: '1rem', color: 'var(--navy)' }}>{r.name}</strong>
                        {r.role_or_course && (
                          <span style={{ fontSize: '0.82rem', color: 'var(--slate)' }}>• {r.role_or_course}</span>
                        )}
                        <span className="badge badge-amber" style={{ fontSize: '0.74rem' }}>
                          {r.rating} ★
                        </span>
                        <span
                          className={`badge ${isApproved ? 'badge-emerald' : 'badge-amber'}`}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.74rem' }}
                        >
                          {isApproved ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                          {isApproved ? 'Approved' : 'Pending'}
                        </span>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--navy)', lineHeight: 1.55 }}>
                        “{r.review_text}”
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${isApproved ? 'btn-outline' : 'btn-primary'}`}
                        onClick={() => handleToggleStatus(r)}
                      >
                        <CheckCircle2 size={14} /> {isApproved ? 'Unapprove' : 'Approve'}
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => startEdit(r)}>
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ color: '#DC2626', borderColor: 'rgba(220, 38, 38, 0.35)' }}
                        onClick={() => handleDelete(r)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
