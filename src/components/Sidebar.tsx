import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Hash, Plus, Users, MessageSquare, LogOut, Search, Compass, Shield, PlusCircle, Volume2, Sparkles, Server, Mail, Video, Contact, Edit3 } from 'lucide-react';
import { Channel, UserProfile } from '../types';

interface SidebarProps {
  currentUser: UserProfile;
  channels: Channel[];
  users: UserProfile[];
  activeTab: 'channels' | 'users' | 'gmail' | 'chat' | 'meet' | 'contacts';
  setActiveTab: (tab: 'channels' | 'users' | 'gmail' | 'chat' | 'meet' | 'contacts') => void;
  activeTarget: { type: 'channel' | 'direct'; id: string } | null;
  onSelectTarget: (type: 'channel' | 'direct', id: string) => void;
  onCreateChannel: (name: string, description: string) => Promise<void>;
  onLogout: () => void;
  onUpdateProfile: (displayName: string, photoURL: string) => Promise<void>;
}

export default function Sidebar({
  currentUser,
  channels,
  users,
  activeTab,
  setActiveTab,
  activeTarget,
  onSelectTarget,
  onCreateChannel,
  onLogout,
  onUpdateProfile,
}: SidebarProps) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);

  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelDesc, setNewChannelDesc] = useState('');
  const [userSearchText, setUserSearchText] = useState('');

  const [editDisplayName, setEditDisplayName] = useState(currentUser.displayName);
  const [editPhotoURL, setEditPhotoURL] = useState(currentUser.photoURL);
  const [isCreating, setIsCreating] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const flagEmojis = [
    { emoji: '🇸🇦', country: 'السعودية' },
    { emoji: '🇪🇬', country: 'مصر' },
    { emoji: '🇩🇿', country: 'الجزائر' },
    { emoji: '🇹🇷', country: 'تركيا' },
    { emoji: '🇲🇦', country: 'المغرب' },
    { emoji: '🇹🇳', country: 'تونس' },
    { emoji: '🇮🇶', country: 'العراق' },
    { emoji: '🇵🇸', country: 'فلسطين' },
    { emoji: '🇯🇴', country: 'الأردن' },
    { emoji: '🇱🇧', country: 'لبنان' },
    { emoji: '🇸🇾', country: 'سوريا' },
    { emoji: '🌍', country: 'عالمي' }
  ];

  const avatarPresets = [
    `https://api.dicebear.com/7.x/adventurer/svg?seed=${currentUser.uid}`,
    `https://api.dicebear.com/7.x/bottts/svg?seed=global`,
    `https://api.dicebear.com/7.x/open-peeps/svg?seed=travel`,
    `https://api.dicebear.com/7.x/avataaars/svg?seed=arabian`,
    `https://api.dicebear.com/7.x/fun-emoji/svg?seed=spark`,
    `https://api.dicebear.com/7.x/lorelei/svg?seed=world`
  ];

  const handleSelectFlag = (flag: string) => {
    setEditDisplayName(prev => {
      let clean = prev;
      flagEmojis.forEach(f => {
        clean = clean.replace(f.emoji, '').trim();
      });
      return `${clean} ${flag}`.trim();
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDisplayName.trim()) return;
    setIsSavingProfile(true);
    try {
      await onUpdateProfile(editDisplayName.trim(), editPhotoURL.trim());
      setShowEditProfileModal(false);
    } catch (err) {
      console.error("Failed to save profile:", err);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSubmitChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;
    setIsCreating(true);
    try {
      await onCreateChannel(newChannelName.trim(), newChannelDesc.trim());
      setNewChannelName('');
      setNewChannelDesc('');
      setShowCreateModal(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsCreating(false);
    }
  };

  const filteredUsers = [...users]
    .filter(user => user.displayName.toLowerCase().includes(userSearchText.toLowerCase()))
    .sort((a, b) => {
      if (a.uid === currentUser.uid) return -1;
      if (b.uid === currentUser.uid) return 1;
      return 0;
    });

  return (
    <div id="sidebar-container" className="w-[320px] flex h-full shrink-0 relative overflow-hidden text-[#1A1C2E]">
      
      {/* 1. Left-side Navigation Rail (Vibrant Indigo Bar) */}
      <nav className="w-20 bg-indigo-700 flex flex-col items-center py-5 gap-3 shrink-0 relative z-20 shadow-xl shadow-indigo-900/45">
        
        {/* Upper Sawa logo circle */}
        <div 
          title="تواصل الحقيقي"
          className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-indigo-500 text-white flex items-center justify-center font-black text-xl shadow-lg shadow-indigo-400/50 mb-2 hover:scale-105 transform transition-all cursor-pointer"
        >
          ت
        </div>

        <div className="w-8 h-0.5 bg-indigo-600/60 mb-1" />

        {/* Tab switcher: Channels */}
        <button
          onClick={() => setActiveTab('channels')}
          title="تصفح القنوات العامة"
          className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all cursor-pointer relative ${
            activeTab === 'channels'
              ? 'bg-white text-indigo-700 shadow-md font-bold'
              : 'text-indigo-200 hover:text-white hover:bg-indigo-600/40 rounded-full hover:rounded-2xl'
          }`}
        >
          {activeTab === 'channels' && (
            <div className="absolute left-0 top-3 bottom-3 w-1 bg-white rounded-r-md" />
          )}
          <Compass className="w-5 h-5" />
        </button>

        {/* Tab switcher: Users */}
        <button
          onClick={() => setActiveTab('users')}
          title="المحادثات المباشرة والأصدقاء"
          className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all cursor-pointer relative ${
            activeTab === 'users'
              ? 'bg-white text-indigo-700 shadow-md font-bold'
              : 'text-indigo-200 hover:text-white hover:bg-indigo-600/40 rounded-full hover:rounded-2xl'
          }`}
        >
          {activeTab === 'users' && (
            <div className="absolute left-0 top-3 bottom-3 w-1 bg-white rounded-r-md" />
          )}
          <Users className="w-5 h-5" />
        </button>

        <div className="w-8 h-0.5 bg-indigo-600/60 my-1" />

        {/* Tab switcher: Gmail */}
        <button
          onClick={() => setActiveTab('gmail')}
          title="بريد Gmail"
          className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all cursor-pointer relative ${
            activeTab === 'gmail'
              ? 'bg-white text-indigo-700 shadow-md font-bold'
              : 'text-indigo-200 hover:text-white hover:bg-indigo-600/40 rounded-full hover:rounded-2xl'
          }`}
        >
          {activeTab === 'gmail' && (
            <div className="absolute left-0 top-3 bottom-3 w-1 bg-white rounded-r-md" />
          )}
          <Mail className="w-4.5 h-4.5" />
        </button>

        {/* Tab switcher: Google Chat */}
        <button
          onClick={() => setActiveTab('chat')}
          title="محادثات Google Chat"
          className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all cursor-pointer relative ${
            activeTab === 'chat'
              ? 'bg-white text-indigo-700 shadow-md font-bold'
              : 'text-indigo-200 hover:text-white hover:bg-indigo-600/40 rounded-full hover:rounded-2xl'
          }`}
        >
          {activeTab === 'chat' && (
            <div className="absolute left-0 top-3 bottom-3 w-1 bg-white rounded-r-md" />
          )}
          <MessageSquare className="w-4.5 h-4.5" />
        </button>

        {/* Tab switcher: Google Meet */}
        <button
          onClick={() => setActiveTab('meet')}
          title="اجتماعات Google Meet"
          className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all cursor-pointer relative ${
            activeTab === 'meet'
              ? 'bg-white text-indigo-700 shadow-md font-bold'
              : 'text-indigo-200 hover:text-white hover:bg-indigo-600/40 rounded-full hover:rounded-2xl'
          }`}
        >
          {activeTab === 'meet' && (
            <div className="absolute left-0 top-3 bottom-3 w-1 bg-white rounded-r-md" />
          )}
          <Video className="w-4.5 h-4.5" />
        </button>

        {/* Tab switcher: Contacts */}
        <button
          onClick={() => setActiveTab('contacts')}
          title="جهات اتصال Google"
          className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all cursor-pointer relative ${
            activeTab === 'contacts'
              ? 'bg-white text-indigo-700 shadow-md font-bold'
              : 'text-indigo-200 hover:text-white hover:bg-indigo-600/40 rounded-full hover:rounded-2xl'
          }`}
        >
          {activeTab === 'contacts' && (
            <div className="absolute left-0 top-3 bottom-3 w-1 bg-white rounded-r-md" />
          )}
          <Contact className="w-4.5 h-4.5" />
        </button>

        <div className="w-8 h-0.5 bg-indigo-600/60 my-1 font-sans" />

        {/* Bottom add channel shortcut trigger */}
        <button
          onClick={() => setShowCreateModal(true)}
          title="إنشاء قناة جديدة"
          className="w-12 h-12 border-2 border-dashed border-indigo-400/50 hover:border-white rounded-2xl flex items-center justify-center text-indigo-200 hover:text-white hover:bg-indigo-600/40 transition-all cursor-pointer"
        >
          <Plus className="w-5 h-5" />
        </button>

        {/* Interactive Logout trigger inside left rail */}
        <button
          onClick={onLogout}
          id="logout-btn"
          title="تسجيل الخروج"
          className="mt-auto w-12 h-12 rounded-2xl text-indigo-300 hover:text-pink-300 hover:bg-indigo-800/60 flex items-center justify-center transition-all cursor-pointer"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </nav>

      {/* 2. Right-side Custom Category Area (Pure White Column) */}
      <section className="flex-1 bg-white border-r border-indigo-50 flex flex-col h-full overflow-hidden">
        
        {/* User Status Card Header */}
        <div 
          onClick={() => {
            setEditDisplayName(currentUser.displayName);
            setEditPhotoURL(currentUser.photoURL);
            setShowEditProfileModal(true);
          }}
          title="تعديل ملفك وصورتك والدولة ⚙️"
          className="p-4 bg-gradient-to-l from-indigo-50/20 to-slate-50/70 border-b border-indigo-50/70 flex items-center gap-3 cursor-pointer hover:bg-indigo-50/50 group transition-all duration-150"
        >
          <div className="relative shrink-0">
            <img
              src={currentUser.photoURL || 'https://api.dicebear.com/7.x/bottts/svg'}
              alt={currentUser.displayName}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border-2 border-indigo-200 group-hover:border-indigo-400 shadow-sm transition-all"
            />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white animate-pulse" />
          </div>
          <div className="overflow-hidden text-right flex-1">
            <div className="flex items-center justify-end gap-1 text-slate-805 text-slate-800 group-hover:text-indigo-600 transition-colors">
              <Edit3 className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
              <p className="text-sm font-bold truncate leading-none">{currentUser.displayName}</p>
            </div>
            <p className="text-[9px] text-indigo-605 text-indigo-650 text-indigo-600 font-mono font-bold leading-none mt-1.5 flex items-center justify-end gap-0.5">
              <span>تعديل الملف</span> • <span>متصل بالرادار</span>
            </p>
          </div>
        </div>

        {/* Dynamic header label */}
        <div className="px-4 pt-4 pb-2 flex items-center justify-between font-sans">
          {activeTab !== 'users' && activeTab !== 'contacts' ? (
            <>
              <span className="text-xs font-bold text-slate-400 tracking-wider text-right w-full">القنوات المستضافة</span>
              <button
                onClick={() => setShowCreateModal(true)}
                className="text-indigo-600 hover:text-indigo-800 p-1 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer shrink-0"
                title="إنشاء قناة جديدة"
              >
                <PlusCircle className="w-4 h-4" />
              </button>
            </>
          ) : (
            <span className="text-xs font-bold text-slate-400 tracking-wider text-right w-full">أصدقاء من حول العالم 🌍</span>
          )}
        </div>

        {/* Search Bar for DMs */}
        {(activeTab === 'users' || activeTab === 'contacts') && (
          <div className="px-3 pb-3">
            <div className="relative">
              <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="ابحث عن صديق متصل..."
                value={userSearchText}
                onChange={(e) => setUserSearchText(e.target.value)}
                className="w-full bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-indigo-50/70 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-200 rounded-xl pl-3 pr-9 py-2 text-xs text-slate-700 placeholder-slate-400 focus:outline-none transition-all text-right"
              />
            </div>
          </div>
        )}

        {/* Channels/Users scroll list */}
        <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-1 font-sans">
          {activeTab !== 'users' && activeTab !== 'contacts' ? (
            <div className="space-y-1">
              {channels.map((chan) => {
                const isSelected = activeTarget?.type === 'channel' && activeTarget.id === chan.id;
                return (
                  <button
                    key={chan.id}
                    onClick={() => onSelectTarget('channel', chan.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-right font-semibold transition-all duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50 text-indigo-700 border-r-4 border-indigo-600 shadow-sm shadow-indigo-100/30'
                        : 'hover:bg-slate-50 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Hash className={`w-4 h-4 shrink-0 ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`} />
                    <div className="truncate text-right w-full">
                      <p className="truncate text-sm font-bold leading-tight">{chan.name}</p>
                      <p className="truncate text-[10px] text-slate-400 font-normal leading-tight mt-0.5">{chan.description || '# تواصل جماعي مفتوح ومبسط'}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-1">
              {filteredUsers.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-400">
                  لا يوجد مستخدمون متصلون حاليًا
                </div>
              ) : (
                filteredUsers.map((u) => {
                  const isSelected = activeTarget?.type === 'direct' && activeTarget.id === u.uid;
                  return (
                    <button
                      key={u.uid}
                      onClick={() => onSelectTarget('direct', u.uid)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-right font-semibold transition-all duration-150 cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50 text-indigo-700 border-r-4 border-indigo-600 shadow-sm shadow-indigo-100/30'
                          : 'hover:bg-slate-50 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <img
                          src={u.photoURL || 'https://api.dicebear.com/7.x/bottts/svg'}
                          alt={u.displayName}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover border border-slate-100"
                        />
                        <span className={`absolute bottom-0 right-0 w-2 h-2 rounded-full border border-white ${
                          u.status === 'online' ? 'bg-emerald-500' : 'bg-slate-300'
                        }`} />
                      </div>
                      <div className="truncate text-right flex-1">
                        <p className="truncate font-bold text-sm">
                          {u.uid === currentUser.uid ? `${u.displayName} (أنت - الرسائل المحفوظة)` : u.displayName}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono truncate mt-0.5 leading-none">
                          {u.uid === currentUser.uid ? '● مَسودة وحفظ تذكيرات' : u.status === 'online' ? '● متصل الآن بالخادم' : 'غير متصل'}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </section>

      {/* Edit Profile Dialog Overlay */}
      <AnimatePresence>
        {showEditProfileModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowEditProfileModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
            />

            {/* Content Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative bg-white rounded-3xl border border-indigo-100 w-full max-w-md p-6 text-[#1A1C2E] shadow-2xl z-10 font-sans"
            >
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-indigo-50 text-indigo-650 rounded-2xl">
                  <Edit3 className="w-8 h-8 text-indigo-600" />
                </div>
              </div>

              <h3 className="text-lg font-extrabold text-[#1A1C2E] mb-1 text-center">تحديث الملف الشخصي العالمي</h3>
              <p className="text-xs text-slate-400 mb-5 text-center">أظهر لأصدقائك من حول العالم من أين تتواصل! اختر علم دولتك وصورتك الشخصية.</p>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                {/* Active preview */}
                <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-2xl border border-indigo-50/50 flex-row-reverse mb-2">
                  <div className="relative shrink-0">
                    <img 
                      src={editPhotoURL} 
                      alt="Avatar Preview" 
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-full object-cover border-2 border-indigo-300"
                    />
                  </div>
                  <div className="text-right flex-1">
                    <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">معاينة مباشرة للرادار</span>
                    <p className="text-sm font-bold text-slate-800 truncate mt-1">{editDisplayName || 'بدون اسم'}</p>
                    <p className="text-[10px] text-slate-400 font-mono truncate">{currentUser.email}</p>
                  </div>
                </div>

                <div className="text-right">
                  <label className="block text-xs font-bold text-slate-500 mb-1">الاسم المعروض</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    placeholder="مثال: أحمد الحارثي"
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                    className="w-full bg-slate-50 border border-indigo-55 rounded-xl px-3 py-2.5 text-sm text-slate-805 text-slate-800 focus:outline-none focus:border-indigo-500 text-right font-medium"
                  />
                </div>

                {/* Country Flags selection panel */}
                <div className="text-right">
                  <label className="block text-xs font-bold text-slate-400 mb-1.5">اختر علم دولتك لدمجه بالاسم 🌍</label>
                  <div className="grid grid-cols-4 gap-1.5 bg-slate-50 p-2.5 rounded-2xl border border-indigo-50/50">
                    {flagEmojis.map((f) => (
                      <button
                        key={f.emoji}
                        type="button"
                        onClick={() => handleSelectFlag(f.emoji)}
                        className="flex flex-col items-center justify-center p-1 bg-white hover:bg-slate-100 border border-indigo-50/35 rounded-xl cursor-pointer transition-all hover:scale-105"
                      >
                        <span className="text-xl leading-none">{f.emoji}</span>
                        <span className="text-[8px] font-bold text-slate-400 mt-1">{f.country}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cool Avatars Preset Selection */}
                <div className="text-right">
                  <label className="block text-xs font-bold text-slate-400 mb-1.5 font-sans">اختر رمزًا شخصيًا جديدًا 👤</label>
                  <div className="flex gap-2 justify-between bg-slate-50 p-2.5 rounded-2xl border border-indigo-50/50 overflow-x-auto">
                    {avatarPresets.map((url, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setEditPhotoURL(url)}
                        className={`w-9 h-9 rounded-full overflow-hidden shrink-0 border-2 cursor-pointer transition-all hover:scale-110 ${
                          editPhotoURL === url ? 'border-indigo-600 scale-105' : 'border-transparent hover:border-indigo-200'
                        }`}
                      >
                        <img src={url} alt={`preset-${i}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Photo URL Option */}
                <div className="text-right">
                  <label className="block text-xs font-bold text-slate-500 mb-1">رابط صورة مخصصة (اختياري)</label>
                  <input
                    type="url"
                    placeholder="ضع رابط URL ينتهي بـ .png أو .jpg هنا..."
                    value={editPhotoURL}
                    onChange={(e) => setEditPhotoURL(e.target.value)}
                    className="w-full bg-slate-50 border border-indigo-55 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 text-right font-medium"
                  />
                </div>

                <div className="flex gap-2 justify-end pt-3">
                  <button
                    type="button"
                    onClick={() => setShowEditProfileModal(false)}
                    className="px-4 py-2 hover:bg-slate-100 rounded-xl text-sm font-bold text-slate-500 transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-pink-500 text-white rounded-xl text-sm font-extrabold transition-all cursor-pointer shadow-md disabled:opacity-50"
                  >
                    {isSavingProfile ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Channel Dialog Overlay */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCreateModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
            />

            {/* Content Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative bg-white rounded-3xl border border-indigo-100 w-full max-w-sm p-6 text-[#1A1C2E] shadow-2xl z-10"
            >
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
                  <Server className="w-8 h-8" />
                </div>
              </div>

              <h3 className="text-lg font-extrabold text-[#1A1C2E] mb-1 text-center">إنشاء قناة عامة جديدة</h3>
              <p className="text-xs text-slate-400 mb-4 text-center">أنشئ قناة نقاش معينة في السيرفر ليشارك الجميع الحديث فيها.</p>

              <form onSubmit={handleSubmitChannel} className="space-y-4">
                <div className="text-right">
                  <label className="block text-xs font-bold text-slate-500 mb-1">اسم القناة</label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    placeholder="مثال: نقاشات تقنية"
                    value={newChannelName}
                    onChange={(e) => setNewChannelName(e.target.value)}
                    className="w-full bg-slate-50 border border-indigo-50 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500 text-right font-medium"
                  />
                </div>

                <div className="text-right">
                  <label className="block text-xs font-bold text-slate-500 mb-1">وصف القناة (اختياري)</label>
                  <textarea
                    maxLength={150}
                    placeholder="وصف موجز للمواضيع المطروحة هنا..."
                    value={newChannelDesc}
                    onChange={(e) => setNewChannelDesc(e.target.value)}
                    rows={2}
                    className="w-full bg-slate-50 border border-indigo-50 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500 text-right resize-none font-medium"
                  />
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 hover:bg-slate-100 rounded-xl text-sm font-bold text-slate-500 transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-pink-500 text-white rounded-xl text-sm font-bold transition-all cursor-pointer shadow-md disabled:opacity-50"
                  >
                    {isCreating ? 'جاري الإنشاء...' : 'إنشاء القناة الجديدة'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
