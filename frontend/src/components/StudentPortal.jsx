import React, { useState } from 'react';
import { Award, Check, CheckSquare, Edit3, ExternalLink, Flame, LogOut, Mic, PenTool, RotateCcw, Snowflake, Trash2, X } from 'lucide-react';
import { api } from '../api';
import CertificateModal from './CertificateModal';

export default function StudentPortal({
  copy = {},
  user,
  progress,
  practiceLogs = [],
  practiceTrash = [],
  orders,
  settings,
  onOpenAuth,
  onLogout,
  onRefreshProgress,
  onNavigateCourses
}) {
  const [certCourse, setCertCourse] = useState(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState('');
  const [logsView, setLogsView] = useState('saved'); // 'saved' | 'trash'

  if (!user) {
    return (
      <section className="section">
        <div className="container">
          <div className="card" style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center', padding: 40 }}>
            <h2 style={{ marginTop: 0 }}>{copy.portalLoginPromptTitle || 'My Learning Portal'}</h2>
            <p style={{ color: 'var(--slate)', marginBottom: 20 }}>
              {copy.portalLoginPromptDesc ||
                'Log in or create a free student account to access your enrolled courses, track daily streaks, save speaking & writing logs, and download certificates.'}
            </p>
            <button type="button" className="btn btn-primary" onClick={onOpenAuth}>
              {copy.portalLoginBtn || 'Login / Register Now'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const handleToggleLesson = async (courseId, lessonId, currentlyDone) => {
    try {
      await api.toggleLesson(courseId, lessonId, !currentlyDone);
      onRefreshProgress();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleHomework = async (task) => {
    try {
      await api.toggleHomework(task.task_key, task.title, !task.completed);
      onRefreshProgress();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    try {
      await api.toggleHomework(`hw-${Date.now()}`, newTaskTitle.trim(), false);
      setNewTaskTitle('');
      onRefreshProgress();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveTaskEdit = async (taskId) => {
    if (!editingTaskTitle.trim()) return;
    try {
      await api.updateHomeworkTask(taskId, { title: editingTaskTitle.trim() });
      setEditingTaskId(null);
      setEditingTaskTitle('');
      onRefreshProgress();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this checklist / homework item?')) return;
    try {
      await api.deleteHomeworkTask(taskId);
      if (editingTaskId === taskId) {
        setEditingTaskId(null);
        setEditingTaskTitle('');
      }
      onRefreshProgress();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleMoveLogToBin = async (logId) => {
    try {
      await api.deletePracticeLog(logId);
      onRefreshProgress();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRestoreLog = async (logId) => {
    try {
      await api.restorePracticeLog(logId);
      onRefreshProgress();
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePermanentDeleteLog = async (logId) => {
    if (!window.confirm('Permanently delete this item? This cannot be undone.')) return;
    try {
      await api.permanentDeletePracticeLog(logId);
      onRefreshProgress();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUseFreeze = async () => {
    try {
      await api.useStreakFreeze();
      onRefreshProgress();
    } catch (err) {
      alert(err.message);
    }
  };

  const enrolledCourses = progress?.enrolledCourses || [];
  const homeworkTasks = progress?.homeworkTasks || [];

  return (
    <section className="section">
      <div className="container">
        {/* Header Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 28 }}>
          <div>
            <div className="section-eyebrow">{copy.portalEyebrow || 'Student Learning Portal'}</div>
            <h2 className="section-title">{copy.portalWelcome || 'Welcome back'}, {user.name}</h2>
            <p className="section-desc" style={{ marginTop: 4 }}>{user.email}</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={onNavigateCourses}>
              {copy.portalBrowseCourses || 'Browse More Courses'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={onLogout}>
              <LogOut size={15} /> {copy.portalLogout || 'Logout'}
            </button>
          </div>
        </div>

        {/* Metrics Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16, marginBottom: 30 }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 46, height: 46, borderRadius: 12, background: '#FEF3C7', color: 'var(--amber-hover)', display: 'grid', placeItems: 'center' }}>
              <Flame size={24} />
            </div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{progress?.streakDays || user.streak_days || 1} Days</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--slate)' }}>Daily Learning Streak</div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 46, height: 46, borderRadius: 12, background: '#E0F2FE', color: '#0369A1', display: 'grid', placeItems: 'center' }}>
                <Snowflake size={22} />
              </div>
              <div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{progress?.streakFreezes ?? user.streak_freezes ?? 2}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--slate)' }}>Streak Freezes</div>
              </div>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleUseFreeze}>
              Use
            </button>
          </div>

          <div className="card">
            <div style={{ fontSize: '0.82rem', color: 'var(--slate)' }}>Enrolled Programs</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{enrolledCourses.length}</div>
          </div>

          <div className="card">
            <div style={{ fontSize: '0.82rem', color: 'var(--slate)' }}>Practice Sessions Logged</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{practiceLogs.length}</div>
          </div>
        </div>

        {/* Enrolled Courses & Lesson Checklists */}
        <h3 style={{ marginBottom: 14 }}>My Enrolled Courses & Progress</h3>
        {enrolledCourses.length === 0 ? (
          <div className="card" style={{ marginBottom: 30, textAlign: 'center', padding: 32 }}>
            <p style={{ color: 'var(--slate)', marginTop: 0 }}>You have not enrolled in any course yet.</p>
            <button type="button" className="btn btn-primary" onClick={onNavigateCourses}>
              Explore Courses
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginBottom: 34 }}>
            {enrolledCourses.map((course) => (
              <div key={course.courseId} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
                  <div>
                    <span className="badge badge-navy" style={{ marginBottom: 6 }}>{course.category}</span>
                    <h4 style={{ margin: 0, fontSize: '1.25rem' }}>{course.title}</h4>
                    <div style={{ fontSize: '0.84rem', color: 'var(--slate)' }}>{course.duration}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    {(course.courseLinks && course.courseLinks.length > 0
                      ? course.courseLinks
                      : course.courseLink
                      ? [{ label: course.courseLinkLabel || 'Open Course Link', url: course.courseLink }]
                      : []
                    ).map((lnk, lIdx) => (
                      <a
                        key={lIdx}
                        href={lnk.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-navy btn-sm"
                      >
                        <ExternalLink size={15} /> {lnk.label || 'Open Resource'}
                      </a>
                    ))}
                    {(!course.courseLinks || course.courseLinks.length === 0) && !course.courseLink && (
                      <span className="badge badge-amber">Course links will appear here</span>
                    )}
                    <span className="badge badge-emerald">{course.progressPercent}% Complete</span>
                    {course.certificateAllowed ? (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => setCertCourse(course)}>
                        <Award size={15} /> Certificate Preview
                      </button>
                    ) : (
                      <span className="badge badge-amber" title="Admin approval required to unlock certificate">
                        <Award size={13} /> Certificate Pending Approval
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ height: 8, background: 'var(--border)', borderRadius: 999, marginBottom: 18, overflow: 'hidden' }}>
                  <div style={{ width: `${course.progressPercent}%`, height: '100%', background: 'var(--emerald)', transition: 'width 0.3s' }} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
                  {course.syllabus.map((mod, mIdx) => (
                    <div key={mod.moduleId || mIdx} style={{ background: 'var(--cream)', padding: 14, borderRadius: 12, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 8 }}>{mod.title}</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {(mod.lessons || []).map((les) => {
                          const done = course.completedLessonIds.includes(les.id);
                          return (
                            <label
                              key={les.id}
                              style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.85rem', cursor: 'pointer', color: done ? 'var(--emerald)' : 'var(--navy)' }}
                            >
                              <input
                                type="checkbox"
                                checked={done}
                                onChange={() => handleToggleLesson(course.courseId, les.id, done)}
                                style={{ marginTop: 3 }}
                              />
                              <span style={{ textDecoration: done ? 'line-through' : 'none' }}>{les.title}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Unlocked Course Images & Videos */}
                {((course.courseImages && course.courseImages.length > 0) ||
                  (course.courseVideos && course.courseVideos.length > 0)) && (
                  <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {course.courseImages && course.courseImages.length > 0 && (
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 8 }}>Unlocked Course Visuals & Slides</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
                          {course.courseImages.map((img, iIdx) => (
                            <a
                              key={iIdx}
                              href={img.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ display: 'block', textDecoration: 'none', color: 'inherit', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', background: 'var(--cream)' }}
                            >
                              <img src={img.url} alt={img.caption || course.title} style={{ width: '100%', height: 110, objectFit: 'cover', display: 'block' }} />
                              {img.caption && <div style={{ padding: '6px 8px', fontSize: '0.78rem', color: 'var(--slate)' }}>{img.caption}</div>}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {course.courseVideos && course.courseVideos.length > 0 && (
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 8 }}>Unlocked Course Videos</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                          {course.courseVideos.map((vid, vIdx) => (
                            <a
                              key={vIdx}
                              href={vid.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-outline btn-sm"
                            >
                              <ExternalLink size={14} /> {vid.title || `Watch Video ${vIdx + 1}`}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Homework & Practice History */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 24, marginBottom: 30 }}>
          <div className="card">
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckSquare size={20} color="var(--amber-hover)" /> {copy.portalHomeworkTitle || 'Homework & Daily Checklist'}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
              {homeworkTasks.length === 0 ? (
                <p style={{ color: 'var(--slate)', fontSize: '0.88rem', margin: 0 }}>
                  No checklist or homework items yet. Add your first daily fluency goal below!
                </p>
              ) : (
                homeworkTasks.map((task) => {
                  const isEditing = editingTaskId === task.id;
                  return (
                    <div
                      key={task.id || task.task_key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: 10,
                        borderRadius: 10,
                        background: 'var(--cream)',
                        border: '1px solid var(--border)'
                      }}
                    >
                      {isEditing ? (
                        <div style={{ display: 'flex', gap: 6, flex: 1, alignItems: 'center' }}>
                          <input
                            className="input"
                            value={editingTaskTitle}
                            onChange={(e) => setEditingTaskTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveTaskEdit(task.id);
                              } else if (e.key === 'Escape') {
                                setEditingTaskId(null);
                                setEditingTaskTitle('');
                              }
                            }}
                            autoFocus
                          />
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleSaveTaskEdit(task.id)}
                            aria-label="Save task"
                            title="Save"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setEditingTaskId(null);
                              setEditingTaskTitle('');
                            }}
                            aria-label="Cancel edit"
                            title="Cancel"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <label
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: 10,
                              cursor: 'pointer',
                              flex: 1,
                              minWidth: 0
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(task.completed)}
                              onChange={() => handleToggleHomework(task)}
                              style={{ marginTop: 3, flexShrink: 0 }}
                            />
                            <span
                              style={{
                                fontSize: '0.9rem',
                                textDecoration: task.completed ? 'line-through' : 'none',
                                color: task.completed ? 'var(--slate)' : 'var(--navy)',
                                wordBreak: 'break-word'
                              }}
                            >
                              {task.title}
                            </span>
                          </label>
                          {task.id && (
                            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ padding: '4px 6px' }}
                                title="Edit task"
                                aria-label="Edit task"
                                onClick={() => {
                                  setEditingTaskId(task.id);
                                  setEditingTaskTitle(task.title);
                                }}
                              >
                                <Edit3 size={14} color="var(--navy)" />
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ padding: '4px 6px' }}
                                title="Delete task"
                                aria-label="Delete task"
                                onClick={() => handleDeleteTask(task.id)}
                              >
                                <Trash2 size={14} color="var(--rose)" />
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            <form onSubmit={handleAddTask} style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add custom fluency goal..."
              />
              <button type="submit" className="btn btn-navy btn-sm">Add</button>
            </form>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>{copy.portalLogsTitle || 'Saved Speaking & Writing Logs'}</h3>
              <div style={{ display: 'inline-flex', gap: 6 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${logsView === 'saved' ? 'btn-navy' : 'btn-outline'}`}
                  onClick={() => setLogsView('saved')}
                >
                  {copy.portalSavedTab || 'Saved'} ({practiceLogs.length})
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${logsView === 'trash' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setLogsView('trash')}
                >
                  <Trash2 size={13} /> {copy.portalRecycleBinTab || 'Recycle Bin'} ({practiceTrash.length})
                </button>
              </div>
            </div>

            {logsView === 'saved' ? (
              practiceLogs.length === 0 ? (
                <p style={{ color: 'var(--slate)', fontSize: '0.9rem' }}>
                  No practice logs saved yet. Visit the Practice Lab to record or write!
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 340, overflowY: 'auto' }}>
                  {practiceLogs.map((log) => (
                    <div key={log.id} style={{ padding: 12, borderRadius: 10, background: 'var(--cream)', border: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span className={`badge ${log.type === 'speaking' ? 'badge-amber' : 'badge-navy'}`}>
                          {log.type === 'speaking' ? <Mic size={12} /> : <PenTool size={12} />}
                          {log.type.toUpperCase()}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--slate)' }}>
                            {new Date(log.created_at).toLocaleDateString('en-IN')}
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '4px 6px' }}
                            title="Move to Recycle Bin"
                            aria-label="Move to Recycle Bin"
                            onClick={() => handleMoveLogToBin(log.id)}
                          >
                            <Trash2 size={14} color="var(--rose)" />
                          </button>
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: 4 }}>{log.prompt}</div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--slate)' }}>{log.content.slice(0, 140)}{log.content.length > 140 ? '...' : ''}</div>
                      {log.audio_data && <audio controls src={log.audio_data} style={{ width: '100%', marginTop: 8, height: 34 }} />}
                    </div>
                  ))}
                </div>
              )
            ) : practiceTrash.length === 0 ? (
              <p style={{ color: 'var(--slate)', fontSize: '0.9rem' }}>
                Recycle Bin is empty. Deleted speaking &amp; writing logs appear here before permanent removal.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 340, overflowY: 'auto' }}>
                {practiceTrash.map((log) => (
                  <div key={log.id} style={{ padding: 12, borderRadius: 10, background: 'var(--cream)', border: '1px dashed var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                      <span className={`badge ${log.type === 'speaking' ? 'badge-amber' : 'badge-navy'}`}>
                        {log.type === 'speaking' ? <Mic size={12} /> : <PenTool size={12} />}
                        {log.type.toUpperCase()}
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ padding: '4px 8px', fontSize: '0.76rem' }}
                          onClick={() => handleRestoreLog(log.id)}
                        >
                          <RotateCcw size={13} /> Restore
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ padding: '4px 8px', fontSize: '0.76rem', background: 'var(--rose)', color: '#fff' }}
                          onClick={() => handlePermanentDeleteLog(log.id)}
                        >
                          <Trash2 size={13} /> Delete Forever
                        </button>
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: 4 }}>{log.prompt}</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--slate)' }}>{log.content.slice(0, 140)}{log.content.length > 140 ? '...' : ''}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Order History */}
        {orders.length > 0 && (
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Order & Receipt History</h3>
            <div className="table-wrap">
              <table className="compare-table" style={{ minWidth: 520 }}>
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Courses</th>
                    <th>Coupon</th>
                    <th>Total Paid</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td>{o.order_number}</td>
                      <td>{o.items.map((i) => i.title).join(', ')}</td>
                      <td>{o.coupon_code || '—'}</td>
                      <td>₹{o.total_inr.toLocaleString('en-IN')}</td>
                      <td><span className="badge badge-emerald">{o.payment_status.toUpperCase()}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <CertificateModal
        course={certCourse}
        studentName={user.name}
        settings={settings}
        onClose={() => setCertCourse(null)}
      />
    </section>
  );
}
