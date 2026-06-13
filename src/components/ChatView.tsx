import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, Send, Bot, Users, AlertCircle, Hash, Sparkles } from 'lucide-react';
import { fetchChatSpaces, fetchChatMessages, postChatMessage, ChatSpace, ChatMessage } from '../lib/workspace';

interface ChatViewProps {
  accessToken: string;
}

const DEMO_SPACES: ChatSpace[] = [
  { name: 'spaces/demo-development', displayName: 'فريق التطوير والمخططات', type: 'ROOM' },
  { name: 'spaces/demo-general', displayName: 'المناقشات والاستفسارات العامة', type: 'ROOM' },
  { name: 'spaces/demo-marketing', displayName: 'حملات الابتكار والترويج', type: 'ROOM' },
];

const DEFAULT_DEMO_MESSAGES: Record<string, ChatMessage[]> = {
  'spaces/demo-development': [
    {
      name: 'msg-1',
      sender: { displayName: 'مطور أول - سارة محمد' },
      text: 'مرحباً بالجميع! تم ربط لوحة التحكم بالـ Workspace بنجاح. كيف تجدون استجابة تدفق الرسائل؟',
      createTime: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      name: 'msg-2',
      sender: { displayName: 'محلل النظم - خالد غانم' },
      text: 'شغل رائع جداً! ميزة الدعم وسرعة التحديث بين الـ Firestore والـ UI مذهلة ومريحة بحق.',
      createTime: new Date(Date.now() - 1800000).toISOString(),
    }
  ],
  'spaces/demo-general': [
    {
      name: 'msg-1',
      sender: { displayName: 'مشرف الدعم الأكاديمي' },
      text: 'أهلاً بك في ChatStream! تفضل بمشاركة أي أفكار أو اقتراحات لتطوير المنصة.',
      createTime: new Date(Date.now() - 7200000).toISOString(),
    }
  ],
  'spaces/demo-marketing': [
    {
      name: 'msg-1',
      sender: { displayName: 'مدير الاتصال - هدى النمر' },
      text: 'لقد انتهينا من صياغة بنود الهوية البصرية الجديدة. سنشارك العينات قريباً!',
      createTime: new Date(Date.now() - 4000000).toISOString(),
    }
  ]
};

export default function ChatView({ accessToken }: ChatViewProps) {
  const [spaces, setSpaces] = useState<ChatSpace[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeSpace, setActiveSpace] = useState<ChatSpace | null>(null);
  const [loadingSpaces, setLoadingSpaces] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [useDemoFallback, setUseDemoFallback] = useState(false);
  const [demoMessages, setDemoMessages] = useState<Record<string, ChatMessage[]>>(DEFAULT_DEMO_MESSAGES);

  const [inputVal, setInputVal] = useState('');
  const [isPosting, setIsPosting] = useState(false);

  // Send confirmation modal to avoid accidental mutations
  const [showConfirmSend, setShowConfirmSend] = useState(false);

  useEffect(() => {
    const loadSpaces = async () => {
      setLoadingSpaces(true);
      setError(null);
      try {
        const resSpaces = await fetchChatSpaces(accessToken);
        setSpaces(resSpaces);
        if (resSpaces.length > 0) {
          setActiveSpace(resSpaces[0]);
        }
      } catch (err: any) {
        console.error(err);
        const rawMessage = err instanceof Error ? err.message : String(err);
        setError(rawMessage);
      } finally {
        setLoadingSpaces(false);
      }
    };

    if (useDemoFallback) {
      setSpaces(DEMO_SPACES);
      setActiveSpace(DEMO_SPACES[0]);
      setLoadingSpaces(false);
      setError(null);
    } else {
      loadSpaces();
    }
  }, [accessToken, useDemoFallback]);

  useEffect(() => {
    if (!activeSpace) return;

    if (useDemoFallback) {
      setMessages(demoMessages[activeSpace.name] || []);
      return;
    }

    const loadMessages = async () => {
      setLoadingMessages(true);
      try {
        const resMsgs = await fetchChatMessages(accessToken, activeSpace.name);
        setMessages(resMsgs);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingMessages(false);
      }
    };
    loadMessages();
  }, [activeSpace, accessToken, useDemoFallback, demoMessages]);

  const handleSendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim() || !activeSpace) return;
    // Trigger explicit user confirmation dialog
    setShowConfirmSend(true);
  };

  const executePostMessage = async () => {
    if (!activeSpace || !inputVal.trim()) return;
    setIsPosting(true);
    try {
      if (useDemoFallback) {
        const userMsg: ChatMessage = {
          name: `msg-${Date.now()}`,
          sender: { displayName: 'أنت (مستخدم تجريبي)' },
          text: inputVal.trim(),
          createTime: new Date().toISOString(),
        };
        const currentSpaceMessages = demoMessages[activeSpace.name] || [];
        const updatedSpaceMessages = [...currentSpaceMessages, userMsg];

        setDemoMessages((prev) => ({
          ...prev,
          [activeSpace.name]: updatedSpaceMessages,
        }));

        setInputVal('');

        // Simulate interactive bot reply within 1 second!
        setTimeout(() => {
          const names = ['خالد غانم', 'سارة محمد', 'مشرف الدعم الأكاديمي', 'هدى النمر'];
          const randomName = names[Math.floor(Math.random() * names.length)];
          const botMsg: ChatMessage = {
            name: `msg-reply-${Date.now()}`,
            sender: { displayName: `${randomName} (رد ذكي)` },
            text: `تم استلام مسودتك بنجاح في وضع المحاكاة: "${userMsg.text}". كيف يمكننا مساعدتك أكثر اليوم؟`,
            createTime: new Date().toISOString(),
          };
          setDemoMessages((prev) => {
            const list = prev[activeSpace.name] || [];
            // Prevent duplicate appending if component re-renders
            if (list.some(m => m.name === botMsg.name)) return prev;
            return {
              ...prev,
              [activeSpace.name]: [...list, botMsg]
            };
          });
        }, 1200);

      } else {
        const newMsg = await postChatMessage(accessToken, activeSpace.name, inputVal.trim());
        setMessages((prev) => [...prev, newMsg]);
        setInputVal('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsPosting(false);
      setShowConfirmSend(false);
    }
  };

  return (
    <div className="flex-1 flex bg-[#F0F4FF] overflow-hidden">
      
      {/* Central Chat Panel */}
      <div className="flex-1 flex flex-col bg-white m-4 rounded-3xl border border-indigo-50 shadow-sm overflow-hidden">
        
        {error && !useDemoFallback ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 max-w-xl mx-auto text-right">
            <div className="p-4 bg-amber-50 text-amber-600 rounded-3xl mb-4">
              <AlertCircle className="w-10 h-10" />
            </div>
            <h3 className="text-md font-black text-slate-800 mb-2">يتطلب Google Chat إعدادًا خاصًا بالمشروع</h3>
            <p className="text-xs text-slate-500 leading-relaxed mb-4 text-center">
              للتمكن من مزامنة غرف Google Chat الفعلية، تتطلب Google تهيئة "تطبيق الدردشة" (Google Chat App) وتفعيله في وحدة تحكم GCP الخاصة بمطور التطبيق.
            </p>
            
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 w-full mb-6 text-xs text-slate-600 space-y-2 leading-relaxed">
              <p className="font-bold text-slate-700 mb-1">تفاصيل استجابة الخطأ الفني (API):</p>
              <div className="bg-slate-950 text-amber-300 font-mono text-[10px] p-3 rounded-xl overflow-x-auto text-left leading-normal whitespace-pre-wrap max-h-40 overflow-y-auto">
                {error}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 w-full">
              <button
                onClick={() => setUseDemoFallback(true)}
                className="w-full py-3 px-5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 transition-all text-white rounded-2xl text-xs font-black shadow-md cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                تفعيل وضع المحاكاة التفاعلية (Demo Mode) للمتابعة
              </button>
              
              <a
                href="https://console.cloud.google.com"
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-6 bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all rounded-2xl text-xs font-bold text-center cursor-pointer"
              >
                خطوات إعداد Google Cloud Console ↗
              </a>
            </div>
          </div>
        ) : activeSpace ? (
          <>
            {/* Header */}
            <div className="h-16 bg-slate-50 border-b border-indigo-50 flex items-center justify-between px-6 shrink-0 text-right">
              <div className="text-left font-mono text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                {activeSpace.type === 'ROOM' ? 'غرفة جماعية' : 'محادثة شخصية'}
              </div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-md font-extrabold text-[#1A1C2E]">{activeSpace.displayName || 'مساحة بلا مسمى'}</h3>
                <div className="p-1 px-2.2 text-indigo-700 bg-indigo-50 rounded-lg text-xs font-black">
                  #
                </div>
              </div>
            </div>

            {/* Messages Dashboard */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {loadingMessages ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3" />
                  <p className="text-xs text-indigo-700 font-bold font-mono">جاري جلب نقاشات غرف Google Chat...</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 text-center">
                  <div className="w-14 h-14 bg-slate-50 text-indigo-500 rounded-3xl flex items-center justify-center mb-4">
                    <MessageSquare className="w-7 h-7" />
                  </div>
                  <p className="text-sm font-bold text-slate-500">لا توجد رسائل مسجلة بعد</p>
                  <p className="text-xs text-slate-400 mt-1">ابدأ بكتابة مسودة وإرسالها إلى الغرفة المحددة بالجانب.</p>
                </div>
              ) : (
                messages.map((msg, index) => (
                  <div key={index} className="flex gap-3 justify-end text-right">
                    <div className="flex flex-col gap-1 items-end max-w-lg">
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] text-slate-400 font-mono">{msg.createTime ? new Date(msg.createTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                        <span className="text-xs font-black text-indigo-800 font-sans">{msg.sender?.displayName || 'العضو'}</span>
                      </div>
                      <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-2xl text-xs font-semibold text-slate-700 leading-relaxed text-right">
                        {msg.text}
                      </div>
                    </div>
                    <div className="w-9 h-9 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xs shrink-0 self-start">
                      {msg.sender?.avatarUrl ? (
                        <img src={msg.sender.avatarUrl} alt="" className="w-full h-full rounded-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        msg.sender?.displayName?.slice(0, 1) || 'ع'
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Input Bar */}
            <form onSubmit={handleSendSubmit} className="p-4 bg-slate-50 border-t border-indigo-50 flex gap-2">
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 transition-colors text-white py-2.5 px-6 rounded-2xl cursor-pointer shadow-md flex items-center justify-center"
              >
                <Send className="w-4 h-4" />
              </button>
              <input
                type="text"
                required
                placeholder="اكتب رسالة لإرسالها في Google Chat..."
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                className="w-full bg-white hover:bg-slate-50 border border-indigo-50/70 focus:border-indigo-400 focus:outline-none focus:bg-white rounded-2xl px-4 py-3 text-xs text-slate-700 text-right font-medium"
              />
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center text-slate-400">
            <MessageSquare className="w-10 h-10 mb-2.5" />
            <p className="text-sm font-bold">يرجى اختيار مساحة دردشة من القائمة الجانبية.</p>
          </div>
        )}
      </div>

      {/* Spaces Sidebar List */}
      <aside className="w-64 bg-white m-4 mr-0 rounded-3xl border border-indigo-50 shadow-sm flex flex-col overflow-hidden hidden md:flex shrink-0">
        <div className="p-4 border-b border-indigo-50 flex items-center justify-between text-right">
          {useDemoFallback ? (
            <span className="text-[10px] font-black bg-amber-50 text-amber-600 px-2.2 py-0.5 rounded-full select-none animate-pulse">محاكاة تجريبية</span>
          ) : (
            <span className="text-[10px] font-black bg-pink-50 text-pink-600 px-2 py-0.5 rounded-full select-none">Spaces</span>
          )}
          <h3 className="text-xs font-black text-[#1A1C2E]">مساحات Google Chat</h3>
        </div>

        {error && !useDemoFallback && (
          <div className="m-3 p-3 bg-red-50 text-red-700 text-[10px] font-bold rounded-xl leading-relaxed text-right">
            فشلت مزامنة غرف Google Chat.
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {loadingSpaces ? (
            <div className="flex justify-center py-10">
              <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : spaces.length === 0 ? (
            <div className="text-center py-12 text-[11px] text-slate-400">
              لا توجد غرف دردشة نشطة بـ Google Chat
            </div>
          ) : (
            spaces.map((sp) => {
              const isSelected = activeSpace?.name === sp.name;
              return (
                <button
                  key={sp.name}
                  onClick={() => setActiveSpace(sp)}
                  className={`w-full flex items-center gap-2.5 px-3 py-3 rounded-xl text-xs text-right font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50 text-indigo-700 border-r-4 border-indigo-600 shadow-sm'
                      : 'hover:bg-slate-50 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Hash className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <span className="truncate w-full block">{sp.displayName || 'مساحة مجهولة'}</span>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* explicit confirm sending (MANDATORY) */}
      <AnimatePresence>
        {showConfirmSend && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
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
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
                  <AlertCircle className="w-8 h-8" />
                </div>
              </div>
              <h4 className="text-md font-extrabold text-[#1A1C2E] mb-2 text-center">أكيد إرسال رسالتك بـ Chat؟</h4>
              <p className="text-xs text-slate-500 leading-relaxed mb-6 text-center">
                أنت على وشك إرسال هذه الرسالة إلى مساحة Google Chat الفورية <span className="font-bold text-indigo-600">"{activeSpace?.displayName}"</span>.
              </p>

              <div className="flex gap-2.5 justify-end">
                <button
                  onClick={() => setShowConfirmSend(false)}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-500 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  إلغاء الإرسال
                </button>
                <button
                  onClick={executePostMessage}
                  disabled={isPosting}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 shadow-md"
                >
                  {isPosting ? 'جاري الإرسال...' : 'سأرسل الرسالة الآن'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
