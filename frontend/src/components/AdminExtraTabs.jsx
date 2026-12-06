import React, { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  BookOpen,
  Edit3,
  FileText,
  HelpCircle,
  MessageCircle,
  Mic,
  Plus,
  RotateCcw,
  Save,
  Tag,
  Trash2
} from 'lucide-react';
import { api } from '../api';
import { RichPageContent } from './StaticPages';

export default function AdminExtraTabs({ tab, onRefreshAll, notify }) {
  // Topics state
  const [topics, setTopics] = useState([]);
  const [topicText, setTopicText] = useState('');
  const [topicCategory, setTopicCategory] = useState('General');
  const [editingTopicId, setEditingTopicId] = useState(null);

  // Categories state
  const [categories, setCategories] = useState([]);
  const [catName, setCatName] = useState('');
  const [catOrder, setCatOrder] = useState(1);
  const [editingCatId, setEditingCatId] = useState(null);

  // Quiz Questions state
  const [questions, setQuestions] = useState([]);
  const [editingQId, setEditingQId] = useState(null);
  const [qText, setQText] = useState('');
  const [qOrder, setQOrder] = useState(1);
  const [qIsGoal, setQIsGoal] = useState(false);
  const [qOptions, setQOptions] = useState([
    { label: '', score: 1, goal: '' },
    { label: '', score: 2, goal: '' },
    { label: '', score: 3, goal: '' },
    { label: '', score: 4, goal: '' }
  ]);

  // Speaking Materials (PDFs) & PDF Categories state
  const [materials, setMaterials] = useState([]);
  const [materialCategories, setMaterialCategories] = useState([]);
  const [editingMatCatId, setEditingMatCatId] = useState(null);
  const [matCatInput, setMatCatInput] = useState('');
  const [editingMatId, setEditingMatId] = useState(null);
  const [matHeading, setMatHeading] = useState('');
  const [matCategory, setMatCategory] = useState('Daily Vocabulary');
  const [matDesc, setMatDesc] = useState('');
  const [matPdfUrl, setMatPdfUrl] = useState('');
  const [matPdfBase64, setMatPdfBase64] = useState('');
  const [matFileName, setMatFileName] = useState('');

  // GhostChat Ads & Bans state
  const [ads, setAds] = useState([]);
  const [bans, setBans] = useState([]);
  const [editingAdId, setEditingAdId] = useState(null);
  const [adTitle, setAdTitle] = useState('');
  const [adSubtitle, setAdSubtitle] = useState('');
  const [adCtaText, setAdCtaText] = useState('Explore Courses');
  const [adCtaLink, setAdCtaLink] = useState('/courses');
  const [adBadge, setAdBadge] = useState('Sponsored');
  const [adActive, setAdActive] = useState(true);

  // Bin (Trash) state
  const [binItems, setBinItems] = useState([]);

  // Pages / Legal CMS state
  const [cmsPages, setCmsPages] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState('about');
  const [pageTitle, setPageTitle] = useState('');
  const [pageSubtitle, setPageSubtitle] = useState('');
  const [pageContent, setPageContent] = useState('');
  const [pagePreview, setPagePreview] = useState(false);
  const [savingPage, setSavingPage] = useState(false);

  const loadTabData = useCallback(async () => {
    try {
      if (tab === 'topics') {
        const res = await api.getTopics();
        setTopics(res.topics || []);
      } else if (tab === 'categories') {
        const res = await api.getCategories();
        setCategories(res.categories || []);
      } else if (tab === 'quiz') {
        const res = await api.getQuizQuestions();
        setQuestions(res.questions || []);
      } else if (tab === 'materials') {
        const [matRes, catRes] = await Promise.all([api.getMaterials(1, 50), api.getMaterialCategories()]);
        setMaterials(matRes.materials || []);
        setMaterialCategories(catRes.categories || []);
      } else if (tab === 'ghostchat') {
        const banRes = await api.getGhostChatBans();
        setBans(banRes.bans || []);
      } else if (tab === 'bin') {
        const res = await api.getBinItems();
        setBinItems(res.items || []);
      } else if (tab === 'pages') {
        const res = await api.getPages();
        const list = res.pages || [];
        setCmsPages(list);
        const found = list.find((p) => p.slug === selectedSlug) || list[0];
        if (found) {
          setSelectedSlug(found.slug);
          setPageTitle(found.title || '');
          setPageSubtitle(found.subtitle || '');
          setPageContent(found.content || '');
        }
      }
    } catch (err) {
      notify(err.message || 'Failed to load data.');
    }
  }, [tab, notify]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  // --- TOPICS HANDLERS ---
  const handleSaveTopic = async (e) => {
    e.preventDefault();
    try {
      if (editingTopicId) {
        await api.updateTopic(editingTopicId, { topic: topicText, category: topicCategory });
        notify('Speaking topic updated.');
      } else {
        await api.addTopic({ topic: topicText, category: topicCategory });
        notify('Speaking topic added.');
      }
      setEditingTopicId(null);
      setTopicText('');
      setTopicCategory('General');
      await loadTabData();
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteTopic = async (id) => {
    try {
      await api.deleteTopic(id);
      notify('Speaking topic moved to Bin.');
      await loadTabData();
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  // --- CATEGORIES HANDLERS ---
  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCatId) {
        await api.updateCategory(editingCatId, { name: catName, display_order: Number(catOrder || 1) });
        notify('Category updated.');
      } else {
        await api.addCategory({ name: catName, display_order: Number(catOrder || 1) });
        notify('Category added.');
      }
      setEditingCatId(null);
      setCatName('');
      setCatOrder(1);
      await loadTabData();
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await api.deleteCategory(id);
      notify('Category moved to Bin.');
      await loadTabData();
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  // --- QUIZ HANDLERS ---
  const resetQuizForm = () => {
    setEditingQId(null);
    setQText('');
    setQOrder(1);
    setQIsGoal(false);
    setQOptions([
      { label: '', score: 1, goal: '' },
      { label: '', score: 2, goal: '' },
      { label: '', score: 3, goal: '' },
      { label: '', score: 4, goal: '' }
    ]);
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        question: qText,
        display_order: Number(qOrder || 1),
        is_goal: qIsGoal,
        options: qOptions.filter((o) => o.label.trim())
      };
      if (editingQId) {
        await api.updateQuizQuestion(editingQId, payload);
        notify('Quiz question updated.');
      } else {
        await api.addQuizQuestion(payload);
        notify('Quiz question added.');
      }
      resetQuizForm();
      await loadTabData();
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteQuestion = async (id) => {
    try {
      await api.deleteQuizQuestion(id);
      notify('Quiz question moved to Bin.');
      await loadTabData();
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  // --- SPEAKING MATERIALS (PDF) HANDLERS ---
  const handlePdfPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      notify('PDF must be under 15 MB.');
      return;
    }
    setMatFileName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') setMatPdfBase64(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveMaterial = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        heading: matHeading,
        category: matCategory || 'General',
        description: matDesc,
        pdf_url: matPdfUrl,
        pdf_base64: matPdfBase64,
        file_name: matFileName
      };
      let res;
      if (editingMatId) {
        res = await api.updateMaterial(editingMatId, payload);
      } else {
        res = await api.addMaterial(payload);
      }
      const comp = res?.compression;
      const compMsg = comp
        ? ` (Compressed: ${(comp.originalBytes / 1024).toFixed(0)} KB → ${(comp.storedBytes / 1024).toFixed(0)} KB, ${comp.savedPercent}% saved)`
        : '';
      notify(`${editingMatId ? 'Speaking material PDF updated' : 'Speaking material PDF added'}${compMsg}.`);
      setEditingMatId(null);
      setMatHeading('');
      setMatCategory('Daily Vocabulary');
      setMatDesc('');
      setMatPdfUrl('');
      setMatPdfBase64('');
      setMatFileName('');
      await loadTabData();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteMaterial = async (id) => {
    try {
      await api.deleteMaterial(id);
      notify('Speaking material moved to Bin.');
      await loadTabData();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSaveMaterialCategory = async (e) => {
    e.preventDefault();
    const clean = matCatInput.trim();
    if (!clean) return;
    try {
      if (editingMatCatId) {
        await api.updateMaterialCategory(editingMatCatId, { name: clean });
        notify('PDF category updated.');
      } else {
        await api.addMaterialCategory({ name: clean });
        notify('PDF category added.');
      }
      setEditingMatCatId(null);
      setMatCatInput('');
      await loadTabData();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteMaterialCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"? PDFs in this category will move to "General".`)) return;
    try {
      await api.deleteMaterialCategory(cat.id);
      notify(`Category "${cat.name}" deleted.`);
      if (editingMatCatId === cat.id) {
        setEditingMatCatId(null);
        setMatCatInput('');
      }
      await loadTabData();
    } catch (err) {
      notify(err.message);
    }
  };

  // --- GHOSTCHAT ADS HANDLERS ---
  const handleSaveAd = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: adTitle,
        subtitle: adSubtitle,
        cta_text: adCtaText,
        cta_link: adCtaLink,
        badge_text: adBadge,
        is_active: adActive
      };
      if (editingAdId) {
        await api.updateGhostChatAd(editingAdId, payload);
        notify('Chat ad banner updated.');
      } else {
        await api.addGhostChatAd(payload);
        notify('Chat ad banner added.');
      }
      setEditingAdId(null);
      setAdTitle('');
      setAdSubtitle('');
      setAdCtaText('Explore Courses');
      setAdCtaLink('/courses');
      setAdBadge('Sponsored');
      setAdActive(true);
      await loadTabData();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleToggleAd = async (ad) => {
    try {
      await api.updateGhostChatAd(ad.id, { is_active: !ad.is_active });
      await loadTabData();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteAd = async (id) => {
    try {
      await api.deleteGhostChatAd(id);
      notify('Chat ad deleted.');
      await loadTabData();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleUnban = async (id) => {
    try {
      await api.deleteGhostChatBan(id);
      notify('IP ban removed.');
      await loadTabData();
    } catch (err) {
      notify(err.message);
    }
  };

  // --- BIN HANDLERS ---
  const handleRestoreBin = async (id) => {
    try {
      await api.restoreBinItem(id);
      notify('Item restored from Bin.');
      await loadTabData();
      onRefreshAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handlePermanentDeleteBin = async (id) => {
    try {
      await api.deleteBinItem(id);
      notify('Item permanently deleted.');
      await loadTabData();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleClearBin = async () => {
    if (!window.confirm('Permanently delete ALL items in Bin and any associated PDF files from disk? This cannot be undone.')) {
      return;
    }
    try {
      const res = await api.clearBin();
      notify(`Bin cleared (${res.itemsDeleted} items, ${res.filesDeleted} PDF files permanently removed).`);
      await loadTabData();
    } catch (err) {
      notify(err.message);
    }
  };

  if (tab === 'topics') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 24 }}>
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Mic size={18} color="var(--amber-hover)" />
            {editingTopicId ? 'Edit 60-Second Fluency Topic' : 'Add 60-Second Fluency Topic'}
          </h3>
          <form onSubmit={handleSaveTopic} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="label">Speaking Topic / Prompt</label>
              <textarea
                className="input"
                rows={3}
                required
                value={topicText}
                onChange={(e) => setTopicText(e.target.value)}
                placeholder="e.g. Describe a moment when clear communication solved a problem."
              />
            </div>
            <div>
              <label className="label">Category</label>
              <input className="input" value={topicCategory} onChange={(e) => setTopicCategory(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary">
                <Save size={15} /> {editingTopicId ? 'Update Topic' : 'Add Topic'}
              </button>
              {editingTopicId && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setEditingTopicId(null);
                    setTopicText('');
                    setTopicCategory('General');
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>60-Second Fluency Daily Topics ({topics.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {topics.map((t) => (
              <div key={t.id} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <span className="badge badge-navy" style={{ marginBottom: 4 }}>{t.category}</span>
                  <div style={{ fontSize: '0.92rem', fontWeight: 600 }}>{t.topic}</div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setEditingTopicId(t.id);
                      setTopicText(t.topic);
                      setTopicCategory(t.category || 'General');
                    }}
                  >
                    <Edit3 size={14} />
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleDeleteTopic(t.id)}>
                    <Trash2 size={14} color="var(--rose)" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'categories') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 24 }}>
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Tag size={18} color="var(--amber-hover)" />
            {editingCatId ? 'Edit Course Category' : 'Add Course Category'}
          </h3>
          <form onSubmit={handleSaveCategory} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="label">Category Name</label>
              <input className="input" required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="e.g. Interview Mastery" />
            </div>
            <div>
              <label className="label">Display Order</label>
              <input type="number" className="input" value={catOrder} onChange={(e) => setCatOrder(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary">
                <Save size={15} /> {editingCatId ? 'Update Category' : 'Add Category'}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName('');
                    setCatOrder(1);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Course Categories ({categories.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {categories.map((c) => (
              <div key={c.id} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div>
                  <strong>{c.name}</strong>
                  <span style={{ marginLeft: 8, fontSize: '0.8rem', color: 'var(--slate)' }}>Order: {c.display_order}</span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setEditingCatId(c.id);
                      setCatName(c.name);
                      setCatOrder(c.display_order || 1);
                    }}
                  >
                    <Edit3 size={14} />
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleDeleteCategory(c.id)}>
                    <Trash2 size={14} color="var(--rose)" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'quiz') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 24 }}>
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <HelpCircle size={18} color="var(--amber-hover)" />
            {editingQId ? 'Edit Diagnostic Quiz Question' : 'Add Diagnostic Quiz Question'}
          </h3>
          <form onSubmit={handleSaveQuestion} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="label">Question Text</label>
              <textarea className="input" rows={2} required value={qText} onChange={(e) => setQText(e.target.value)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label className="label">Order</label>
                <input type="number" className="input" value={qOrder} onChange={(e) => setQOrder(e.target.value)} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 22, fontSize: '0.86rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={qIsGoal} onChange={(e) => setQIsGoal(e.target.checked)} />
                Goal Mapping Question
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label className="label">Options (Label, Score, Optional Goal)</label>
              {qOptions.map((opt, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 70px 95px', gap: 6 }}>
                  <input
                    className="input"
                    placeholder={`Option ${idx + 1}`}
                    value={opt.label}
                    onChange={(e) => {
                      const next = [...qOptions];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setQOptions(next);
                    }}
                  />
                  <input
                    type="number"
                    className="input"
                    placeholder="Score"
                    value={opt.score}
                    onChange={(e) => {
                      const next = [...qOptions];
                      next[idx] = { ...next[idx], score: Number(e.target.value || 1) };
                      setQOptions(next);
                    }}
                  />
                  <select
                    className="input"
                    value={opt.goal || ''}
                    onChange={(e) => {
                      const next = [...qOptions];
                      next[idx] = { ...next[idx], goal: e.target.value };
                      setQOptions(next);
                    }}
                  >
                    <option value="">No Goal</option>
                    <option value="speaking">speaking</option>
                    <option value="writing">writing</option>
                    <option value="personality">personality</option>
                    <option value="all">all</option>
                  </select>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary">
                <Save size={15} /> {editingQId ? 'Update Question' : 'Add Question'}
              </button>
              {editingQId && (
                <button type="button" className="btn btn-outline" onClick={resetQuizForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>2-Min Fluency Quiz Questions ({questions.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {questions.map((q) => (
              <div key={q.id} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <span className="badge badge-navy" style={{ marginRight: 6 }}>#{q.display_order}</span>
                    {q.is_goal && <span className="badge badge-amber">Goal Mapping</span>}
                    <div style={{ fontWeight: 700, marginTop: 6 }}>{q.question}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setEditingQId(q.id);
                        setQText(q.question);
                        setQOrder(q.display_order || 1);
                        setQIsGoal(Boolean(q.is_goal));
                        const padded = [...(q.options || [])];
                        while (padded.length < 4) padded.push({ label: '', score: 1, goal: '' });
                        setQOptions(padded.slice(0, 4));
                      }}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleDeleteQuestion(q.id)}>
                      <Trash2 size={14} color="var(--rose)" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'materials') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 24 }}>
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} color="var(--amber-hover)" />
            {editingMatId ? 'Edit English Speaking Material PDF' : 'Add English Speaking Material PDF'}
          </h3>
          <form onSubmit={handleSaveMaterial} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="label">Heading</label>
              <input className="input" required value={matHeading} onChange={(e) => setMatHeading(e.target.value)} placeholder="e.g. 50 Daily Office Conversation Phrases" />
            </div>
            <div>
              <label className="label">Category</label>
              <select
                className="input"
                value={matCategory}
                onChange={(e) => setMatCategory(e.target.value)}
              >
                {(materialCategories.length > 0
                  ? materialCategories.map((c) => c.name)
                  : ['Daily Vocabulary', 'Grammar & Tenses', 'Conversation Scripts', 'Interview & Career', 'Public Speaking', 'General']
                ).map((catName) => (
                  <option key={catName} value={catName}>
                    {catName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input" rows={2} value={matDesc} onChange={(e) => setMatDesc(e.target.value)} placeholder="Short description of this PDF..." />
            </div>
            <div>
              <label className="label">Upload PDF File (auto-compressed &amp; saved in MySQL)</label>
              <input type="file" accept="application/pdf" className="input" onChange={handlePdfPick} />
              {matFileName && <div style={{ fontSize: '0.8rem', color: 'var(--emerald)', marginTop: 4 }}>Selected: {matFileName} (will compress automatically on upload)</div>}
            </div>
            <div>
              <label className="label">Or External PDF URL</label>
              <input className="input" value={matPdfUrl} onChange={(e) => setMatPdfUrl(e.target.value)} placeholder="https://.../guide.pdf" />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary">
                <Save size={15} /> {editingMatId ? 'Update Material' : 'Publish PDF Material'}
              </button>
              {editingMatId && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setEditingMatId(null);
                    setMatHeading('');
                    setMatCategory('Daily Vocabulary');
                    setMatDesc('');
                    setMatPdfUrl('');
                    setMatPdfBase64('');
                    setMatFileName('');
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Manage PDF Categories (Add / Edit / Delete) */}
          <div className="card">
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FolderTree size={18} color="var(--amber-hover)" />
              Manage PDF Categories ({materialCategories.length})
            </h3>
            <form onSubmit={handleSaveMaterialCategory} style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
              <input
                className="input"
                style={{ flex: '1 1 180px' }}
                required
                value={matCatInput}
                onChange={(e) => setMatCatInput(e.target.value)}
                placeholder="Enter category name (e.g. Daily Vocabulary)"
              />
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={14} /> {editingMatCatId ? 'Update' : 'Add'}
              </button>
              {editingMatCatId && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setEditingMatCatId(null);
                    setMatCatInput('');
                  }}
                >
                  Cancel
                </button>
              )}
            </form>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {materialCategories.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>{c.name}</span>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setEditingMatCatId(c.id);
                        setMatCatInput(c.name);
                      }}
                      title="Edit Category"
                    >
                      <Edit3 size={13} />
                    </button>
                    {c.name.toLowerCase() !== 'general' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleDeleteMaterialCategory(c)}
                        title="Delete Category"
                      >
                        <Trash2 size={13} color="var(--rose)" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Published Speaking Material PDFs ({materials.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {materials.map((m) => (
                <div key={m.id} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 3 }}>
                      <span className="badge badge-navy" style={{ fontSize: '0.7rem' }}>{m.category || 'General'}</span>
                      <span style={{ fontWeight: 700 }}>{m.heading}</span>
                    </div>
                    {m.description && <div style={{ fontSize: '0.84rem', color: 'var(--slate)' }}>{m.description}</div>}
                    <a href={m.pdf_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.8rem', color: 'var(--amber-hover)' }}>
                      {m.pdf_url}
                    </a>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setEditingMatId(m.id);
                        setMatHeading(m.heading);
                        setMatCategory(m.category || 'General');
                        setMatDesc(m.description || '');
                        setMatPdfUrl(m.pdf_url);
                        setMatPdfBase64('');
                        setMatFileName('');
                      }}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleDeleteMaterial(m.id)}>
                      <Trash2 size={14} color="var(--rose)" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'ghostchat') {
    return (
      <div className="card">
        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Ban size={18} color="var(--rose)" /> English Room — Active 24h IP Bans ({bans.length})
        </h3>
        <p style={{ marginTop: 0, fontSize: '0.86rem', color: 'var(--slate)' }}>
          Ad banners have been removed so English Room stays 100% full-screen and distraction-free. Manage active safety bans below.
        </p>
        {bans.length === 0 ? (
          <div style={{ color: 'var(--slate)', fontSize: '0.88rem' }}>No active IP bans.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {bans.map((b) => (
              <div key={b.id} style={{ padding: 10, borderRadius: 10, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <strong>{b.ip}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--slate)' }}>{b.reason}</div>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => handleUnban(b.id)}>
                  Unban
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tab === 'bin') {
    return (
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Trash2 size={18} color="var(--rose)" /> Admin Bin / Trash ({binItems.length})
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--slate)' }}>
              Deleted courses, materials, topics, categories, and quiz questions stay here until restored or permanently purged. Clearing the Bin permanently deletes associated PDF files from disk.
            </p>
          </div>
          {binItems.length > 0 && (
            <button type="button" className="btn btn-sm" style={{ background: 'var(--rose)', color: '#fff' }} onClick={handleClearBin}>
              <Trash2 size={15} /> Clear Bin Permanently
            </button>
          )}
        </div>

        {binItems.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 32, color: 'var(--slate)' }}>
            <BookOpen size={30} style={{ marginBottom: 8, opacity: 0.6 }} />
            <div>The Bin is empty.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {binItems.map((item) => (
              <div key={item.id} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <span className="badge badge-navy" style={{ marginRight: 8 }}>{item.item_type}</span>
                  <strong>{item.title}</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--slate)', marginTop: 2 }}>
                    Deleted: {new Date(item.deleted_at).toLocaleString()}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleRestoreBin(item.id)}>
                    <RotateCcw size={14} /> Restore
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handlePermanentDeleteBin(item.id)}>
                    <Trash2 size={14} color="var(--rose)" /> Delete Forever
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tab === 'pages') {
    const selectCmsPage = (slug) => {
      setSelectedSlug(slug);
      const found = cmsPages.find((p) => p.slug === slug);
      setPageTitle(found?.title || '');
      setPageSubtitle(found?.subtitle || '');
      setPageContent(found?.content || '');
    };

    const handleSaveCmsPage = async (e) => {
      e.preventDefault();
      setSavingPage(true);
      try {
        await api.updatePage(selectedSlug, {
          title: pageTitle,
          subtitle: pageSubtitle,
          content: pageContent
        });
        notify(`Saved "${pageTitle}" (${selectedSlug}) to MySQL database!`);
        await loadTabData();
      } catch (err) {
        notify(err.message);
      } finally {
        setSavingPage(false);
      }
    };

    return (
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={18} color="var(--amber-hover)" /> Pages / Legal CMS Editor
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--slate)' }}>
              Edit About, Privacy Policy, and Cookie Policy pages dynamically with Live Preview.
            </p>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${pagePreview ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setPagePreview((v) => !v)}
          >
            {pagePreview ? 'Back to Editor' : 'Live Preview'}
          </button>
        </div>

        <div className="filter-pills" style={{ marginBottom: 18 }}>
          {[
            { slug: 'about', label: 'About (/about)' },
            { slug: 'privacy-policy', label: 'Privacy Policy (/privacy-policy)' },
            { slug: 'cookie-policy', label: 'Cookie Policy (/cookie-policy)' }
          ].map((item) => (
            <button
              key={item.slug}
              type="button"
              className={`filter-pill ${selectedSlug === item.slug ? 'active' : ''}`}
              onClick={() => selectCmsPage(item.slug)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {pagePreview ? (
          <div className="card" style={{ background: 'var(--cream)' }}>
            <h2 style={{ marginTop: 0 }}>{pageTitle}</h2>
            {pageSubtitle && <p style={{ color: 'var(--slate)' }}>{pageSubtitle}</p>}
            <RichPageContent content={pageContent} />
          </div>
        ) : (
          <form onSubmit={handleSaveCmsPage} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="label">Page Title</label>
              <input className="input" required value={pageTitle} onChange={(e) => setPageTitle(e.target.value)} />
            </div>
            <div>
              <label className="label">Subtitle / Summary</label>
              <input className="input" value={pageSubtitle} onChange={(e) => setPageSubtitle(e.target.value)} />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
                <label className="label" style={{ marginBottom: 0 }}>Main Content (supports ## Headings, **Bold**, • Bullets, [Links](url))</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setPageContent((p) => `${p}\n\n## Section Heading\n`)}>+ Heading</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setPageContent((p) => `${p}**Bold Text**`)}>+ Bold</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setPageContent((p) => `${p}\n• Bullet point`)}>+ Bullet</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setPageContent((p) => `${p}[Contact Support](mailto:support@fluentpersonality.com)`)}>+ Support Link</button>
                </div>
              </div>
              <textarea
                className="input"
                rows={12}
                required
                value={pageContent}
                onChange={(e) => setPageContent(e.target.value)}
              />
            </div>
            <div>
              <button type="submit" className="btn btn-primary" disabled={savingPage}>
                <Save size={15} /> {savingPage ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    );
  }

  return null;
}
