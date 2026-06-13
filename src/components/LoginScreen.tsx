import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mail, 
  Globe, 
  Sparkles, 
  User, 
  Lock, 
  Info, 
  UserCheck, 
  UserX,
  AlertTriangle,
  Flame,
  CheckCircle2,
  ChevronRight
} from 'lucide-react';
import { signInWithGoogle, signUpWithEmail, loginWithEmail, signInAsGuest } from '../firebase';

interface LoginScreenProps {
  onLoginSuccess: (user: any, token: string | null) => void;
  isLoading: boolean;
  setIsLoading: (val: boolean) => void;
}

type LoginTab = 'guest' | 'email' | 'google';

export default function LoginScreen({ onLoginSuccess, isLoading, setIsLoading }: LoginScreenProps) {
  const [activeTab, setActiveTab] = useState<LoginTab>('guest');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Guest inputs
  const [guestName, setGuestName] = useState('');
  const [selectedFlag, setSelectedFlag] = useState('🌍');
  const [selectedAvatarSeed, setSelectedAvatarSeed] = useState('travel');

  // Email inputs
  const [isSignUpMode, setIsSignUpMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailDisplayName, setEmailDisplayName] = useState('');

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
    { emoji: '🌍', country: 'آخر / عالمي' }
  ];

  const avatarPresets = [
    { seed: 'travel', url: 'https://api.dicebear.com/7.x/open-peeps/svg?seed=travel' },
    { seed: 'spark', url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=spark' },
    { seed: 'arabian', url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=arabian' },
    { seed: 'world', url: 'https://api.dicebear.com/7.x/lorelei/svg?seed=world' },
    { seed: 'bot', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=global' }
  ];

  // 1. Google sign-in
  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await signInWithGoogle();
      if (res && res.user) {
        setSuccessMessage('تم تسجيل الدخول بنجاح عبر Google! جاري الانتقال...');
        onLoginSuccess(res.user, res.accessToken);
      }
    } catch (error: any) {
      console.error("Google sign-in error: ", error);
      if (error.code === 'auth/popup-blocked') {
        setErrorMessage('تم حظر النافذة المنبثقة من قبل المتصفح. يرجى تفعيل النوافذ المنبثقة للاتصال.');
      } else {
        setErrorMessage('فشل تسجيل الدخول عبر Google. قد يكون التطبيق بحاجة لتحديث إعدادات التحقق، ننصحك باستخدام "الدخول السريع كزائر" بالأعلى لتجاوز القيود فوراً.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Guest quick sign-in
  const handleGuestLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) {
      setErrorMessage('يرجى كتابة الاسم لتسجيل الدخول السريع.');
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const formattedName = `${guestName.trim()} ${selectedFlag}`.trim();
      const user = await signInAsGuest(formattedName, selectedAvatarSeed);
      setSuccessMessage('تم تسجيل الدخول السريع بنجاح! مرحباً بك.');
      onLoginSuccess(user, null);
    } catch (error: any) {
      console.error("Guest login error: ", error);
      setErrorMessage(error.message || 'فشل الدخول السريع كزائر. تأكد من تفعيل الاتصال بالإنترنت.');
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Email & password register or login
  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMessage('يرجى ملء جميع الحقول المطلوبة.');
      return;
    }
    if (isSignUpMode && !emailDisplayName.trim()) {
      setErrorMessage('يرجى كتابة الاسم المعروض عند إنشاء حساب جديد.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      if (isSignUpMode) {
        const user = await signUpWithEmail(email.trim(), password, emailDisplayName.trim());
        setSuccessMessage('تم إنشاء الحساب بنجاح! جاري الدخول للدردشة...');
        onLoginSuccess(user, null);
      } else {
        const user = await loginWithEmail(email.trim(), password);
        setSuccessMessage('أهلاً بعودتك! تم تسجيل الدخول بنجاح.');
        onLoginSuccess(user, null);
      }
    } catch (error: any) {
      console.error("Email auth error: ", error);
      if (error.code === 'auth/email-already-in-use') {
        setErrorMessage('هذا البريد الإلكتروني مستخدم بالفعل. هل تقصد تسجيل الدخول؟');
      } else if (error.code === 'auth/wrong-password') {
        setErrorMessage('كلمة المرور غير صحيحة. يرجى إدخال كلمة المرور المناسبة.');
      } else if (error.code === 'auth/user-not-found') {
        setErrorMessage('لم يتم العثور على حساب بهذا البريد. انقر على "إنشاء حساب جديد" بالأسفل.');
      } else if (error.code === 'auth/invalid-email') {
        setErrorMessage('صيغة البريد الإلكتروني غير صالحة.');
      } else {
        setErrorMessage(error.message || 'حدث خطأ أثناء المصادقة على البريد الإلكتروني.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div id="login-container" className="min-h-screen bg-slate-50 relative flex items-center justify-center p-4 overflow-hidden font-sans">
      
      {/* Absolute decorative background lights */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-200/40 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-200/30 rounded-full blur-3xl translate-x-1/2 translate-y-1/2 pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-xl w-full bg-white rounded-[2.5rem] shadow-2xl border border-indigo-100/60 p-8 md:p-10 text-center relative z-10"
      >
        {/* Flag line header animation */}
        <div className="flex justify-center gap-1.5 mb-6 text-xl">
          <span>🇺🇸</span><span>🇬🇧</span><span>🇬🇪</span><span>🇩🇿</span><span>🇲🇦</span><span>🇪🇬</span><span>🇸🇦</span><span>🇹🇷</span><span>🌍</span>
        </div>

        {/* Dynamic icon */}
        <div className="flex justify-center mb-6">
          <div className="p-5 bg-gradient-to-tr from-indigo-600 via-indigo-700 to-pink-500 text-white rounded-[2rem] relative shadow-xl shadow-indigo-100">
            <Globe className="w-12 h-12 text-white animate-[spin_10s_linear_infinite]" />
            <Sparkles className="w-5 h-5 absolute -top-1 -right-1 text-yellow-300 animate-bounce" />
          </div>
        </div>

        <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight mb-2">
          رادار الأصدقاء العالمي 🌍
        </h1>
        <p className="text-slate-400 mb-6 max-w-md mx-auto text-xs leading-relaxed">
          انضم فوراً وتواصل مع أي مستخدم متصل حول العالم باللغة العربية والإنجليزية. تواصل مباشر، دردشة جماعية بالخوادم، ومحادثات ثنائية مشفرة.
        </p>

        {/* Global Google Warning Banner to prevent confusion */}
        <div className="bg-gradient-to-l from-amber-50 to-amber-100/50 border border-amber-200 text-amber-900 p-4 rounded-2xl text-right mb-6 text-xs flex gap-3 flex-row-reverse items-start">
          <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <strong className="text-amber-950 font-extrabold block mb-1 text-sm">💡 لتجاوز حظر تسجيل الدخول بجوجل (خطأ 403 / Access Blocked):</strong>
            <p className="leading-relaxed mb-2 text-slate-700">
              تطبيقك حالياً في مرحلة الاختبار بجوجل. لحل هذا نهائياً للجميع، يرجى تفعيل وضع الإنتاج أو إضافتهم كمختبرين في لوحة تحكم Google Cloud.
            </p>
            <div className="bg-white/80 p-2.5 rounded-xl border border-amber-300 text-[11px] font-bold text-indigo-900 flex justify-between items-center flex-row-reverse">
              <span>🚀 نوصي بشدة باستخدام <strong>"الدخول السريع كزائر"</strong> أو <strong>"البريد الإلكتروني"</strong> للبدء الفوري بدون قيود!</span>
            </div>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="grid grid-cols-3 gap-2 bg-slate-100/90 p-1.5 rounded-2xl mb-6">
          <button
            type="button"
            onClick={() => { setActiveTab('guest'); setErrorMessage(null); }}
            className={`py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'guest'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            الدخول السريع كزائر ⚡
          </button>
          
          <button
            type="button"
            onClick={() => { setActiveTab('email'); setErrorMessage(null); }}
            className={`py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'email'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            بريد وكلمة مرور ✉️
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('google'); setErrorMessage(null); }}
            className={`py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'google'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            حساب Google 🔍
          </button>
        </div>

        {/* Info alerts/errors */}
        <AnimatePresence mode="wait">
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-rose-50 border border-rose-100 text-rose-700 p-4 rounded-2xl text-xs text-right mb-6 flex gap-3 flex-row-reverse items-start"
            >
              <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-extrabold block mb-1">تنبيه المصادقة</span>
                <p className="leading-relaxed">{errorMessage}</p>
              </div>
            </motion.div>
          )}

          {successMessage && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-emerald-50 border border-emerald-100 text-emerald-700 p-4 rounded-2xl text-xs text-right mb-6 flex gap-3 flex-row-reverse items-start"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-extrabold block mb-1">عملية ناجحة</span>
                <p className="leading-relaxed">{successMessage}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tab contents */}
        <div className="min-h-[220px]">
          
          {/* TAB 1: GUEST/FAST LOGIN */}
          {activeTab === 'guest' && (
            <motion.form
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              onSubmit={handleGuestLogin}
              className="space-y-4"
            >
              <div className="bg-amber-50/55 border border-amber-120/45 p-3 rounded-2xl text-right mb-2 flex items-start gap-2.5 flex-row-reverse">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-[10px] text-amber-800 leading-normal">
                  <strong>دخول فوري 100% بدون حظر Google!</strong> اكتب اسمك، اختر علم دولتك وصورتك، وسيتم تسجيلك كعضو نشط في قائمة رادارات الجميع فوراً!
                </p>
              </div>

              <div className="text-right">
                <label className="block text-xs font-bold text-slate-500 mb-1.5 mr-1">اكتب اسمك المستعار أو الحقيقي</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    maxLength={35}
                    placeholder="مثال: صالح اليامي"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full bg-slate-50 border border-indigo-50/70 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-slate-800 text-right focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                  />
                  <User className="absolute left-3.5 top-3 w-4 h-4 text-indigo-400" />
                </div>
              </div>

              {/* Flag selection */}
              <div className="text-right">
                <label className="block text-xs font-bold text-slate-400 mb-1.5 mr-1">اختر علم دولتك لدمجه في ملفك</label>
                <div className="grid grid-cols-5 gap-1.5 bg-slate-50 p-2 rounded-xl max-h-[100px] overflow-y-auto">
                  {flagEmojis.map((f) => (
                    <button
                      key={f.emoji}
                      type="button"
                      onClick={() => setSelectedFlag(f.emoji)}
                      className={`flex flex-col items-center justify-center p-1.5 rounded-lg border transition-all cursor-pointer ${
                        selectedFlag === f.emoji 
                          ? 'border-indigo-500 bg-white shadow-xs font-bold text-slate-900Scale' 
                          : 'border-slate-200/40 bg-white/70 hover:bg-slate-100/90 text-slate-400'
                      }`}
                    >
                      <span className="text-lg leading-none">{f.emoji}</span>
                      <span className="text-[7px] mt-0.5 truncate max-w-full text-slate-405">{f.country}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Avatar selection */}
              <div className="text-right">
                <label className="block text-xs font-bold text-slate-400 mb-1.5 mr-1">اختر صورتك الرمزية</label>
                <div className="flex gap-2.5 justify-center bg-slate-50 p-2 rounded-xl">
                  {avatarPresets.map((av) => (
                    <button
                      key={av.seed}
                      type="button"
                      onClick={() => setSelectedAvatarSeed(av.seed)}
                      className={`w-9 h-9 rounded-full overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                        selectedAvatarSeed === av.seed ? 'border-indigo-600 scale-110 shadow' : 'border-transparent hover:border-slate-200'
                      }`}
                    >
                      <img src={av.url} alt={av.seed} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-indigo-650 via-indigo-600 to-pink-500 text-white font-black py-3.5 px-6 rounded-xl transition duration-150 cursor-pointer disabled:opacity-50 text-sm shadow-md hover:scale-[1.01] transform flex items-center justify-center gap-2 flex-row-reverse"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Flame className="w-4 h-4 text-amber-300 animate-pulse" />
                    <span>انضم إلى رادار الدردشة فوراً 🚀</span>
                  </>
                )}
              </button>
            </motion.form>
          )}

          {/* TAB 2: EMAIL & PASSWORD ACCESS */}
          {activeTab === 'email' && (
            <motion.form
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              onSubmit={handleEmailAuthSubmit}
              className="space-y-4"
            >
              <div className="text-right">
                <label className="block text-xs font-bold text-slate-500 mb-1.5 mr-1">البريد الإلكتروني</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-indigo-50/70 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-slate-800 text-right focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                  />
                  <Mail className="absolute left-3.5 top-3 w-4 h-4 text-indigo-400" />
                </div>
              </div>

              <div className="text-right">
                <label className="block text-xs font-bold text-slate-500 mb-1.5 mr-1">كلمة المرور</label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-indigo-50/70 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-slate-800 text-right focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                  />
                  <Lock className="absolute left-3.5 top-3 w-4 h-4 text-indigo-400" />
                </div>
              </div>

              {isSignUpMode && (
                <div className="text-right">
                  <label className="block text-xs font-bold text-slate-500 mb-1.5 mr-1">الاسم المعروض</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="عبدالله الغامدي"
                      value={emailDisplayName}
                      onChange={(e) => setEmailDisplayName(e.target.value)}
                      className="w-full bg-slate-50 border border-indigo-50/70 focus:border-indigo-505 rounded-xl px-4 py-2.5 text-sm text-slate-850 text-right focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
                    />
                    <User className="absolute left-3.5 top-3 w-4 h-4 text-indigo-400" />
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center text-xs mt-1 px-1">
                <button
                  type="button"
                  onClick={() => setIsSignUpMode(!isSignUpMode)}
                  className="text-indigo-600 font-bold hover:underline cursor-pointer"
                >
                  {isSignUpMode ? 'تمتلك حساباً؟ سجل دخولك الآن' : 'لا تملك حساباً؟ سجل مجاناً'}
                </button>
                <span className="text-slate-400">نظام تسجيل حسابات مستقل مدمج</span>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-indigo-650 hover:bg-indigo-705 bg-indigo-600 text-white font-extrabold py-3 px-6 rounded-xl transition duration-150 cursor-pointer disabled:opacity-50 text-sm shadow-md hover:scale-[1.01] transform"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>{isSignUpMode ? 'إنشاء حساب وتسجيل الدخول ✨' : 'تسجيل الدخول بالبريد'}</span>
                )}
              </button>
            </motion.form>
          )}

          {/* TAB 3: ORIGINAL GOOGLE AUTH PANEL */}
          {activeTab === 'google' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6 pt-3"
            >
              {/* Alert Warning Box about verification */}
              <div className="bg-indigo-50 border border-indigo-100 text-navy-900 p-4 rounded-2xl text-right flex gap-3 flex-row-reverse items-start">
                <AlertTriangle className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div className="flex-1 text-xs">
                  <strong className="font-extrabold block text-indigo-950 mb-1">لتجاوز مشكلة حظر جوجل (Access Blocked):</strong>
                  <ul className="list-disc list-inside space-y-1.5 text-slate-700 leading-relaxed pr-1">
                    <li>
                      عند النقر على الزر بالأسفل وفتح نافذة جوجل الحمراء، يمكنك الضغط على رابط <strong>"خيارات متقدمة" (Advanced)</strong> ثم الضغط على رابط <strong>"الانتقال إلى غير آمن" (Go to unsafe)</strong> لتجاوز الحظر فوراً وتسجيل الدخول!
                    </li>
                    <li>
                      أو يمكنك استخدام خيار <strong>"الدخول السريع كزائر"</strong> بالأعلى للتسجيل السريع بأي اسم وعضوية فوراً وبدون أي شروط.
                    </li>
                  </ul>
                </div>
              </div>

              <button
                id="btn-google-login"
                type="button"
                onClick={handleGoogleLogin}
                disabled={isLoading}
                className="w-full inline-flex items-center justify-center gap-3 bg-gradient-to-r from-slate-900 to-slate-800 hover:from-slate-950 hover:to-slate-900 text-white font-black py-4 px-6 rounded-xl transition duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-xs shadow-lg hover:scale-[1.01] transform"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="currentColor"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="currentColor"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 12-4.53z"
                    />
                  </svg>
                )}
                <span>مواصلة الدخول الآمن بحساب Google</span>
              </button>
            </motion.div>
          )}

        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-center gap-2 text-[10px] text-slate-400">
          <Globe className="w-3.5 h-3.5 text-indigo-400" />
          <span>تشفير وتزامن مباشر عبر Firebase Cloud Datastore</span>
        </div>
      </motion.div>
    </div>
  );
}
