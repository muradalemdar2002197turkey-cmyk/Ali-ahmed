import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Users, Search, Mail, Phone, RefreshCw, AlertCircle, FileText } from 'lucide-react';
import { fetchGoogleContacts, GoogleContact } from '../lib/workspace';

interface ContactsViewProps {
  accessToken: string;
}

export default function ContactsView({ accessToken }: ContactsViewProps) {
  const [contacts, setContacts] = useState<GoogleContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const loadContacts = async () => {
    setLoading(true);
    setError(null);
    try {
      const liveContacts = await fetchGoogleContacts(accessToken);
      setContacts(liveContacts);
    } catch (err: any) {
      console.error(err);
      setError('فشل فريق تواصل في جلب جهات الاتصال الخاصة بك. يرجى التحقق من الأذونات.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContacts();
  }, [accessToken]);

  const filteredContacts = contacts.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.phoneNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col bg-[#F0F4FF] overflow-hidden">
      {/* View Header */}
      <div className="h-16 bg-white border-b border-indigo-50 flex items-center justify-between px-6 shrink-0 shadow-xs z-10 text-right">
        <button
          onClick={loadContacts}
          className="p-2 hover:bg-slate-50 text-indigo-600 rounded-xl hover:text-indigo-800 transition-all cursor-pointer"
          title="تحديث القائمة"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3">
          <h2 className="text-md font-extrabold text-[#1A1C2E]">دليل جهات اتصال Google Contacts</h2>
          <div className="p-2 bg-pink-50 text-pink-600 rounded-xl">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-white m-4 rounded-3xl border border-indigo-50 shadow-sm overflow-hidden">
        {/* Search Input */}
        <div className="p-4 border-b border-indigo-50 flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="ابحث عن جهة اتصال بالاسم، البريد، أو رقم الهاتف..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-indigo-50/70 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 rounded-2xl pl-4 pr-10 py-2.5 text-xs text-slate-705 focus:outline-none transition-all text-right font-medium"
            />
          </div>
        </div>

        {/* Error notification */}
        {error && (
          <div className="m-4 p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl flex items-center gap-2.5 justify-end text-xs font-bold text-right shadow-sm">
            <p className="flex-1">{error}</p>
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          </div>
        )}

        {/* Contacts Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-xs text-indigo-700 font-bold font-mono">جاري ربط واستيراد جهات اتصال Google...</p>
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-14 h-14 bg-slate-50 text-slate-400 rounded-3xl flex items-center justify-center mb-4">
                <Users className="w-7 h-7" />
              </div>
              <p className="text-sm font-bold text-slate-500">لا توجد جهات اتصال مطابقة</p>
              <p className="text-xs text-slate-300 mt-1">تأكد من إعداد جهات اتصالك السحابية على Google Contacts.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredContacts.map((contact, index) => (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.02 }}
                  key={contact.resourceName}
                  className="bg-slate-50/60 border border-indigo-50/40 p-5 rounded-2xl text-right flex flex-col items-center text-center hover:bg-slate-50 hover:border-indigo-100 hover:shadow-md hover:shadow-indigo-100/35 transition-all relative group"
                >
                  {/* Avatar */}
                  <div className="w-14 h-14 rounded-2xl bg-indigo-50 border-2 border-white overflow-hidden shadow-sm mb-3">
                    <img
                      src={contact.photoUrl}
                      alt={contact.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  <h4 className="text-xs font-black text-slate-800 mb-2 truncate max-w-full">{contact.name}</h4>

                  <div className="w-full space-y-1 pt-1.5 border-t border-indigo-50/60 text-right">
                    {contact.email && (
                      <div className="flex items-center justify-end gap-1.5">
                        <span className="text-[10px] text-slate-500 font-mono font-bold select-all truncate">{contact.email}</span>
                        <Mail className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      </div>
                    )}
                    {contact.phoneNumber && (
                      <div className="flex items-center justify-end gap-1.5">
                        <span className="text-[10px] text-slate-500 font-mono font-bold select-all">{contact.phoneNumber}</span>
                        <Phone className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                      </div>
                    )}
                    {!contact.email && !contact.phoneNumber && (
                      <p className="text-[10px] text-slate-400 font-bold italic text-center w-full">لا تتوفر تفاصيل إضافية</p>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
