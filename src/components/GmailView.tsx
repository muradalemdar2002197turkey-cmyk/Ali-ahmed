import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Send, Search, PlusCircle, AlertCircle, Inbox, User, Clock, ArrowLeft, SendHorizontal, Trash, Check } from 'lucide-react';
import { fetchGmailMessages, sendGmailMessage, GmailMessageDetails } from '../lib/workspace';

interface GmailViewProps {
  accessToken: string;
}

export default function GmailView({ accessToken }: GmailViewProps) {
  const [messages, setMessages] = useState<GmailMessageDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<GmailMessageDetails | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Compose Draft State
  const [showCompose, setShowCompose] = useState(false);
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  // User confirmation popup state
  const [showConfirmSend, setShowConfirmSend] = useState(false);

  const loadGmail = async () => {
    setLoading(true);
    setError(null);
    try {
      const msgs = await fetchGmailMessages(accessToken);
      setMessages(msgs);
    } catch (err: any) {
      console.error(err);
      setError('فشل في استرداد رسائل Gmail. يرجى مراجعة إعدادات الترخيص.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGmail();
  }, [accessToken]);

  const handleComposeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!to.trim() || !subject.trim() || !body.trim()) return;
    // Trigger explicit user confirmation dialog first
    setShowConfirmSend(true);
  };

  const executeSendEmail = async () => {
    setIsSending(true);
    setError(null);
    try {
      await sendGmailMessage(accessToken, to.trim(), subject.trim(), body.trim());
      setSentSuccess(true);
      setTo('');
      setSubject('');
      setBody('');
      setShowCompose(false);
      setTimeout(() => {
        setSentSuccess(false);
        loadGmail();
      }, 3000);
    } catch (err: any) {
      console.error(err);
      setError('فشل في إرسال الرسالة: ' + (err.message || String(err)));
    } finally {
      setIsSending(false);
      setShowConfirmSend(false);
    }
  };

  const filteredMessages = messages.filter((msg) =>
    msg.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    msg.from.toLowerCase().includes(searchQuery.toLowerCase()) ||
    msg.snippet.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col bg-[#F0F4FF] overflow-hidden">
      {/* View Header */}
      <div className="h-16 bg-white border-b border-indigo-50 flex items-center justify-between px-6 shrink-0 shadow-xs z-10 text-right">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCompose(true)}
            className="flex items-center gap-1.5 bg-gradient-to-r from-indigo-600 to-pink-500 text-white font-bold py-1.5 px-3.5 rounded-xl hover:scale-102 transition-all cursor-pointer text-xs shadow-md"
          >
            <PlusCircle className="w-4 h-4" />
            <span>إنشاء بريد</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <h2 className="text-md font-extrabold text-[#1A1C2E]">مركز بريد Gmail السحابي</h2>
          <div className="p-2 bg-pink-50 text-pink-600 rounded-xl">
            <Mail className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Section */}
        {selectedMessage ? (
          /* Email details reader panel */
          <div className="flex-1 flex flex-col bg-white m-4 rounded-3xl border border-indigo-50 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-indigo-50 flex items-center justify-between">
              <button
                onClick={() => setSelectedMessage(null)}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 px-3 py-1.5 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>العودة للبريد الوارد</span>
              </button>
              <h3 className="text-sm font-black text-slate-400 font-mono">تفاصيل بريد Gmail</h3>
            </div>

            <div className="flex-1 p-6 overflow-y-auto text-right space-y-4">
              <h2 className="text-xl font-extrabold text-[#1A1C2E] mb-2">{selectedMessage.subject}</h2>
              
              <div className="bg-slate-50 border border-indigo-50/50 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div className="text-left md:text-right">
                  <span className="text-[10px] text-slate-400 font-bold block">تاريخ الاستلام</span>
                  <span className="text-xs text-slate-600 font-mono font-bold">{selectedMessage.date}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block">المرسل</span>
                  <span className="text-xs text-indigo-700 font-bold font-mono">{selectedMessage.from}</span>
                </div>
              </div>

              <div className="whitespace-pre-wrap text-sm text-slate-600 font-medium leading-relaxed bg-[#F8FAFC] border border-slate-100 p-6 rounded-3xl mt-6 text-right selection:bg-indigo-100">
                {selectedMessage.body}
              </div>
            </div>
          </div>
        ) : (
          /* Mail Inbox Dashboard list */
          <div className="flex-1 flex flex-col bg-white m-4 rounded-3xl border border-indigo-50 shadow-sm overflow-hidden">
            {/* Search Bar inside Panel */}
            <div className="p-4 border-b border-indigo-50 flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute right-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="ابحث في البريد الوارد..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-indigo-50/70 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 rounded-2xl pl-4 pr-10 py-2.5 text-xs text-slate-700 focus:outline-none transition-all text-right font-medium"
                />
              </div>
            </div>

            {/* Error notifications */}
            {error && (
              <div className="m-4 p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl flex items-center gap-3 justify-end text-xs font-bold text-right">
                <p className="flex-1">{error}</p>
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              </div>
            )}

            {/* Success indicator banners */}
            {sentSuccess && (
              <div className="m-4 p-4 bg-emerald-50 border border-emerald-200 text-emerald-850 rounded-2xl flex items-center justify-between text-xs font-bold text-right">
                <span className="bg-emerald-500 text-white rounded-full p-1"><Check className="w-4 h-4" /></span>
                <p>تم إرسال البريد الإلكتروني بنجاح وجار تظليله في بريدك المرسل.</p>
              </div>
            )}

            {/* Inbox scrollable lists */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3" />
                  <p className="text-xs text-indigo-700 font-bold font-mono">جاري تأمين الاتصال ومزامنة خوادم Gmail...</p>
                </div>
              ) : filteredMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 text-center">
                  <div className="w-12 h-12 bg-slate-50 text-slate-400 rounded-3xl flex items-center justify-center mb-3">
                    <Inbox className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-500">لا توجد رسائل بريد واردة حالياً</p>
                  <p className="text-xs text-slate-400 mt-1">ابدأ بإنشاء بريد إلكتروني جديد مباشرة من الأعلى.</p>
                </div>
              ) : (
                filteredMessages.map((msg) => (
                  <button
                    key={msg.id}
                    onClick={() => setSelectedMessage(msg)}
                    className="w-full text-right p-4 rounded-2xl border border-indigo-50/50 hover:border-indigo-200 bg-slate-50/40 hover:bg-slate-50/90 transition-all cursor-pointer flex flex-col gap-1.5 relative group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-mono font-semibold group-hover:text-indigo-600">{msg.date.split(' ').slice(0, 3).join(' ')}</span>
                      <span className="text-xs font-black text-indigo-700 truncate max-w-[200px] font-mono">{msg.from.split(' <')[0]}</span>
                    </div>

                    <h4 className="text-xs font-extrabold text-[#1A1C2E] truncate group-hover:text-indigo-600 leading-tight mt-1">{msg.subject}</h4>
                    <p className="text-[11px] text-slate-400 truncate leading-relaxed max-w-xl font-medium">{msg.snippet}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Draft Compose Dialog Drawer */}
      <AnimatePresence>
        {showCompose && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCompose(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative bg-white rounded-3xl border border-indigo-100 w-full max-w-md p-6 text-[#1A1C2E] shadow-2xl z-10"
            >
              <h3 className="text-lg font-black text-[#1A1C2E] mb-1 text-right">إنشاء رسالة بريد إلكتروني</h3>
              <p className="text-xs text-slate-400 mb-4 text-right">أرسل رسالة فورية آمنة عبر بريدك الإلكتروني Gmail.</p>

              <form onSubmit={handleComposeSubmit} className="space-y-4">
                <div className="text-right">
                  <label className="block text-xs font-bold text-slate-500 mb-1">المرسل إليه (To)</label>
                  <input
                    type="email"
                    required
                    placeholder="example@mail.com"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    className="w-full bg-slate-50 border border-indigo-50 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-indigo-500 font-medium text-left font-mono"
                  />
                </div>

                <div className="text-right">
                  <label className="block text-xs font-bold text-slate-500 mb-1">الموضوع (Subject)</label>
                  <input
                    type="text"
                    required
                    placeholder="موضوع الرسالة..."
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full bg-slate-50 border border-indigo-50 rounded-xl px-3.5 py-2.5 text-xs text-right focus:outline-none focus:border-indigo-500 font-medium"
                  />
                </div>

                <div className="text-right">
                  <label className="block text-xs font-bold text-slate-500 mb-1">الرسالة (Body)</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="اكتب البريد الإلكتروني هنا..."
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className="w-full bg-slate-50 border border-indigo-50 rounded-xl px-3.5 py-2.5 text-xs text-right focus:outline-none focus:border-indigo-500 resize-none font-medium leading-relaxed"
                  />
                </div>

                <div className="flex gap-2 justify-end pt-3">
                  <button
                    type="button"
                    onClick={() => setShowCompose(false)}
                    className="px-4 py-2 hover:bg-slate-150 text-slate-500 rounded-xl text-xs font-bold transition-all cursor-pointer hover:bg-slate-50"
                  >
                    إلغاء المعاينة
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-pink-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-md hover:scale-102 cursor-pointer"
                  >
                    <SendHorizontal className="w-4 h-4" />
                    <span>إرسال البريد</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Explicit User Confirmation Dialog prior to sending (MANDATORY) */}
      <AnimatePresence>
        {showConfirmSend && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="relative bg-white rounded-3xl border border-indigo-100 max-w-sm w-full p-6 text-right shadow-2xl z-10 text-[#1A1C2E]"
            >
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
                  <AlertCircle className="w-8 h-8" />
                </div>
              </div>
              <h4 className="text-md font-extrabold text-[#1A1C2E] mb-2 text-center">أكيد رغبتك في إرسال البريد؟</h4>
              <p className="text-xs text-slate-500 leading-relaxed mb-6 text-center">
                أنت على وشك إرسال رسالة بريد إلكتروني حقيقية عبر بريدك الشخصي بـ Gmail إلى <span className="font-bold text-indigo-700 font-mono text-[11px] bg-indigo-50 px-1.5 py-0.5 rounded-md">{to}</span> تحت عنوان <span className="font-bold">"{subject}"</span>.
              </p>

              <div className="flex gap-2.5 justify-end">
                <button
                  onClick={() => setShowConfirmSend(false)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-500 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  تراجع عن الإرسال
                </button>
                <button
                  onClick={executeSendEmail}
                  disabled={isSending}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  {isSending ? 'جاري الإرسال...' : 'سأرسل البريد الآن'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
