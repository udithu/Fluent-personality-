import React, { useEffect, useState } from 'react';
import { BookOpen, Download, ExternalLink, FileText, Search, X } from 'lucide-react';
import { api } from '../api';

const PAGE_SIZE = 10;

export default function SpeakingMaterialPage({ copy = {} }) {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getMaterials(page, PAGE_SIZE, { search: debouncedSearch, category: selectedCategory })
      .then((res) => {
        if (!active) return;
        setItems(res.paginated || []);
        setCategories(Array.isArray(res.categories) ? res.categories : []);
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
  }, [page, debouncedSearch, selectedCategory]);

  const getDownloadHref = (url) => {
    if (!url) return '#';
    if (url.startsWith('/api/materials/') && url.endsWith('/file')) {
      return `${url}?download=1`;
    }
    return url;
  };

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 920 }}>
        <div className="section-header" style={{ marginBottom: 18 }}>
          <div>
            <div className="section-eyebrow">{copy.studyLibraryEyebrow || 'Study Library'}</div>
            <h1 className="section-title">{copy.materialsTitle || 'English Speaking Material'}</h1>
            <p className="section-desc">
              {copy.materialsSubtitle || 'Browse all curated English speaking guides, conversation scripts, and fluency PDFs in a clean list'} ({total} PDF{total === 1 ? '' : 's'}).
            </p>
          </div>
        </div>

        {/* Search PDF Bar + Category Filter Pills */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
          <div style={{ position: 'relative', maxWidth: 460, width: '100%' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 13,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--slate)',
                pointerEvents: 'none'
              }}
            />
            <input
              type="text"
              className="input"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search PDF by title, topic, or category..."
              aria-label="Search Speaking Material PDFs"
              style={{ paddingLeft: 38, paddingRight: searchInput ? 36 : 14 }}
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--slate)',
                  cursor: 'pointer',
                  display: 'grid',
                  placeItems: 'center',
                  padding: 4
                }}
              >
                <X size={15} />
              </button>
            )}
          </div>

          {categories.length > 0 && (
            <div className="filter-pills" style={{ margin: 0 }}>
              {['All', ...categories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setPage(1);
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div className="card" style={{ textAlign: 'center', padding: 36, color: 'var(--slate)' }}>
            Loading English Speaking Materials...
          </div>
        ) : items.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 44 }}>
            <BookOpen size={36} color="var(--amber)" style={{ marginBottom: 10 }} />
            <h3 style={{ margin: '0 0 6px' }}>
              {debouncedSearch || selectedCategory !== 'All'
                ? 'No matching PDFs found'
                : copy.noMaterialsTitle || 'No Speaking Material PDFs Published Yet'}
            </h3>
            <p style={{ margin: 0, color: 'var(--slate)' }}>
              {debouncedSearch || selectedCategory !== 'All'
                ? 'Try clearing your search or switching category.'
                : copy.noMaterialsDesc || 'Admins can upload or link PDF study materials from the Admin Panel.'}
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
                        #{(page - 1) * PAGE_SIZE + idx + 1} • PDF
                      </span>
                      <span className="badge badge-navy" style={{ fontSize: '0.7rem' }}>
                        {mat.category || 'General'}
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
                    href={getDownloadHref(mat.pdf_url)}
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

        {/* 10 PDFs Per Page Pagination: Prev • 1, 2, 3... • Next */}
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
                className={`btn btn-sm ${num === page ? 'btn-primary' : 'btn-outline'}`}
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
