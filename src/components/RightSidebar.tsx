import React from 'react';
import { Channel, UserProfile } from '../types';
import { Shield, Sparkles, Image, CheckCircle, Database } from 'lucide-react';

interface RightSidebarProps {
  currentUser: UserProfile;
  activeTarget: { type: 'channel' | 'direct'; id: string } | null;
  targetDetails: { channel?: Channel; user?: UserProfile } | null;
  channelsCount: number;
  onlineUsersCount: number;
}

export default function RightSidebar({
  currentUser,
  activeTarget,
  targetDetails,
  channelsCount,
  onlineUsersCount,
}: RightSidebarProps) {
  
  // Resolve who to display in the profile panel
  let displayPhoto = currentUser.photoURL || 'https://api.dicebear.com/7.x/bottts/svg';
  let displayName = currentUser.displayName;
  let displayEmail = currentUser.email;
  let displayBadge = 'مستكشف نشط';
  let isTargetOnline = true;
  let bio = 'مرحباً بك في تواصل! نظام الدردشة الفوري الأول المدعوم بـ Google Firestore.';

  if (activeTarget) {
    if (activeTarget.type === 'channel') {
      displayPhoto = `https://api.dicebear.com/7.x/identicon/svg?seed=${activeTarget.id}`;
      displayName = targetDetails?.channel?.name || 'قناة غير مسمى';
      displayEmail = '# قناة عامة';
      displayBadge = 'بث جماعي';
      bio = targetDetails?.channel?.description || 'هذه القناة العامة مخصصة لتبادل الحديث والنقاشات الفورية حول مختلف المواضيع.';
    } else {
      const partner = targetDetails?.user;
      if (partner) {
        displayPhoto = partner.photoURL || 'https://api.dicebear.com/7.x/bottts/svg';
        displayName = partner.displayName;
        displayEmail = partner.email;
        displayBadge = partner.status === 'online' ? 'رادار متصل' : 'رادار خامد';
        isTargetOnline = partner.status === 'online';
        bio = `هذه محادثة خاصة ثنائية وآمنة وتلقائية مع ${partner.displayName}.`;
      }
    }
  }

  return (
    <aside id="profile-right-sidebar" className="w-72 bg-white border-l border-indigo-50 hidden lg:flex flex-col flex-shrink-0 h-full overflow-y-auto">
      
      {/* Profile/Details Card */}
      <div className="p-6 border-b border-indigo-50 flex flex-col items-center text-center">
        
        {/* Generous stylized avatar container */}
        <div className="w-28 h-28 rounded-[2rem] bg-indigo-50 border-4 border-white shadow-xl shadow-indigo-100/90 mb-4 overflow-hidden relative">
          <img 
            src={displayPhoto} 
            alt={displayName} 
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          {activeTarget?.type !== 'channel' && (
            <span className={`absolute bottom-2 right-2 w-3.5 h-3.5 rounded-full border-2 border-white ${
              isTargetOnline ? 'bg-emerald-500' : 'bg-slate-350 bg-slate-400'
            }`} />
          )}
        </div>

        <h3 className="text-md font-extrabold text-[#1A1C2E] truncate w-full px-2" title={displayName}>
          {displayName}
        </h3>
        <p className="text-[11px] text-slate-400 truncate w-full px-4 mb-2 select-all font-mono">
          {displayEmail}
        </p>
        <span className="text-[10px] font-extrabold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full inline-flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-indigo-500" />
          {displayBadge}
        </span>
      </div>

      {/* Mini bento grids metrics */}
      <div className="p-4 space-y-4">
        
        <div className="flex gap-2.5">
          <div className="bg-slate-50 rounded-2xl p-3 text-center border border-indigo-50/50 flex-1 hover:scale-102 transform transition-all">
            <span className="text-[10px] font-semibold text-slate-400 block mb-0.5">القنوات النشطة</span>
            <span className="text-lg font-black text-indigo-600 font-mono">{channelsCount}</span>
          </div>

          <div className="bg-slate-50 rounded-2xl p-3 text-center border border-indigo-50/50 flex-1 hover:scale-102 transform transition-all">
            <span className="text-[10px] font-semibold text-slate-400 block mb-0.5">المتصلون</span>
            <span className="text-lg font-black text-pink-500 font-mono">{onlineUsersCount}</span>
          </div>
        </div>

        {/* Bio summary description style */}
        <div className="bg-slate-50/50 rounded-2xl p-4 border border-indigo-50/30 text-right">
          <span className="text-[10px] font-bold text-slate-400 block mb-1">النبذة والوصف</span>
          <p className="text-xs text-slate-600 leading-relaxed font-semibold">
            {bio}
          </p>
        </div>

        {/* Mock Shared media assets visual grid */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-right px-1">
            <span className="text-[11px] font-bold text-slate-400">الوسائط المشتركة</span>
            <Image className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="grid grid-cols-4 gap-2">
            <div className="aspect-square bg-gradient-to-tr from-indigo-200 to-indigo-100 rounded-lg shadow-sm" />
            <div className="aspect-square bg-gradient-to-tr from-pink-200 to-pink-100 rounded-lg shadow-sm" />
            <div className="aspect-square bg-gradient-to-tr from-cyan-200 to-cyan-100 rounded-lg shadow-sm" />
            <div className="aspect-square bg-gradient-to-tr from-amber-200 to-amber-100 rounded-lg shadow-sm" />
          </div>
        </div>
      </div>

      {/* Real-time system status indicator container */}
      <div className="mt-auto p-4">
        <div className="bg-gradient-to-br from-indigo-600 to-pink-500 rounded-3xl p-4 text-white shadow-xl shadow-indigo-100/80 hover:scale-[1.02] transform transition-all">
          <div className="flex items-center gap-2 mb-1.5 justify-end">
            <span className="text-[11px] font-bold text-white/90">تزامن السحابة</span>
            <Database className="w-4 h-4 text-white" />
          </div>
          <p className="text-[10px] text-indigo-50 text-right leading-relaxed font-semibold">
            قاعدة بيانات Firestore مع حماية مشفرة تعمل في وضع الاستجابة الفورية لنقاشاتك.
          </p>
          <div className="flex items-center gap-1 justify-end mt-2">
            <span className="text-[9px] font-bold bg-white/25 px-2 py-0.5 rounded-full text-white">متصل وآمن</span>
            <CheckCircle className="w-3 h-3 text-amber-300" />
          </div>
        </div>
      </div>

    </aside>
  );
}
