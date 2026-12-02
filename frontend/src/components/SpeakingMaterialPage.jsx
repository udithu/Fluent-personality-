import React, { useEffect, useState } from 'react';
import { BookOpen, ExternalLink, FileText } from 'lucide-react';
import { api } from '../api';

export default function SpeakingMaterialPage() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getMaterials(page, 5)
      .then((res) => {
        if (!active) return;
        setItems(res.paginated || []);
        setTotalPages(res.totalPages || 1);
        setTotal(res.total || 0);
      })
      .catch((err) => console.error('Failed to load speaking materials:', err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page]);

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 980 }}>
        <div className="section-header">
          <div>
            <div className="section-eyebrow">Study Library</div>
            <h1 className="section-title">English Speaking Material</h1>
            <p className="section-desc">
              Read curated English speaking guides, conversation scripts, and fluency PDFs directly on the page ({total} total materials, 5 per page).
            </p>
          </div>
        </div>

        {loading ? (
          <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--slate)' }}>
            Loading English Speaking Materials...
          </div>
        ) : items.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 44 }}>
            <BookOpen size={36} color="var(--amber)" style={{ marginBottom: 10 }} />
            <h3 style={{ margin: '0 0 6px' }}>No Speaking Material PDFs Published Yet</h3>
            <p style={{ margin: 0, color: 'var(--slate)' }}>
              Admins can upload or link PDF study materials from the Admin Panel.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            {items.map((mat, idx) => (
              <article key={mat.id} className="card" style={{ padding: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                  <div>
                    <span className="badge badge-amber" style={{ marginBottom: 8 }}>
                      <FileText size={12} /> Material #{(page - 1) * 5 + idx + 1}
                    </span>
                    <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>{mat.heading}</h2>
                    {mat.description && (
                      <p style={{ margin: 0, color: 'var(--slate)', fontSize: '0.94rem' }}>{mat.description}</p>
                    )}
                  </div>
                  <a
                    href={mat.pdf_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline btn-sm"
                  >
                    <ExternalLink size={14} /> Open Fullscreen PDF
                  </a>
                </div>

                <div
                  style={{
                    borderRadius: 12,
                    overflow: 'hidden',
                    border: '1px solid var(--border)',
                    background: 'var(--cream)'
                  }}
                >
                  <iframe
                    src={`${mat.pdf_url}#view=FitH`}
                    title={mat.heading}
                    style={{ width: '100%', height: 520, border: 'none', display: 'block' }}
                  />
                </div>
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 28, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={page <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                className={`btn btn-sm ${page === num ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => {
                  setPage(num);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={page >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
