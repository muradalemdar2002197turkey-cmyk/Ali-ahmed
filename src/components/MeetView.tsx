import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Video, Sparkles, Copy, ExternalLink, Calendar, Check, AlertCircle } from 'lucide-react';
import { createMeetSpace, MeetSpace } from '../lib/workspace';

interface MeetViewProps {
  accessToken: string;
}

export default function MeetView({ accessToken }: MeetViewProps) {
  const [meetSpace, setMeetSpace] = useState<MeetSpace | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreateMeet = async () => {
    setLoading(true);
    setMeetSpace(null);
    setError(null);
    try {
      const space = await createMeetSpace(accessToken);
      setMeetSpace(space);
    } catch (err: any) {
      console.error(err);
      setError('فشل في توليد رابط اجتماع Google Meet. يرجى مراجعة إعدادات الترخيص.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!meetSpace) return;
    navigator.clipboard.writeText(meetSpace.meetingUri);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F0F4FF] overflow-hidden">
      {/* View Header */}
      <div className="h-16 bg-white border-b border-indigo-50 flex items-center justify-between px-6 shrink-0 shadow-xs z-10 text-right">
        <span className="text-[10px] text-slate-400 font-bold font-mono">GOOGLE MEET HUB</span>
        <div className="flex items-center gap-3">
          <h2 className="text-md font-extrabold text-[#1A1C2E]">منصة غرف اجتماعات Google Meet</h2>
          <div className="p-2 bg-pink-50 text-pink-600 rounded-xl">
            <Video className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-white rounded-3xl border border-indigo-50 p-8 text-center shadow-xl shadow-indigo-150/10"
        >
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-indigo-50 text-indigo-700 rounded-2xl relative shadow-md">
              <Video className="w-12 h-12 text-indigo-600" />
              <Sparkles className="w-5 h-5 absolute -top-1 -right-1 text-pink-500 animate-pulse" />
            </div>
          </div>

          <h3 className="text-2xl font-black text-[#1A1C2E] mb-2 tracking-tight">غرفة التحكم باجتماعات Google Meet</h3>
          <p className="text-xs text-slate-400 mb-8 max-w-sm mx-auto leading-relaxed">
            أنشئ لقاءً افتراضيًا فوريًا وبثًا مشفرًا لتبادل المحادثات والصوت والصورة مع زملائك في ثوان واحدة بلمسة واحدة.
          </p>

          {!meetSpace ? (
            <button
              onClick={handleCreateMeet}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-pink-500 hover:from-indigo-700 hover:to-pink-600 text-white font-bold text-sm shadow-lg shadow-indigo-150 transition-all transform hover:scale-[1.01] active:scale-[0.99] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Video className="w-4 h-4 shrink-0" />
                  <span>توليد وإطلاق قناة اجتماع فوري</span>
                </>
              )}
            </button>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-slate-50 border border-indigo-50/50 rounded-2xl p-5 text-right space-y-4 shadow-inner"
            >
              <div>
                <span className="text-[10px] text-slate-400 font-extrabold block mb-1">رمز الاجتماع (Meeting Code)</span>
                <span className="text-sm font-black text-indigo-700 font-mono tracking-wide">{meetSpace.meetingCode}</span>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 font-extrabold block mb-1">رابط الاجتماع الفوري المباشر</span>
                <div className="flex items-center gap-2 mt-1.5 bg-white border border-slate-100 p-2.5 rounded-xl">
                  <span className="text-xs text-slate-500 truncate font-semibold font-mono flex-1 select-all text-left">{meetSpace.meetingUri}</span>
                  <button
                    onClick={copyToClipboard}
                    className="p-1.5 hover:bg-slate-50 text-indigo-600 rounded-lg hover:text-indigo-800 transition-colors cursor-pointer shrink-0"
                    title="نسخ الرابط"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <a
                  href={meetSpace.meetingUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>انضم للاجتماع في نافذة جديدة</span>
                </a>
              </div>
            </motion.div>
          )}

          {error && (
            <div className="mt-4 p-3 bg-red-50 text-red-700 rounded-xl text-xs text-right flex items-center gap-2.5 justify-end">
              <span className="flex-1">{error}</span>
              <AlertCircle className="w-4 h-4 shrink-0" />
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
