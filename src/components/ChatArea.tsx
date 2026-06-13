import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Hash, MessageCircle, Trash2, Search, Smile, Sparkles } from 'lucide-react';
import { Channel, UserProfile } from '../types';

interface ChatAreaProps {
  currentUser: UserProfile;
  activeTarget: { type: 'channel' | 'direct'; id: string } | null;
  targetDetails: { channel?: Channel; user?: UserProfile } | null;
  messages: any[]; // can be ChannelMessage or DirectMessage
  onSendMessage: (content: string) => Promise<void>;
  onDeleteMessage: (messageId: string) => Promise<void>;
}

export default function ChatArea({
  currentUser,
  activeTarget,
  targetDetails,
  messages,
  onSendMessage,
  onDeleteMessage,
}: ChatAreaProps) {
  const [typedText, setTypedText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const listEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedText.trim()) return;
    setIsSending(true);
    try {
      await onSendMessage(typedText.trim());
      setTypedText('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSending(false);
    }
  };

  const addEmoji = (emoji: string) => {
    setTypedText(prev => prev + emoji);
  };

  const filteredMessages = messages.filter(msg => {
    if (!searchQuery.trim()) return true;
    return msg.content.toLowerCase().includes(searchQuery.toLowerCase());
  });

  if (!activeTarget) {
    return (
      <div className="flex-1 bg-[#F8FAFF] flex flex-col items-center justify-center p-8 text-center relative overflow-hidden">
        
        {/* Decorative ambient blobs */}
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-indigo-200/30 rounded-full blur-3xl opacity-70" />
        <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-pink-200/20 rounded-full blur-3xl opacity-70" />
        
        <div className="relative z-10 space-y-4">
          <div className="inline-flex p-5 bg-gradient-to-tr from-indigo-500 to-pink-500 text-white rounded-[2rem] shadow-xl shadow-indigo-200/70 justify-center">
            <MessageCircle className="w-12 h-12" />
          </div>
          <h2 className="text-2xl font-black text-[#1A1C2E]">تواصل مع أصدقائك من حول العالم 🌍</h2>
          <p className="text-slate-500 max-w-sm text-sm leading-relaxed mx-auto">
            بمجرد تسجيل أي شخص الدخول بحساب Google مختلف، تظهر بياناته فورًا في قائمة زملائك النشطين لتتمكن من مراسلته والدردشة معه بشكل فوري وتلقائي!
          </p>

          <div className="flex gap-2 justify-center pt-2">
            <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 px-3 py-1.5 rounded-full border border-indigo-100/50">
              قنوات خادم آمنة
            </span>
            <span className="text-[10px] font-bold text-pink-500 bg-pink-50 px-3 py-1.5 rounded-full border border-pink-100/50">
              مزامنة فورية حية
            </span>
          </div>
        </div>
      </div>
    );
  }

  const isChannel = activeTarget.type === 'channel';
  const chatTitle = isChannel ? targetDetails?.channel?.name : targetDetails?.user?.displayName;
  const chatSubtitle = isChannel 
    ? targetDetails?.channel?.description || '# قناة عامة للمجتمعات تواصل حقيقي متبادل' 
    : targetDetails?.user?.email;

  const quickEmojis = ['👋', '😂', '👍', '❤️', '🔥', '🎉', '🇸🇦', '💡', '✨'];

  return (
    <div id="chat-area" className="flex-1 flex flex-col h-full bg-[#F8FAFF] overflow-hidden text-[#1A1C2E] relative z-10">
      
      {/* Upper Glass Header */}
      <div className="bg-white/80 backdrop-blur-md border-b border-indigo-50/70 px-6 py-4 flex items-center justify-between shrink-0 shadow-sm shadow-indigo-100/10">
        <div className="flex items-center gap-3">
          <div className="shrink-0">
            {isChannel ? (
              <div className="p-2.5 bg-gradient-to-tr from-indigo-500 to-pink-500 rounded-2xl text-white shadow-md shadow-indigo-100">
                <Hash className="w-5 h-5" />
              </div>
            ) : (
              <div className="relative">
                <img
                  src={targetDetails?.user?.photoURL || 'https://api.dicebear.com/7.x/bottts/svg'}
                  alt="Avatar"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border-2 border-indigo-200 shadow-sm"
                />
                <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${
                  targetDetails?.user?.status === 'online' ? 'bg-emerald-500' : 'bg-slate-300'
                }`} />
              </div>
            )}
          </div>
          <div className="text-right">
            <h2 className="text-md font-bold text-[#1A1C2E] leading-tight mb-0.5">{chatTitle}</h2>
            <p className="text-xs text-slate-400 truncate max-w-sm sm:max-w-md">{chatSubtitle}</p>
          </div>
        </div>

        {/* Search tool inside active channel messaging */}
        <div className="flex items-center gap-2">
          {showSearch && (
            <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 220, opacity: 1 }} className="relative flex items-center">
              <input
                type="text"
                placeholder="ابحث في رسائل هذه المحادثة..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-indigo-100 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 rounded-xl pr-9 pl-3 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:bg-white text-right transition-all"
              />
              <Search className="absolute right-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
            </motion.div>
          )}

          <button
            onClick={() => {
              setShowSearch(!showSearch);
              if (showSearch) setSearchQuery('');
            }}
            className={`p-2.5 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors ${showSearch ? 'text-indigo-600 bg-indigo-50' : 'text-slate-500'}`}
            title="البحث في الرسائل"
          >
            <Search className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Panel */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {filteredMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <div className="p-4 bg-indigo-50 text-indigo-500 rounded-3xl mb-3 animate-pulse">
              <Smile className="w-10 h-10" />
            </div>
            <p className="text-sm font-bold text-slate-700">لا توجد رسائل سابقة في هذه القناة</p>
            <p className="text-xs text-slate-450 mt-1">كن أول من يبادر بالسلام والتحية لزملائك في السيرفر!</p>
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const isMyMsg = isChannel 
              ? msg.userId === currentUser.uid
              : msg.senderId === currentUser.uid;

            // Resolve name and photoURL from message stream directly
            const displayName = isChannel ? msg.userName : (isMyMsg ? currentUser.displayName : targetDetails?.user?.displayName);
            const userPhoto = isChannel ? msg.userPhoto : (isMyMsg ? currentUser.photoURL : targetDetails?.user?.photoURL);
            
            // Format nice human-localized time
            let niceTime = 'منذ ثوان';
            if (msg.createdAt) {
              const date = msg.createdAt.toDate ? msg.createdAt.toDate() : new Date(msg.createdAt);
              niceTime = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            }

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 max-w-[85%] focus:outline-none ${isMyMsg ? 'mr-auto flex-row-reverse' : 'ml-auto'}`}
              >
                <img
                  src={userPhoto || 'https://api.dicebear.com/7.x/bottts/svg'}
                  alt="profile"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover shrink-0 mt-1 shadow-sm border border-indigo-100"
                />

                <div className="space-y-1">
                  {/* Sender Metadata details */}
                  <div className={`flex items-center gap-2 text-xs text-slate-500 ${isMyMsg ? 'justify-end' : ''}`}>
                    <span className="font-bold text-slate-705">{displayName}</span>
                    <span className="text-[10px] font-semibold text-slate-400 font-mono">{niceTime}</span>
                  </div>

                  {/* Bubble content */}
                  <div
                    className={`relative group px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                      isMyMsg
                        ? 'bg-gradient-to-br from-indigo-600 to-indigo-700 text-white rounded-tr-none text-right shadow-md shadow-indigo-100'
                        : 'bg-white border border-indigo-50 text-slate-800 rounded-tl-none text-right shadow-sm shadow-indigo-100/5'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words font-medium">{msg.content}</p>

                    {/* Trash Delete button handler if owner of message */}
                    {isMyMsg && (
                      <button
                        onClick={() => onDeleteMessage(msg.id)}
                        className="absolute -left-7 top-1/2 -translate-y-1/2 p-1.5 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                        title="احذف الرسالة نهائيًا"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {/* Input controller tools with emojis support */}
      <div className="bg-white/80 backdrop-blur-md border-t border-indigo-50/70 p-5 shrink-0 relative z-20">
        
        {/* Quick Emojis picker bar */}
        <div className="flex items-center gap-1.5 mb-3 overflow-x-auto py-0.5 justify-end">
          <span className="text-[10px] font-bold text-slate-400 pl-1 font-sans">رموز سريعة:</span>
          {quickEmojis.map(emoji => (
            <button
              key={emoji}
              onClick={() => addEmoji(emoji)}
              className="hover:scale-125 transform transition-transform cursor-pointer text-sm px-1.5 py-0.5 hover:bg-indigo-50 rounded-lg"
            >
              {emoji}
            </button>
          ))}
        </div>

        {/* Input box Form */}
        <form onSubmit={handleSend} className="flex gap-2.5 items-center bg-white p-1 rounded-2xl border border-indigo-100 shadow-md shadow-indigo-100/30">
          <button
            type="submit"
            disabled={isSending || !typedText.trim()}
            className="bg-indigo-605 bg-gradient-to-r from-indigo-600 to-pink-500 hover:from-indigo-700 hover:to-pink-600 text-white p-3.5 rounded-xl transition-all cursor-pointer disabled:opacity-30 disabled:pointer-events-none shrink-0 shadow-md shadow-indigo-100 flex items-center justify-center hover:scale-105"
            title="إرسال"
          >
            <Send className="w-4.5 h-4.5 -rotate-90 mirror-icon text-white" />
          </button>

          <input
            type="text"
            placeholder="اكتب رسالتك وباشر الحديث..."
            value={typedText}
            onChange={(e) => setTypedText(e.target.value)}
            className="flex-1 bg-white px-4 py-2 font-semibold text-sm text-slate-800 placeholder-slate-400 focus:outline-none text-right"
          />
        </form>
      </div>
    </div>
  );
}
