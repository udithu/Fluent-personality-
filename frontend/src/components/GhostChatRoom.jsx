import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  AtSign,
  Ban,
  CheckCircle2,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  LogOut,
  MessageCircle,
  Mic,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smile,
  Square,
  Users,
  X
} from 'lucide-react';
import { api } from '../api';

const GUEST_STORAGE_KEY = 'fp_ghostchat_guest_id';
const DM_TTL_MS = 3600 * 1000; // 1 hour auto-expiry for private DMs
const QUICK_EMOJIS = ['😊', '👍', '🔥', '👏', '🎉', '❤️', '😂', '🙌', '💡', '✨'];

export default function GhostChatRoom({ onNavigate }) {
  const [guestInput, setGuestInput] = useState('');
  const [guestId, setGuestId] = useState(() => localStorage.getItem(GUEST_STORAGE_KEY) || '');
  const [robotChecked, setRobotChecked] = useState(false);
  const [challengeNums] = useState(() => {
    const a = Math.floor(2 + Math.random() * 6);
    const b = Math.floor(1 + Math.random() * 5);
    return { a, b, answer: a + b };
  });
  const [challengeInput, setChallengeInput] = useState('');
  const [joinError, setJoinError] = useState('');
  const [banInfo, setBanInfo] = useState(null);

  const [messages, setMessages] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);
  const [activeAds, setActiveAds] = useState([]);
  const [text, setText] = useState('');
  const [imageData, setImageData] = useState('');
  const [audioData, setAudioData] = useState('');
  const [recording, setRecording] = useState(false);
  const [sendError, setSendError] = useState('');
  const [sending, setSending] = useState(false);

  // Clickable Guest ID menu, inline 1-on-1 private chat, unread tracking & emoji picker
  const [selectedUser, setSelectedUser] = useState(null);
  const [privatePeer, setPrivatePeer] = useState(null);
  const [lastReadDmAt, setLastReadDmAt] = useState({});
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showJumpLatest, setShowJumpLatest] = useState(false);

  const feedRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const fileInputRef = useRef(null);

  const checkStatus = useCallback(async () => {
    try {
      const res = await api.getGhostChatStatus();
      if (res.banned) {
        setBanInfo({ expiresAt: res.expiresAt, reason: res.reason });
        localStorage.removeItem(GUEST_STORAGE_KEY);
        setGuestId('');
      } else {
        setBanInfo(null);
      }
      if (Array.isArray(res.activeAds)) setActiveAds(res.activeAds);
    } catch {
      // ignore transient network errors
    }
  }, []);

  const isDmActive = (m, nowMs = Date.now()) => {
    if (!m?.recipientId) return true;
    const exp = m.expiresAt || new Date(m.createdAt).getTime() + DM_TTL_MS;
    return nowMs < exp;
  };

  const openPrivateDm = (peerId) => {
    if (!peerId || peerId === guestId) return;
    setPrivatePeer(peerId);
    setSelectedUser(null);
    setLastReadDmAt((prev) => ({ ...prev, [peerId]: Date.now() }));
  };

  const fetchMessages = useCallback(async () => {
    if (!guestId) return;
    try {
      const res = await api.getGhostChatMessages(guestId);
      const raw = Array.isArray(res.messages) ? res.messages : [];
      const nowMs = Date.now();
      const publicMsgs = raw.filter((m) => !m.recipientId).slice(-50);
      const activeDms = raw.filter((m) => m.recipientId && isDmActive(m, nowMs));
      setMessages([...publicMsgs, ...activeDms]);
      if (Array.isArray(res.activeUsers)) setActiveUsers(res.activeUsers);
      if (Array.isArray(res.activeAds)) setActiveAds(res.activeAds);
    } catch (err) {
      if (/blocked|ban/i.test(err.message)) {
        setBanInfo({ reason: err.message });
        localStorage.removeItem(GUEST_STORAGE_KEY);
        setGuestId('');
      }
    }
  }, [guestId]);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  useEffect(() => {
    if (!guestId) return;
    fetchMessages();
    const timer = setInterval(fetchMessages, 2200);
    // Prune expired 1-hour private DMs every 30 seconds
    const dmCleanupTimer = setInterval(() => {
      const nowMs = Date.now();
      setMessages((prev) => prev.filter((m) => isDmActive(m, nowMs)));
    }, 30000);
    return () => {
      clearInterval(timer);
      clearInterval(dmCleanupTimer);
    };
  }, [guestId, fetchMessages]);

  useEffect(() => {
    if (privatePeer) {
      setLastReadDmAt((prev) => ({ ...prev, [privatePeer]: Date.now() }));
    }
  }, [privatePeer, messages.length]);

  const scrollToLatest = () => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
      setShowJumpLatest(false);
    }
  };

  useEffect(() => {
    if (!showJumpLatest && feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages.length, privatePeer, showJumpLatest]);

  const handleFeedScroll = () => {
    const el = feedRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowJumpLatest(distanceFromBottom > 90);
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setJoinError('');
    if (!robotChecked || Number(challengeInput) !== challengeNums.answer) {
      setJoinError('Please check "You are not a robot" and solve the quick verification.');
      return;
    }
    try {
      const res = await api.joinGhostChat({
        guestId: guestInput,
        humanVerified: true
      });
      localStorage.setItem(GUEST_STORAGE_KEY, res.guestId);
      setGuestId(res.guestId);
      setGuestInput('');
    } catch (err) {
      setJoinError(err.message);
      if (/blocked|ban/i.test(err.message)) {
        setBanInfo({ reason: err.message });
      }
    }
  };

  const handleLogoutChat = () => {
    localStorage.removeItem(GUEST_STORAGE_KEY);
    setGuestId('');
    setMessages([]);
    setPrivatePeer(null);
    setSelectedUser(null);
  };

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setSendError('Please choose an image smaller than 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setImageData(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const startVoiceRecord = async () => {
    setSendError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => setAudioData(String(reader.result || ''));
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setSendError('Microphone permission denied. Please allow mic access to send voice notes.');
    }
  };

  const stopVoiceRecord = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() && !imageData && !audioData) return;
    setSendError('');
    setSending(true);
    try {
      await api.sendGhostChatMessage({
        senderId: guestId,
        recipientId: privatePeer || null,
        text,
        imageData,
        audioData
      });
      setText('');
      setImageData('');
      setAudioData('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await fetchMessages();
      scrollToLatest();
    } catch (err) {
      setSendError(err.message);
      if (/kicked|blocked|24 hours/i.test(err.message)) {
        setBanInfo({ reason: err.message });
        localStorage.removeItem(GUEST_STORAGE_KEY);
        setGuestId('');
      }
    } finally {
      setSending(false);
    }
  };

  const nowMs = Date.now();
  const activeDms = messages.filter((m) => m.recipientId && isDmActive(m, nowMs));
  const dmPeerSet = new Set();
  const unreadByPeer = {};
  for (const m of activeDms) {
    const peer = m.senderId === guestId ? m.recipientId : m.senderId;
    if (!peer || peer === guestId) continue;
    dmPeerSet.add(peer);
    if (m.senderId === peer && peer !== privatePeer) {
      const msgMs = new Date(m.createdAt).getTime();
      const readMs = lastReadDmAt[peer] || 0;
      if (msgMs > readMs) {
        unreadByPeer[peer] = (unreadByPeer[peer] || 0) + 1;
      }
    }
  }
  if (privatePeer) dmPeerSet.add(privatePeer);
  const dmPeers = Array.from(dmPeerSet);
  const totalUnreadDms = Object.values(unreadByPeer).reduce((a, b) => a + b, 0);

  const visibleMessages = messages.filter((m) => {
    if (privatePeer) {
      return (
        isDmActive(m, nowMs) &&
        ((m.senderId === guestId && m.recipientId === privatePeer) ||
          (m.senderId === privatePeer && m.recipientId === guestId))
      );
    }
    return !m.recipientId;
  });

  if (banInfo) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 620 }}>
          <div className="card" style={{ textAlign: 'center', padding: 36, borderColor: 'var(--rose)' }}>
            <Ban size={42} color="var(--rose)" style={{ marginBottom: 12 }} />
            <h2 style={{ margin: '0 0 8px' }}>Access Temporarily Blocked (24 Hours)</h2>
            <p style={{ color: 'var(--slate)', marginBottom: 14 }}>
              {banInfo.reason || 'Your IP has been blocked for 24 hours due to violating GhostChat safety & anti-spam rules.'}
            </p>
            {banInfo.expiresAt && (
              <p style={{ fontSize: '0.84rem', color: 'var(--slate)' }}>
                Block expires: <strong>{new Date(banInfo.expiresAt).toLocaleString()}</strong>
              </p>
            )}
            <button type="button" className="btn btn-outline" onClick={() => onNavigate('/')}>
              Return to Home
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!guestId) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 560 }}>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span className="badge badge-amber">
                <MessageCircle size={13} /> GhostChat • English Live Room
              </span>
              <span className="badge badge-emerald">No Password Needed</span>
            </div>
            <h1 style={{ margin: '0 0 8px', fontSize: '1.7rem' }}>Enter English Live Chat Room</h1>
            <p style={{ color: 'var(--slate)', fontSize: '0.92rem', marginBottom: 20 }}>
              Pick any Guest ID to start practicing English live. Messages stay in a rolling 50-message stream and are never saved to disk.
            </p>

            <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="label">Your Guest ID / Display Name</label>
                <input
                  className="input"
                  required
                  minLength={2}
                  maxLength={24}
                  placeholder="e.g. Aarav_Speaks or Learner99"
                  value={guestInput}
                  onChange={(e) => setGuestInput(e.target.value)}
                />
              </div>

              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  border: '1px solid var(--border)',
                  background: 'var(--cream)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <input
                    id="robot-check"
                    type="checkbox"
                    checked={robotChecked}
                    onChange={(e) => setRobotChecked(e.target.checked)}
                    style={{ width: 18, height: 18, accentColor: 'var(--amber)' }}
                  />
                  <label htmlFor="robot-check" style={{ fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <ShieldCheck size={16} color="var(--emerald)" /> You are not a robot
                  </label>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.86rem', color: 'var(--slate)' }}>
                    Quick check: What is <strong>{challengeNums.a} + {challengeNums.b}</strong>?
                  </span>
                  <input
                    type="number"
                    className="input"
                    style={{ maxWidth: 96, padding: '6px 10px' }}
                    required
                    value={challengeInput}
                    onChange={(e) => setChallengeInput(e.target.value)}
                    placeholder="Ans"
                  />
                </div>
              </div>

              <div style={{ fontSize: '0.8rem', color: 'var(--slate)', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                <ShieldAlert size={15} color="var(--amber-hover)" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Strictly respectful English practice only. Sexual/NSFW content or spam triggers an automatic kick & 24-hour IP ban.</span>
              </div>

              {joinError && (
                <div style={{ color: 'var(--rose)', fontWeight: 700, fontSize: '0.88rem' }}>{joinError}</div>
              )}

              <button type="submit" className="btn btn-primary btn-lg">
                <CheckCircle2 size={18} /> Join Live Chat Room
              </button>
            </form>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section" style={{ paddingTop: 28, paddingBottom: 36 }}>
      <div className="container" style={{ maxWidth: 980 }}>
        {/* Admin-managed Ad Banners inside Live Chat Room */}
        {activeAds.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
            {activeAds.map((ad) => (
              <div
                key={ad.id}
                className="card"
                style={{
                  padding: '12px 18px',
                  background: 'linear-gradient(90deg, #0B2545 0%, #13315C 100%)',
                  color: '#FFFFFF',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                  borderColor: 'var(--amber)'
                }}
              >
                <div>
                  <span className="badge badge-amber" style={{ marginRight: 8 }}>{ad.badge_text || 'Sponsored'}</span>
                  <strong style={{ color: '#FFFFFF' }}>{ad.title}</strong>
                  {ad.subtitle && <div style={{ fontSize: '0.82rem', color: '#CBD5E1', marginTop: 3 }}>{ad.subtitle}</div>}
                </div>
                {ad.cta_text && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      if (/^https?:\/\//i.test(ad.cta_link)) {
                        window.open(ad.cta_link, '_blank', 'noopener,noreferrer');
                      } else {
                        onNavigate(ad.cta_link || '/courses');
                      }
                    }}
                  >
                    <span>{ad.cta_text}</span>
                    <ExternalLink size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {/* Room Header */}
          <div
            style={{
              padding: '14px 20px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              background: 'var(--cream)'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: '1.2rem' }}>
                  {privatePeer ? `Private DM with @${privatePeer}` : 'GhostChat — English Live Room'}
                </h2>
                <span className="badge badge-emerald">
                  <Users size={12} /> {activeUsers.length || 1} Online
                </span>
                {privatePeer ? (
                  <span className="badge badge-amber" title="Private DMs automatically expire after 1 hour">
                    <Clock size={12} /> Auto-deletes in 1 hr
                  </span>
                ) : (
                  <span className="badge badge-navy">Rolling 50-msg Stream</span>
                )}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--slate)', marginTop: 3 }}>
                Logged in as <strong>@{guestId}</strong> • Open session (no auto-logout) • Click any Guest ID to @mention or DM
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {privatePeer && (
                <button type="button" className="btn btn-navy btn-sm" onClick={() => setPrivatePeer(null)}>
                  Back to Public Room
                </button>
              )}
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogoutChat}>
                <LogOut size={14} /> Leave Room
              </button>
            </div>
          </div>

          {/* Room & Private DM Thread Switcher */}
          <div
            style={{
              padding: '8px 20px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap'
            }}
          >
            <button
              type="button"
              className={`btn btn-sm ${!privatePeer ? 'btn-navy' : 'btn-outline'}`}
              onClick={() => setPrivatePeer(null)}
            >
              Public Live Room
            </button>
            {dmPeers.map((peer) => {
              const unread = unreadByPeer[peer] || 0;
              return (
                <button
                  key={peer}
                  type="button"
                  className={`btn btn-sm ${privatePeer === peer ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => openPrivateDm(peer)}
                >
                  <MessageCircle size={13} /> @{peer}
                  {unread > 0 && (
                    <span
                      style={{
                        marginLeft: 4,
                        background: 'var(--rose)',
                        color: '#fff',
                        borderRadius: 999,
                        padding: '1px 6px',
                        fontSize: '0.72rem',
                        fontWeight: 800
                      }}
                    >
                      {unread}
                    </span>
                  )}
                </button>
              );
            })}
            {totalUnreadDms > 0 && !privatePeer && (
              <span style={{ fontSize: '0.78rem', color: 'var(--rose)', fontWeight: 700, marginLeft: 'auto' }}>
                {totalUnreadDms} unread DM{totalUnreadDms > 1 ? 's' : ''}
              </span>
            )}
          </div>

          {/* Clickable Guest ID action bar */}
          {selectedUser && (
            <div
              style={{
                padding: '8px 20px',
                background: 'rgba(245, 158, 11, 0.14)',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8
              }}
            >
              <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                Selected Learner: <strong>@{selectedUser}</strong>
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setPrivatePeer(null);
                    setText((prev) => `${prev ? `${prev} ` : ''}@${selectedUser} `);
                    setSelectedUser(null);
                  }}
                >
                  <AtSign size={13} /> @Mention in Room
                </button>
                {selectedUser !== guestId && (
                  <button
                    type="button"
                    className="btn btn-navy btn-sm"
                    onClick={() => openPrivateDm(selectedUser)}
                  >
                    <MessageCircle size={13} /> Private 1-on-1 Chat
                  </button>
                )}
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedUser(null)}>
                  <X size={15} />
                </button>
              </div>
            </div>
          )}

          {/* Continuous Live Stream Feed */}
          <div style={{ position: 'relative' }}>
            <div
              ref={feedRef}
              onScroll={handleFeedScroll}
              style={{
                height: 420,
                overflowY: 'auto',
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 12
              }}
            >
              {visibleMessages.length === 0 ? (
                <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--slate)', maxWidth: 360 }}>
                  <MessageCircle size={32} style={{ marginBottom: 8, opacity: 0.6 }} />
                  <p style={{ margin: 0 }}>
                    {privatePeer
                      ? `Start a private English practice chat with @${privatePeer}.`
                      : 'No messages in the stream yet. Say hello in English to kick off the conversation!'}
                  </p>
                </div>
              ) : (
                visibleMessages.map((m) => {
                  const isMe = m.senderId === guestId;
                  return (
                    <div
                      key={m.id}
                      style={{
                        alignSelf: isMe ? 'flex-end' : 'flex-start',
                        maxWidth: '82%',
                        padding: '10px 14px',
                        borderRadius: 14,
                        background: isMe ? '#0B2545' : 'var(--cream)',
                        color: isMe ? '#FFFFFF' : 'var(--navy)',
                        border: isMe ? '1px solid #1E3A5F' : '1px solid var(--border)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, fontSize: '0.78rem' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedUser(m.senderId)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            cursor: 'pointer',
                            fontWeight: 800,
                            color: isMe ? '#FCD34D' : 'var(--amber-hover)'
                          }}
                          title="Click to @mention or start 1-on-1 private chat"
                        >
                          @{m.senderId}
                        </button>
                        {!isMe && !privatePeer && (
                          <button
                            type="button"
                            onClick={() => openPrivateDm(m.senderId)}
                            style={{
                              background: 'rgba(245, 158, 11, 0.16)',
                              color: 'var(--amber-hover)',
                              border: '1px solid rgba(245, 158, 11, 0.35)',
                              borderRadius: 6,
                              padding: '1px 6px',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                            title={`Send 1-on-1 private DM to @${m.senderId}`}
                          >
                            DM
                          </button>
                        )}
                        <span style={{ opacity: 0.7 }}>
                          {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      {m.text && <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.93rem', lineHeight: 1.45 }}>{m.text}</div>}
                      {m.imageData && (
                        <img
                          src={m.imageData}
                          alt="Shared in GhostChat"
                          style={{ maxWidth: 260, maxHeight: 220, borderRadius: 10, marginTop: 6, display: 'block' }}
                        />
                      )}
                      {m.audioData && (
                        <audio controls src={m.audioData} style={{ marginTop: 6, maxWidth: 240, height: 34 }} />
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {showJumpLatest && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={scrollToLatest}
                title="Jump to latest messages"
                style={{
                  position: 'absolute',
                  right: 18,
                  bottom: 14,
                  borderRadius: 999,
                  boxShadow: 'var(--shadow-md)'
                }}
              >
                <ArrowDown size={15} /> v
              </button>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSend}
            style={{
              padding: '12px 16px',
              borderTop: '1px solid var(--border)',
              background: 'var(--cream)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8
            }}
          >
            {(imageData || audioData || sendError) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                {imageData && (
                  <span className="badge badge-navy">
                    Photo attached{' '}
                    <button type="button" onClick={() => setImageData('')} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', marginLeft: 4 }}>
                      ×
                    </button>
                  </span>
                )}
                {audioData && (
                  <span className="badge badge-emerald">
                    Voice note ready{' '}
                    <button type="button" onClick={() => setAudioData('')} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', marginLeft: 4 }}>
                      ×
                    </button>
                  </span>
                )}
                {sendError && <span style={{ color: 'var(--rose)', fontSize: '0.84rem', fontWeight: 700 }}>{sendError}</span>}
              </div>
            )}

            {showEmojiPicker && (
              <div
                style={{
                  display: 'flex',
                  gap: 6,
                  flexWrap: 'wrap',
                  padding: '6px 10px',
                  borderRadius: 10,
                  background: 'var(--white)',
                  border: '1px solid var(--border)'
                }}
              >
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setText((prev) => `${prev}${em}`)}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '1.2rem',
                      cursor: 'pointer',
                      padding: '2px 5px',
                      borderRadius: 6
                    }}
                    title={`Insert ${em}`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleImagePick}
              />
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => fileInputRef.current?.click()}
                title="Attach photo"
              >
                <ImageIcon size={16} />
              </button>
              <button
                type="button"
                className={`btn btn-sm ${showEmojiPicker ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setShowEmojiPicker((v) => !v)}
                title="Insert emoji"
              >
                <Smile size={16} />
              </button>
              {!recording ? (
                <button type="button" className="btn btn-outline btn-sm" onClick={startVoiceRecord} title="Record voice note">
                  <Mic size={16} />
                </button>
              ) : (
                <button type="button" className="btn btn-sm" style={{ background: 'var(--rose)', color: '#fff' }} onClick={stopVoiceRecord}>
                  <Square size={14} /> Stop
                </button>
              )}

              <input
                className="input"
                style={{ flex: '1 1 200px' }}
                placeholder={
                  privatePeer
                    ? `Message @${privatePeer} privately...`
                    : 'Type in English (use @GuestID to mention)...'
                }
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={sending}>
                <Send size={16} /> Send
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
