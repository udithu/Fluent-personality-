const API_BASE = import.meta.env.VITE_API_URL || '/api';

function getAuthHeaders() {
  const token = localStorage.getItem('fp_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...(options.headers || {})
    }
  });
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await res.json().catch(() => ({})) : {};
  if (!res.ok) {
    if (res.status === 403 && !isJson) {
      throw new Error('Server security verification required — please refresh the page and try again.');
    }
    if ((res.status === 502 || res.status === 503 || res.status === 504) && !isJson) {
      throw new Error('Server is restarting — please wait 15 seconds and try again.');
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => request('/health'),
  getSettings: () => request('/settings'),
  updateSettings: (payload) => request('/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }),

  getCourses: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.category && params.category !== 'All') qs.set('category', params.category);
    if (params.pricing) qs.set('pricing', params.pricing);
    if (params.search) qs.set('search', params.search);
    const query = qs.toString();
    return request(`/courses${query ? `?${query}` : ''}`);
  },
  getCourse: (id) => request(`/courses/${id}`),
  createCourse: (payload) => request('/admin/courses', { method: 'POST', body: JSON.stringify(payload) }),
  updateCourse: (id, payload) => request(`/admin/courses/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCourse: (id) => request(`/admin/courses/${id}`, { method: 'DELETE' }),

  getMentors: () => request('/mentors'),
  addMentor: (payload) => request('/admin/mentors', { method: 'POST', body: JSON.stringify(payload) }),
  updateMentor: (id, payload) => request(`/admin/mentors/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteMentor: (id) => request(`/admin/mentors/${id}`, { method: 'DELETE' }),

  getStudentVideos: () => request('/student-videos'),
  addStudentVideo: (payload) => request('/admin/student-videos', { method: 'POST', body: JSON.stringify(payload) }),
  updateStudentVideo: (id, payload) => request(`/admin/student-videos/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteStudentVideo: (id) => request(`/admin/student-videos/${id}`, { method: 'DELETE' }),

  getVocabulary: () => request('/vocabulary'),
  getVocabCategories: () => request('/vocabulary/categories'),
  addVocabCategory: (name) => request('/admin/vocabulary/categories', { method: 'POST', body: JSON.stringify({ name }) }),
  updateVocabCategory: (id, name) => request(`/admin/vocabulary/categories/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
  deleteVocabCategory: (id) => request(`/admin/vocabulary/categories/${id}`, { method: 'DELETE' }),
  addVocabulary: (payload) => request('/admin/vocabulary', { method: 'POST', body: JSON.stringify(payload) }),
  bulkAddVocabulary: (words, defaultCategory = 'General', cardType = 'vocabulary') =>
    request('/admin/vocabulary/bulk', { method: 'POST', body: JSON.stringify({ words, defaultCategory, card_type: cardType }) }),
  updateVocabulary: (id, payload) => request(`/admin/vocabulary/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteVocabulary: (id) => request(`/admin/vocabulary/${id}`, { method: 'DELETE' }),
  bulkDeleteVocabulary: (payload) => request('/admin/vocabulary/bulk-delete', { method: 'POST', body: JSON.stringify(payload) }),

  getBlogs: (all = false) => request(`/blogs${all ? '?all=true' : ''}`),
  getBlogCategories: () => request('/blogs/categories'),
  addBlogCategory: (payload) => request('/admin/blogs/categories', { method: 'POST', body: JSON.stringify(payload) }),
  updateBlogCategory: (id, payload) => request(`/admin/blogs/categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteBlogCategory: (id) => request(`/admin/blogs/categories/${id}`, { method: 'DELETE' }),
  getBlog: (slugOrId) => request(`/blogs/${slugOrId}`),
  createBlog: (payload) => request('/admin/blogs', { method: 'POST', body: JSON.stringify(payload) }),
  updateBlog: (id, payload) => request(`/admin/blogs/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteBlog: (id) => request(`/admin/blogs/${id}`, { method: 'DELETE' }),

  getGallery: () => request('/gallery'),
  addGalleryPhoto: (payload) => request('/admin/gallery', { method: 'POST', body: JSON.stringify(payload) }),
  updateGalleryPhoto: (id, payload) => request(`/admin/gallery/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteGalleryPhoto: (id) => request(`/admin/gallery/${id}`, { method: 'DELETE' }),

  submitInquiry: (payload) => request('/inquiries', { method: 'POST', body: JSON.stringify(payload) }),
  getInquiries: () => request('/admin/inquiries'),
  updateInquiryStatus: (id, status) =>
    request(`/admin/inquiries/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }),
  deleteInquiry: (id) => request(`/admin/inquiries/${id}`, { method: 'DELETE' }),

  getReviews: () => request('/reviews'),
  submitReview: (payload) => request('/reviews', { method: 'POST', body: JSON.stringify(payload) }),
  getAdminReviews: () => request('/admin/reviews/manage'),
  updateAdminReview: (id, payload) =>
    request(`/admin/reviews/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteAdminReview: (id) => request(`/admin/reviews/${id}`, { method: 'DELETE' }),

  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),
  forgotPassword: (email) =>
    request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (payload) =>
    request('/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),

  validateCoupon: (code, subtotal) =>
    request('/coupons/validate', { method: 'POST', body: JSON.stringify({ code, subtotal }) }),
  getCoupons: () => request('/coupons'),
  createCoupon: (payload) => request('/coupons', { method: 'POST', body: JSON.stringify(payload) }),
  deleteCoupon: (id) => request(`/coupons/${id}`, { method: 'DELETE' }),

  getPaymentSettings: () => request('/admin/payment-settings'),
  updatePaymentSettings: (payload) =>
    request('/admin/payment-settings', { method: 'PUT', body: JSON.stringify(payload) }),
  createPaymentOrder: (payload) =>
    request('/payments/create-order', { method: 'POST', body: JSON.stringify(payload) }),
  verifyPayment: (payload) =>
    request('/payments/verify', { method: 'POST', body: JSON.stringify(payload) }),

  createOrder: (payload) => request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getMyOrders: () => request('/orders/my'),
  getAllOrders: () => request('/admin/orders'),
  toggleOrderCertificate: (id, allowed) =>
    request(`/admin/orders/${id}/certificate`, { method: 'PUT', body: JSON.stringify({ allowed }) }),
  deleteOrder: (id) => request(`/admin/orders/${id}`, { method: 'DELETE' }),

  getEmailSettings: () => request('/admin/email-settings'),
  updateEmailSettings: (payload) =>
    request('/admin/email-settings', { method: 'PUT', body: JSON.stringify(payload) }),

  getProgress: () => request('/progress'),
  toggleLesson: (courseId, lessonId, completed) =>
    request('/progress/lesson', { method: 'POST', body: JSON.stringify({ courseId, lessonId, completed }) }),
  toggleVocab: (word, mastered) =>
    request('/progress/vocab', { method: 'POST', body: JSON.stringify({ word, mastered }) }),
  toggleHomework: (taskKey, title, completed) =>
    request('/progress/homework', { method: 'POST', body: JSON.stringify({ taskKey, title, completed }) }),
  updateHomeworkTask: (id, payload) =>
    request(`/progress/homework/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteHomeworkTask: (id) =>
    request(`/progress/homework/${id}`, { method: 'DELETE' }),
  useStreakFreeze: () => request('/progress/streak-freeze', { method: 'POST' }),

  getPracticeLogs: () => request('/practice'),
  savePracticeLog: (payload) => request('/practice', { method: 'POST', body: JSON.stringify(payload) }),
  deletePracticeLog: (id) => request(`/practice/${id}`, { method: 'DELETE' }),
  restorePracticeLog: (id) => request(`/practice/${id}/restore`, { method: 'POST' }),
  permanentDeletePracticeLog: (id) => request(`/practice/${id}/permanent`, { method: 'DELETE' }),

  getQuizQuestions: () => request('/quiz/questions'),
  addQuizQuestion: (payload) => request('/quiz/questions', { method: 'POST', body: JSON.stringify(payload) }),
  updateQuizQuestion: (id, payload) => request(`/quiz/questions/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteQuizQuestion: (id) => request(`/quiz/questions/${id}`, { method: 'DELETE' }),
  submitQuiz: (answers, goal) =>
    request('/quiz/submit', { method: 'POST', body: JSON.stringify({ answers, goal }) }),

  getTopics: () => request('/topics'),
  addTopic: (payload) => request('/admin/topics', { method: 'POST', body: JSON.stringify(payload) }),
  updateTopic: (id, payload) => request(`/admin/topics/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteTopic: (id) => request(`/admin/topics/${id}`, { method: 'DELETE' }),

  getCategories: () => request('/categories'),
  addCategory: (payload) => request('/admin/categories', { method: 'POST', body: JSON.stringify(payload) }),
  updateCategory: (id, payload) => request(`/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCategory: (id) => request(`/admin/categories/${id}`, { method: 'DELETE' }),

  getMaterials: (page = 1, limit = 10, filters = {}) => {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filters.search && String(filters.search).trim()) qs.set('search', String(filters.search).trim());
    if (filters.category && filters.category !== 'All') qs.set('category', filters.category);
    return request(`/materials?${qs.toString()}`);
  },
  addMaterial: (payload) => request('/admin/materials', { method: 'POST', body: JSON.stringify(payload) }),
  updateMaterial: (id, payload) => request(`/admin/materials/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteMaterial: (id) => request(`/admin/materials/${id}`, { method: 'DELETE' }),
  getMaterialCategories: () => request('/materials/categories'),
  addMaterialCategory: (payload) => request('/admin/materials/categories', { method: 'POST', body: JSON.stringify(payload) }),
  updateMaterialCategory: (id, payload) => request(`/admin/materials/categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteMaterialCategory: (id) => request(`/admin/materials/categories/${id}`, { method: 'DELETE' }),

  getBinItems: () => request('/admin/bin'),
  restoreBinItem: (id) => request(`/admin/bin/${id}/restore`, { method: 'POST' }),
  deleteBinItem: (id) => request(`/admin/bin/${id}`, { method: 'DELETE' }),
  clearBin: () => request('/admin/bin/clear', { method: 'DELETE' }),

  getGhostChatStatus: () => request('/ghostchat/status'),
  joinGhostChat: (payload) => request('/ghostchat/join', { method: 'POST', body: JSON.stringify(payload) }),
  leaveGhostChat: (payload) => request('/ghostchat/leave', { method: 'POST', body: JSON.stringify(payload) }),
  getGhostChatMessages: (guestId, sessionToken = '') => {
    const qs = new URLSearchParams();
    if (guestId) qs.set('guestId', guestId);
    if (sessionToken) qs.set('sessionToken', sessionToken);
    const q = qs.toString();
    return request(`/ghostchat/messages${q ? `?${q}` : ''}`);
  },
  sendGhostChatMessage: (payload) =>
    request('/ghostchat/messages', { method: 'POST', body: JSON.stringify(payload) }),
  deleteGhostChatMessage: (id, payload) =>
    request(`/ghostchat/messages/${encodeURIComponent(id)}`, { method: 'DELETE', body: JSON.stringify(payload) }),
  getGhostChatAds: () => request('/ghostchat/ads'),
  addGhostChatAd: (payload) => request('/admin/ghostchat/ads', { method: 'POST', body: JSON.stringify(payload) }),
  updateGhostChatAd: (id, payload) => request(`/admin/ghostchat/ads/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteGhostChatAd: (id) => request(`/admin/ghostchat/ads/${id}`, { method: 'DELETE' }),
  getGhostChatBans: () => request('/admin/ghostchat/bans'),
  deleteGhostChatBan: (id) => request(`/admin/ghostchat/bans/${id}`, { method: 'DELETE' }),

  getPages: () => request('/pages'),
  getPage: (slug) => request(`/pages/${slug}`),
  updatePage: (slug, payload) => request(`/admin/pages/${slug}`, { method: 'PUT', body: JSON.stringify(payload) }),

  getChallengeLeaderboard: (challengeId = null) =>
    request(`/challenges/leaderboard${challengeId ? `?challengeId=${challengeId}` : ''}`),
  getChallengesList: (all = false) => request(`/challenges/list${all ? '?all=true' : ''}`),
  createChallenge: (payload) =>
    request('/admin/challenges/list', { method: 'POST', body: JSON.stringify(payload) }),
  updateChallengeById: (id, payload) =>
    request(`/admin/challenges/list/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteChallengeById: (id) =>
    request(`/admin/challenges/list/${id}`, { method: 'DELETE' }),
  getAdminChallenge: (challengeId = null) =>
    request(`/admin/challenges${challengeId ? `?challengeId=${challengeId}` : ''}`),
  updateChallengeSettings: (payload) =>
    request('/admin/challenges/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  addChallengeParticipant: (payload) =>
    request('/admin/challenges/participants', { method: 'POST', body: JSON.stringify(payload) }),
  updateChallengeParticipant: (id, payload) =>
    request(`/admin/challenges/participants/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  toggleChallengeTick: (id, dateKey, checked) =>
    request(`/admin/challenges/participants/${id}/tick`, {
      method: 'PUT',
      body: JSON.stringify({ dateKey, checked })
    }),
  deleteChallengeParticipant: (id) =>
    request(`/admin/challenges/participants/${id}`, { method: 'DELETE' }),
  importChallengeParticipants: (participants, challengeId = null) =>
    request('/admin/challenges/import', {
      method: 'POST',
      body: JSON.stringify({ participants, ...(challengeId ? { challenge_id: challengeId } : {}) })
    }),

  getFillerWords: (all = false) => request(`/filler-words${all ? '?all=true' : ''}`),
  addFillerWord: (payload) => request('/admin/filler-words', { method: 'POST', body: JSON.stringify(payload) }),
  updateFillerWord: (id, payload) =>
    request(`/admin/filler-words/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteFillerWord: (id) => request(`/admin/filler-words/${id}`, { method: 'DELETE' }),

  submitComplaint: (payload) => request('/complaints', { method: 'POST', body: JSON.stringify(payload) }),
  getComplaints: () => request('/admin/complaints'),
  closeComplaint: (id, status = 'Closed') =>
    request(`/admin/complaints/${id}/close`, { method: 'PUT', body: JSON.stringify({ status }) }),
  replyComplaint: (id, reply) =>
    request(`/admin/complaints/${id}/reply`, { method: 'PUT', body: JSON.stringify({ reply }) }),
  deleteComplaint: (id) => request(`/admin/complaints/${id}`, { method: 'DELETE' }),

  getSpeakingPartnerStatus: () => request('/speaking-partner/status'),
  startSpeakingPartnerTrial: () => request('/speaking-partner/start-trial', { method: 'POST' }),
  fetchSpeakingPartnerTtsBlob: async (text, voice = 'troy') => {
    const res = await fetch(`${API_BASE}/speaking-partner/tts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify({ text, voice })
    });
    if (!res.ok) return null;
    return res.blob();
  },
  sendSpeakingPartnerMessage: (payload) =>
    request('/speaking-partner/chat', { method: 'POST', body: JSON.stringify(payload) }),
  clearSpeakingPartnerHistory: () =>
    request('/speaking-partner/history', { method: 'DELETE' }),
  createSpeakingPartnerOrder: () =>
    request('/speaking-partner/subscribe/create-order', { method: 'POST' }),
  verifySpeakingPartnerPayment: (payload) =>
    request('/speaking-partner/subscribe/verify', { method: 'POST', body: JSON.stringify(payload) }),
  getAdminSpeakingPartnerSettings: () => request('/admin/speaking-partner/admin/settings'),
  updateAdminSpeakingPartnerSettings: (payload) =>
    request('/admin/speaking-partner/admin/settings', { method: 'PUT', body: JSON.stringify(payload) })
};
