import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  AtSign,
  Ban,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  LogOut,
  MessageCircle,
  Mic,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smile,
  Square,
  Trash2,
  Users,
  X
} from 'lucide-react';
import { api } from '../api';
import { compressImageFileToDataUrl } from '../utils/compressImage';

const GUEST_STORAGE_KEY = 'fp_ghostchat_guest_id';
const SESSION_TOKEN_KEY = 'fp_ghostchat_session_token';
const DM_TTL_MS = 3600 * 1000; // 1 hour auto-expiry for private DMs
const QUICK_EMOJIS = ['😊', '👍', '🔥', '👏', '🎉', '❤️', '😂', '🙌', '💡', '✨'];

// Instant client-side English suggestion while typing (zero latency)
function getLiveDraftSuggestion(rawText) {
  const original = String(rawText || '').trim();
  if (original.length < 4 || !/[a-zA-Z]{2,}/.test(original)) return '';
  let fixed = original;
  const rules = [
    [/\b(i)\s+(going|coming|doing|working|eating|sleeping|studying|playing|learning|watching|waiting|trying|living|staying|talking|reading|writing|thinking)\b/gi, 'I am $2'],
    [/\b(he|she|it)\s+(going|coming|doing|working|eating|sleeping|studying|playing|learning|watching|waiting|trying|living|staying|talking|reading|writing)\b/gi, '$1 is $2'],
    [/\b(you|we|they)\s+(going|coming|doing|working|eating|sleeping|studying|playing|learning|watching|waiting|trying|living|staying|talking|reading|writing)\b/gi, '$1 are $2'],
    [/\bwhere\s+(you|we|they)\s+going\b/gi, 'where are $1 going'],
    [/\bwhat\s+(you|we|they)\s+doing\b/gi, 'what are $1 doing'],
    [/\bi\s+want\s+go\b/gi, 'I want to go'],
    [/\bi\s+want\s+learn\b/gi, 'I want to learn'],
    [/\bi\s+am\s+agree\b/gi, 'I agree'],
    [/\bi\s+am\s+having\s+(a|an|two|three|some|many)\b/gi, 'I have $1'],
    [/\bdidn['’]?t\s+went\b/gi, "didn't go"],
    [/\bdidn['’]?t\s+knew\b/gi, "didn't know"],
    [/\bdidn['’]?t\s+ate\b/gi, "didn't eat"],
    [/\byesterday\s+i\s+go\b/gi, 'Yesterday I went'],
    [/\b(he|she)\s+don['’]?t\b/gi, "$1 doesn't"],
    [/\bmore\s+better\b/gi, 'much better'],
    [/\bcan\s+able\s+to\b/gi, 'can'],
    [/\bgoing\s+to\s+market\b/gi, 'going to the market'],
    [/\bgoing\s+to\s+office\b/gi, 'going to the office'],
    [/\bmyself\s+([A-Z][a-z]+)\b/g, "I'm $1"],
    [/\brevert\s+back\b/gi, 'get back to you'],
    [/\brepeat\s+again\b/gi, 'repeat']
  ];
  let changed = false;
  for (const [rx, rep] of rules) {
    if (rx.test(fixed)) {
      fixed = fixed.replace(rx, rep);
      changed = true;
    }
  }
  if (!changed) return '';
  fixed = fixed.replace(/\bi\b/g, 'I');
  if (/^[a-z]/.test(fixed)) fixed = fixed[0].toUpperCase() + fixed.slice(1);
  return fixed.trim();
}

export default function GhostChatRoom({ copy = {}, onNavigate }) {
  const [guestInput, setGuestInput] = useState('');
  const [guestId, setGuestId] = useState(() => localStorage.getItem(GUEST_STORAGE_KEY) || '');
  const [sessionToken, setSessionToken] = useState(() => localStorage.getItem(SESSION_TOKEN_KEY) || '');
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
  const [showMessagesBox, setShowMessagesBox] = useState(false);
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
      const res = await api.getGhostChatMessages(guestId, sessionToken);
      const raw = Array.isArray(res.messages) ? res.messages : [];
      const nowMs = Date.now();
      const publicMsgs = raw.filter((m) => !m.recipientId).slice(-50);
      const activeDms = raw.filter((m) => m.recipientId && isDmActive(m, nowMs));
      setMessages([...publicMsgs, ...activeDms]);
      if (Array.isArray(res.activeUsers)) setActiveUsers(res.activeUsers);
    } catch (err) {
      if (/blocked|ban/i.test(err.message)) {
        setBanInfo({ reason: err.message });
        localStorage.removeItem(GUEST_STORAGE_KEY);
        localStorage.removeItem(SESSION_TOKEN_KEY);
        setGuestId('');
        setSessionToken('');
      }
    }
  }, [guestId, sessionToken]);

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
        humanVerified: true,
        sessionToken
      });
      localStorage.setItem(GUEST_STORAGE_KEY, res.guestId);
      if (res.sessionToken) {
        localStorage.setItem(SESSION_TOKEN_KEY, res.sessionToken);
        setSessionToken(res.sessionToken);
      }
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
    if (guestId) {
      api.leaveGhostChat({ guestId, sessionToken }).catch(() => {});
    }
    localStorage.removeItem(GUEST_STORAGE_KEY);
    localStorage.removeItem(SESSION_TOKEN_KEY);
    setGuestId('');
    setSessionToken('');
    setMessages([]);
    setPrivatePeer(null);
    setSelectedUser(null);
  };

  const handleDeleteForEveryone = async (msgId) => {
    if (!msgId || !guestId) return;
    try {
      await api.deleteGhostChatMessage(msgId, { senderId: guestId, sessionToken });
      setMessages((prev) => prev.filter((m) => m.id !== msgId));
    } catch (err) {
      setSendError(err.message || 'Could not delete message.');
    }
  };

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setSendError('Please choose an image smaller than 10 MB.');
      return;
    }
    try {
      const compressed = await compressImageFileToDataUrl(file, { maxWidth: 960, maxHeight: 960, quality: 0.78 });
      if (compressed) setImageData(compressed);
    } catch {
      setSendError('Could not process photo. Please try another image.');
    }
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
        sessionToken,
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
  const lastDmByPeer = {};
  for (const m of activeDms) {
    const peer = m.senderId === guestId ? m.recipientId : m.senderId;
    if (!peer || peer === guestId) continue;
    dmPeerSet.add(peer);
    lastDmByPeer[peer] = m;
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
              {banInfo.reason || 'Your IP has been blocked for 24 hours due to violating English Room safety & anti-spam rules.'}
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
      <section className="section" style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', padding: '20px 14px' }}>
        <div className="container" style={{ maxWidth: 540, width: '100%', padding: 0 }}>
          <div className="card" style={{ padding: 'clamp(18px, 4vw, 28px)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="badge badge-amber">
                  <MessageCircle size={13} /> English Room
                </span>
                <span className="badge badge-emerald">{copy.chatJoinNoPass || 'No Password Needed'}</span>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => onNavigate('/')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <ArrowLeft size={14} /> {copy.chatJoinBack || 'Back'}
              </button>
            </div>
            <h1 style={{ margin: '0 0 8px', fontSize: '1.7rem' }}>{copy.chatJoinTitle || 'Join English Room'}</h1>
            <p style={{ color: 'var(--slate)', fontSize: '0.92rem', marginBottom: 20 }}>
              {copy.chatJoinDesc ||
                'Pick any username to start practicing English live with fellow learners. Conversations stay temporary and are never saved to disk.'}
            </p>

            <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="label">{copy.chatJoinInputLabel || 'Your Username / Display Name'}</label>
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
                <CheckCircle2 size={18} /> {copy.chatJoinBtn || 'Join Live Chat Room'}
              </button>
            </form>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      style={{
        position: 'fixed',
        inset: 0,
        height: '100dvh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--white)',
        overflow: 'hidden',
        zIndex: 100
      }}
    >
      <div
        style={{
          flex: 1,
          minHeight: 0,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            padding: 0,
            overflow: 'hidden',
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            background: 'var(--white)'
          }}
        >
          {/* Full-Screen Top Header with Back Button */}
          <div
            style={{
              flexShrink: 0,
              padding: '10px 12px',
              borderBottom: '2px solid #F59E0B',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              background: '#0B2545',
              color: '#FFFFFF'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
              <button
                type="button"
                onClick={() => onNavigate('/')}
                aria-label="Back to Home"
                title="Back to Home"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  border: '1px solid rgba(255,255,255,0.25)',
                  background: 'rgba(255,255,255,0.1)',
                  color: '#FFFFFF',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  flexShrink: 0
                }}
              >
                <ArrowLeft size={16} />
              </button>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <h2 style={{ margin: 0, fontSize: '1rem', color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {privatePeer ? `DM: ${privatePeer}` : 'English Room'}
                  </h2>
                  <span className="badge badge-emerald" style={{ fontSize: '0.7rem', padding: '2px 7px' }}>
                    <Users size={11} /> {activeUsers.length || 1}
                  </span>
                  {privatePeer && (
                    <span className="badge badge-amber" style={{ fontSize: '0.68rem', padding: '2px 7px' }} title="Private DMs automatically expire after 1 hour">
                      <Clock size={11} /> 1 hr
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#CBD5E1', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {guestId} • Tap any name to Mention or DM
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => setShowMessagesBox((v) => !v)}
                style={{
                  height: 34,
                  padding: '0 10px',
                  borderRadius: 9,
                  border: '1px solid rgba(255,255,255,0.25)',
                  background: totalUnreadDms > 0 ? '#F59E0B' : showMessagesBox ? 'rgba(245,158,11,0.25)' : 'rgba(255,255,255,0.1)',
                  color: totalUnreadDms > 0 ? '#0B2545' : '#FFFFFF',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  touchAction: 'manipulation'
                }}
              >
                <MessageCircle size={14} />
                <span>DMs</span>
                {totalUnreadDms > 0 && (
                  <span
                    style={{
                      background: 'var(--rose)',
                      color: '#fff',
                      borderRadius: 999,
                      padding: '1px 5px',
                      fontSize: '0.68rem',
                      fontWeight: 800
                    }}
                  >
                    {totalUnreadDms}
                  </span>
                )}
              </button>
              {privatePeer && (
                <button
                  type="button"
                  onClick={() => setPrivatePeer(null)}
                  style={{
                    height: 34,
                    padding: '0 10px',
                    borderRadius: 9,
                    border: '1px solid rgba(245,158,11,0.55)',
                    background: 'rgba(245,158,11,0.18)',
                    color: '#FDE68A',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Room
                </button>
              )}
              <button
                type="button"
                onClick={handleLogoutChat}
                title="Leave Chat Room"
                style={{
                  height: 34,
                  padding: '0 10px',
                  borderRadius: 9,
                  border: '1px solid rgba(255,255,255,0.22)',
                  background: 'rgba(239,68,68,0.18)',
                  color: '#FECACA',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <LogOut size={13} />
              </button>
            </div>
          </div>

          {/* Messages Box / Thread Switcher (collapsible + always shows unread highlights) */}
          {(showMessagesBox || dmPeers.length > 0) && (
            <div
              style={{
                flexShrink: 0,
                padding: '7px 14px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                flexWrap: 'wrap',
                background: totalUnreadDms > 0 ? 'rgba(245, 158, 11, 0.08)' : 'transparent'
              }}
            >
              <button
                type="button"
                className={`btn btn-sm ${!privatePeer ? 'btn-navy' : 'btn-outline'}`}
                onClick={() => setPrivatePeer(null)}
                style={{ padding: '4px 10px', fontSize: '0.78rem', touchAction: 'manipulation' }}
              >
                Public Room
              </button>
              {dmPeers.map((peer) => {
                const unread = unreadByPeer[peer] || 0;
                const previewText = lastDmByPeer[peer]?.text || (lastDmByPeer[peer]?.imageData ? '📷 Photo' : lastDmByPeer[peer]?.audioData ? '🎤 Voice' : '');
                return (
                  <button
                    key={peer}
                    type="button"
                    className={`btn btn-sm ${privatePeer === peer ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => openPrivateDm(peer)}
                    title={previewText ? `Last DM: ${previewText}` : `Chat with @${peer}`}
                    style={{
                      padding: '4px 10px',
                      fontSize: '0.78rem',
                      touchAction: 'manipulation',
                      borderColor: unread > 0 ? 'var(--rose)' : undefined
                    }}
                  >
                    <MessageCircle size={12} /> {peer}
                    {unread > 0 && (
                      <span
                        style={{
                          marginLeft: 4,
                          background: 'var(--rose)',
                          color: '#fff',
                          borderRadius: 999,
                          padding: '1px 6px',
                          fontSize: '0.7rem',
                          fontWeight: 800
                        }}
                      >
                        {unread}
                      </span>
                    )}
                  </button>
                );
              })}
              {showMessagesBox && dmPeers.length === 0 && (
                <span style={{ fontSize: '0.78rem', color: 'var(--slate)' }}>
                  No active 1-on-1 DMs yet — tap any user’s Guest ID or DM button to start.
                </span>
              )}
            </div>
          )}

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
                Selected: <strong>{selectedUser}</strong>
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

          {/* Continuous Live Stream Feed (flex: 1 so mobile keyboard never squishes input) */}
          <div style={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <div
              ref={feedRef}
              onScroll={handleFeedScroll}
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10
              }}
            >
              {visibleMessages.length === 0 ? (
                <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--slate)', maxWidth: 360 }}>
                  <MessageCircle size={32} style={{ marginBottom: 8, opacity: 0.6 }} />
                  <p style={{ margin: 0 }}>
                    {privatePeer
                      ? `Start a private English practice chat with ${privatePeer}.`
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
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 4, fontSize: '0.78rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            type="button"
                            onClick={() => setSelectedUser(m.senderId)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: '2px 4px 2px 0',
                              cursor: 'pointer',
                              touchAction: 'manipulation',
                              fontWeight: 800,
                              color: isMe ? '#FCD34D' : 'var(--amber-hover)'
                            }}
                            title="Click to Mention or start 1-on-1 private DM"
                          >
                            {m.senderId}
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
                              title={`Send 1-on-1 private DM to ${m.senderId}`}
                            >
                              DM
                            </button>
                          )}
                          <span style={{ opacity: 0.7 }}>
                            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        {isMe && (
                          <button
                            type="button"
                            onClick={() => handleDeleteForEveryone(m.id)}
                            title="Delete for Everyone"
                            aria-label="Delete for Everyone"
                            style={{
                              background: 'rgba(239, 68, 68, 0.16)',
                              color: '#FCA5A5',
                              border: '1px solid rgba(239, 68, 68, 0.35)',
                              borderRadius: 6,
                              padding: '2px 6px',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4
                            }}
                          >
                            <Trash2 size={11} />
                            {m.imageData ? <span>Delete for Everyone</span> : null}
                          </button>
                        )}
                      </div>
                      {m.text && <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.93rem', lineHeight: 1.45 }}>{m.text}</div>}
                      {m.correctedText && (
                        <div
                          style={{
                            marginTop: 5,
                            paddingTop: 4,
                            borderTop: isMe ? '1px solid rgba(255,255,255,0.16)' : '1px solid rgba(11,37,69,0.12)',
                            fontSize: '0.78rem',
                            lineHeight: 1.38,
                            fontStyle: 'italic',
                            opacity: 0.62,
                            whiteSpace: 'pre-wrap'
                          }}
                          title="Suggested natural English"
                        >
                          ↳ {m.correctedText}
                        </div>
                      )}
                      {m.imageData && (
                        <img
                          src={m.imageData}
                          alt="Shared in English Room"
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

          {/* Mobile-Friendly Composer with Live Suggestion Above Keyboard */}
          <form
            onSubmit={handleSend}
            style={{
              flexShrink: 0,
              padding: '8px 10px calc(10px + env(safe-area-inset-bottom))',
              borderTop: '1px solid var(--border)',
              background: 'var(--cream)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6
            }}
          >
            {/* Live @mention keyboard autocomplete bar */}
            {(() => {
              const mentionMatch = text.match(/(?:^|\s)@([a-zA-Z0-9_.-]*)$/);
              if (!mentionMatch) return null;
              const q = mentionMatch[1].toLowerCase();
              const matches = activeUsers
                .filter((u) => u && u !== guestId && u.toLowerCase().includes(q))
                .slice(0, 6);
              if (matches.length === 0) return null;
              return (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    flexWrap: 'wrap',
                    padding: '5px 8px',
                    borderRadius: 10,
                    background: 'var(--white)',
                    border: '1px solid var(--border)'
                  }}
                >
                  <span style={{ fontSize: '0.72rem', color: 'var(--slate)', fontWeight: 700 }}>Mention:</span>
                  {matches.map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setText((prev) => prev.replace(/@([a-zA-Z0-9_.-]*)$/, `@${u} `))}
                      style={{
                        border: '1px solid rgba(245, 158, 11, 0.45)',
                        background: 'rgba(245, 158, 11, 0.12)',
                        color: 'var(--navy)',
                        borderRadius: 999,
                        padding: '2px 9px',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              );
            })()}

            {(() => {
              const liveSuggestion = getLiveDraftSuggestion(text);
              if (!liveSuggestion) return null;
              return (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '5px 10px',
                    borderRadius: 10,
                    background: 'rgba(11, 37, 69, 0.06)',
                    border: '1px dashed rgba(11, 37, 69, 0.16)',
                    fontSize: '0.8rem',
                    color: 'var(--navy)',
                    opacity: 0.72
                  }}
                >
                  <span style={{ fontStyle: 'italic', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    ✨ <strong>{liveSuggestion}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setText(liveSuggestion)}
                    style={{
                      border: '1px solid rgba(11, 37, 69, 0.25)',
                      background: 'var(--white)',
                      color: 'var(--navy)',
                      borderRadius: 999,
                      padding: '2px 10px',
                      fontSize: '0.73rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      flexShrink: 0,
                      touchAction: 'manipulation'
                    }}
                  >
                    Use
                  </button>
                </div>
              );
            })()}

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
                {sendError && <span style={{ color: 'var(--rose)', fontSize: '0.82rem', fontWeight: 700 }}>{sendError}</span>}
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

            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'nowrap' }}>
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
                style={{ padding: '8px', flexShrink: 0 }}
                onClick={() => fileInputRef.current?.click()}
                title="Attach photo"
                aria-label="Attach photo"
              >
                <ImageIcon size={16} />
              </button>
              <button
                type="button"
                className={`btn btn-sm ${showEmojiPicker ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '8px', flexShrink: 0 }}
                onClick={() => setShowEmojiPicker((v) => !v)}
                title="Insert emoji"
                aria-label="Insert emoji"
              >
                <Smile size={16} />
              </button>
              {!recording ? (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ padding: '8px', flexShrink: 0 }}
                  onClick={startVoiceRecord}
                  title="Record voice note"
                  aria-label="Record voice note"
                >
                  <Mic size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ background: 'var(--rose)', color: '#fff', padding: '8px 10px', flexShrink: 0 }}
                  onClick={stopVoiceRecord}
                >
                  <Square size={14} />
                </button>
              )}

              <input
                className="input"
                style={{ flex: 1, minWidth: 0, fontSize: '16px', padding: '9px 12px' }}
                placeholder={
                  privatePeer
                    ? `Message @${privatePeer}...`
                    : 'Type in English...'
                }
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                style={{ padding: '9px 13px', flexShrink: 0 }}
                disabled={sending}
                aria-label="Send message"
              >
                <Send size={16} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
