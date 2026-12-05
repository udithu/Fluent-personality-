import React from 'react';
import { Award, CheckCircle2, Clock, ShoppingCart, X } from 'lucide-react';

export default function SyllabusModal({ copy = {}, course, isEnrolled = false, onOpenPortal, onClose, onAddToCart }) {
  if (!course) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <span className="badge badge-amber">
                {course.category} • {course.level}
              </span>
              {course.is_coming_soon && (
                <span className="badge badge-amber">
                  <Clock size={12} /> Coming Soon
                </span>
              )}
            </div>
            <h2 style={{ margin: 0, fontSize: '1.6rem' }}>{course.title}</h2>
            <p style={{ margin: '6px 0 0', color: 'var(--slate)', fontSize: '0.9rem' }}>
              <Clock size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              {course.duration}
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close syllabus">
            <X size={20} />
          </button>
        </div>

        <p style={{ color: 'var(--slate)', marginBottom: 20 }}>{course.short_desc}</p>

        {course.outcomes?.length > 0 && (
          <div style={{ background: 'var(--cream)', borderRadius: 12, padding: 16, marginBottom: 20, border: '1px solid var(--border)' }}>
            <h4 style={{ margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Award size={18} color="var(--amber-hover)" /> {copy.learningOutcomes || 'Learning Outcomes'}
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {course.outcomes.map((out, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.9rem' }}>
                  <CheckCircle2 size={16} color="var(--emerald)" style={{ marginTop: 3, flexShrink: 0 }} />
                  <span>{out}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <h4 style={{ margin: '0 0 12px' }}>{copy.fullSyllabus || 'Full Module-by-Module Syllabus'}</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
          {course.syllabus.map((mod, idx) => (
            <div key={mod.moduleId || idx} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 14 }}>
              <div style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: 8 }}>{mod.title}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(mod.lessons || []).map((les) => (
                  <div
                    key={les.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.88rem',
                      color: 'var(--slate)',
                      padding: '4px 0',
                      borderBottom: '1px dashed var(--border)'
                    }}
                  >
                    <span>• {les.title}</span>
                    <span style={{ fontWeight: 600, flexShrink: 0, marginLeft: 12 }}>{les.duration}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
          <div>
            <span style={{ fontSize: '1.4rem', fontWeight: 800, color: course.is_free || course.price_inr === 0 ? 'var(--emerald)' : 'var(--navy)' }}>
              {course.is_free || course.price_inr === 0 ? 'FREE' : `₹${course.price_inr.toLocaleString('en-IN')}`}
            </span>
            <span style={{ marginLeft: 8, fontSize: '0.85rem', color: 'var(--slate)' }}>{copy.inclusiveNote || 'Inclusive of Practice Lab & Certificate'}</span>
          </div>
          <button
            type="button"
            className={`btn ${course.is_coming_soon ? 'btn-outline' : isEnrolled ? 'btn-navy' : 'btn-primary'}`}
            disabled={Boolean(course.is_coming_soon)}
            style={course.is_coming_soon ? { opacity: 0.65, cursor: 'not-allowed' } : undefined}
            onClick={() => {
              if (course.is_coming_soon) return;
              if (isEnrolled && onOpenPortal) {
                onOpenPortal();
                return;
              }
              onAddToCart(course);
              onClose();
            }}
          >
            {course.is_coming_soon ? (
              <Clock size={16} />
            ) : isEnrolled ? (
              <CheckCircle2 size={16} />
            ) : (
              <ShoppingCart size={16} />
            )}
            <span>
              {course.is_coming_soon
                ? (copy.comingSoonLabel || 'Coming Soon')
                : isEnrolled
                ? (copy.enrolledOpenPortal || 'Enrolled — Open My Learning')
                : course.is_free || course.price_inr === 0
                ? (copy.enrollFreeNowBtn || 'Enroll Free Now')
                : (copy.buyNowEnrollBtn || 'Buy Now / Enroll')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
