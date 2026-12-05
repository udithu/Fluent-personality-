import React, { useEffect, useState } from 'react';
import { BookOpen, Download, ExternalLink, FileText } from 'lucide-react';
import { api } from '../api';

export default function SpeakingMaterialPage({ copy = {} }) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getMaterials(page, 15)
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
      <div className="container" style={{ maxWidth: 920 }}>
        <div className="section-header">
          <div>
            <div className="section-eyebrow">{copy.studyLibraryEyebrow || 'Study Library'}</div>
            <h1 className="section-title">{copy.materialsTitle || 'English Speaking Material'}</h1>
            <p className="section-desc">
              {copy.materialsSubtitle || 'Browse all curated English speaking guides, conversation scripts, and fluency PDFs in a clean list'} ({total} PDF{total === 1 ? '' : 's'}).
            </p>
          </div>
        </div>

        {loading ? (
          <div className="card" style={{ textAlign: 'center', padding: 36, color: 'var(--slate)' }}>
            Loading English Speaking Materials...
          </div>
        ) : items.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 44 }}>
            <BookOpen size={36} color="var(--amber)" style={{ marginBottom: 10 }} />
            <h3 style={{ margin: '0 0 6px' }}>{copy.noMaterialsTitle || 'No Speaking Material PDFs Published Yet'}</h3>
            <p style={{ margin: 0, color: 'var(--slate)' }}>
              {copy.noMaterialsDesc || 'Admins can upload or link PDF study materials from the Admin Panel.'}
            </p>
          </div>
        ) : (
          <div
            className="card"
            style={{
              padding: 0,
              overflow: 'hidden',
              border: '1px solid var(--border)'
            }}
            role="list"
            aria-label="English Speaking Material PDF List"
          >
            {items.map((mat, idx) => (
              <div
                key={mat.id}
                role="listitem"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 14,
                  flexWrap: 'wrap',
                  padding: '16px 20px',
                  borderBottom: idx < items.length - 1 ? '1px solid var(--border)' : 'none',
                  background: 'var(--white)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: '1 1 280px', minWidth: 0 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: 'var(--cream)',
                      border: '1px solid var(--border)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                      marginTop: 2
                    }}
                  >
                    <FileText size={18} color="var(--amber-hover)" />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="badge badge-amber" style={{ fontSize: '0.7rem' }}>
                        #{(page - 1) * 15 + idx + 1} • PDF
                      </span>
                      {mat.created_at && (
                        <span style={{ fontSize: '0.76rem', color: 'var(--slate)' }}>
                          {new Date(mat.created_at).toLocaleDateString('en-IN')}
                        </span>
                      )}
                    </div>
                    <h2 style={{ margin: '4px 0 2px', fontSize: '1.04rem', color: 'var(--navy)', wordBreak: 'break-word' }}>
                      {mat.heading}
                    </h2>
                    {mat.description && (
                      <p style={{ margin: 0, color: 'var(--slate)', fontSize: '0.86rem', lineHeight: 1.45 }}>
                        {mat.description}
                      </p>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', flexShrink: 0 }}>
                  <a
                    href={mat.pdf_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary btn-sm"
                  >
                    <ExternalLink size={14} /> {copy.openPdfBtn || 'Open PDF'}
                  </a>
                  <a
                    href={mat.pdf_url}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline btn-sm"
                  >
                    <Download size={14} /> {copy.downloadBtn || 'Download'}
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 24, flexWrap: 'wrap' }}>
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
