import { useState, useEffect } from 'react';
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  doc, 
  getDoc, 
  setDoc, 
  deleteDoc, 
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db, logoutUser, handleFirestoreError, OperationType, signInWithGoogle } from './firebase';
import { Channel, UserProfile } from './types';
import LoginScreen from './components/LoginScreen';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import RightSidebar from './components/RightSidebar';

// Workspace Integrations
import ConnectWorkspace from './components/ConnectWorkspace';
import GmailView from './components/GmailView';
import ChatView from './components/ChatView';
import MeetView from './components/MeetView';
import ContactsView from './components/ContactsView';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [activeTab, setActiveTab] = useState<'channels' | 'users' | 'gmail' | 'chat' | 'meet' | 'contacts'>('channels');

  // Google OAuth Access Token
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [isWorkspaceConnecting, setIsWorkspaceConnecting] = useState(false);
  
  // Active discussion room targeted
  const [activeTarget, setActiveTarget] = useState<{ type: 'channel' | 'direct'; id: string } | null>(null);
  const [targetDetails, setTargetDetails] = useState<{ channel?: Channel; user?: UserProfile } | null>(null);
  const [messages, setMessages] = useState<any[]>([]);

  // Startup loading states
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const handleConnectWorkspace = async () => {
    setIsWorkspaceConnecting(true);
    try {
      const res = await signInWithGoogle();
      if (res && res.accessToken) {
        setGoogleAccessToken(res.accessToken);
      }
    } catch (err) {
      console.error("Failed connecting workspace:", err);
    } finally {
      setIsWorkspaceConnecting(false);
    }
  };

  // Authenticate monitor
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          // Verify & register user profile record
          const userDocRef = doc(db, 'users', user.uid);
          const userSnap = await getDoc(userDocRef);

          // Always construct an exact 6-key profile to adhere strictly to the firestore.rules schemas and prevent size mismatches.
          const finalProfile: UserProfile = {
            uid: user.uid,
            displayName: (userSnap.exists() ? userSnap.data()?.displayName : null) || user.displayName || 'مستخدم جديد',
            photoURL: (userSnap.exists() ? userSnap.data()?.photoURL : null) || user.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.uid}`,
            email: user.email || (userSnap.exists() ? userSnap.data()?.email : null) || '',
            status: 'online',
            lastSeen: serverTimestamp()
          };

          // Using setDoc ensures the document is exactly overwritten, removing any obsolete or legacy keys that could break size checks.
          await setDoc(userDocRef, finalProfile);

          setCurrentUser({
            uid: finalProfile.uid,
            displayName: finalProfile.displayName,
            photoURL: finalProfile.photoURL,
            email: finalProfile.email,
            status: finalProfile.status,
            lastSeen: new Date()
          });
        } catch (error) {
          console.error("Error register profile details: ", error);
        }
      } else {
        setCurrentUser(null);
      }
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Sync Global lists when logged in
  useEffect(() => {
    if (!currentUser) return;

    // A. Listen for users
    const usersPath = 'users';
    const usersUnsub = onSnapshot(collection(db, usersPath), (snapshot) => {
      const liveUsers: UserProfile[] = [];
      snapshot.forEach((userDoc) => {
        liveUsers.push(userDoc.data() as UserProfile);
      });
      // Sort: Online users come first
      liveUsers.sort((a, b) => {
        if (a.status === 'online' && b.status !== 'online') return -1;
        if (a.status !== 'online' && b.status === 'online') return 1;
        return a.displayName.localeCompare(b.displayName);
      });
      setUsers(liveUsers);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, usersPath);
    });

    // B. Listen for public Channels
    const channelsPath = 'channels';
    const channelsUnsub = onSnapshot(collection(db, channelsPath), (snapshot) => {
      const liveChannels: Channel[] = [];
      snapshot.forEach((chanDoc) => {
        liveChannels.push(chanDoc.data() as Channel);
      });
      
      // If there are exactly ZERO channels initialized, trigger graceful automatic seed defaults
      if (liveChannels.length === 0) {
        seedInitialDefaultChannels();
      } else {
        setChannels(liveChannels);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, channelsPath);
    });

    return () => {
      usersUnsub();
      channelsUnsub();
    };
  }, [currentUser]);

  // Seed default discussion collections
  const seedInitialDefaultChannels = async () => {
    if (!currentUser) return;
    const defaults = [
      { id: 'general', name: 'الساحة العامة', description: 'نقاشات ومواضيع مجتمعية متنوعة ومفتوحة للجميع' },
      { id: 'tech', name: 'جلسة تقنية', description: 'تكنولوجيا، برمجة، لغات الحاسوب ومشاريع المستقبل' },
      { id: 'assistance', name: 'مساعدة واستفسارات', description: 'اطرح الأسئلة وتلقى الإجابات السريعة هنا' }
    ];

    for (const d of defaults) {
      try {
        const chanRef = doc(db, 'channels', d.id);
        await setDoc(chanRef, {
          id: d.id,
          name: d.name,
          description: d.description,
          createdAt: serverTimestamp(),
          createdBy: currentUser.uid
        });
      } catch (err) {
        console.error("Failed seeding channel: ", d.id, err);
      }
    }
  };

  // Real-time Chat message streaming listener
  useEffect(() => {
    if (!currentUser || !activeTarget) {
      setMessages([]);
      return;
    }

    let messagesUnsub = () => {};

    if (activeTarget.type === 'channel') {
      const mPath = `channels/${activeTarget.id}/messages`;
      const q = query(collection(db, mPath), orderBy('createdAt', 'asc'));
      
      messagesUnsub = onSnapshot(q, (snapshot) => {
        const list: any[] = [];
        snapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() });
        });
        setMessages(list);
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, mPath);
      });

      // Update active header panel mapping details
      const targetChan = channels.find(c => c.id === activeTarget.id);
      if (targetChan) {
        setTargetDetails({ channel: targetChan });
      }
    } else {
      // Direct chats logic
      const chatId = [currentUser.uid, activeTarget.id].sort().join('_');
      const mPath = `direct_chats/${chatId}/messages`;
      const q = query(collection(db, mPath), orderBy('createdAt', 'asc'));

      messagesUnsub = onSnapshot(q, (snapshot) => {
        const list: any[] = [];
        snapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() });
        });
        setMessages(list);
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, mPath);
      });

      // Update profile tracking
      const partnerUser = users.find(u => u.uid === activeTarget.id);
      if (partnerUser) {
        setTargetDetails({ user: partnerUser });
      }
    }

    return () => messagesUnsub();
  }, [activeTarget, currentUser, channels, users]);

  // Handle Target selection (Channels shift / DMs shift)
  const handleSelectTarget = async (type: 'channel' | 'direct', id: string) => {
    if (!currentUser) return;
    
    // Switch active workspace view back to channels/users if currently inside a workspace tab
    setActiveTab(type === 'channel' ? 'channels' : 'users');
    
    if (type === 'channel') {
      setActiveTarget({ type, id });
    } else {
      // If direct message selected, initialize direct Chat session document in db first
      const chatId = [currentUser.uid, id].sort().join('_');
      const pathDC = `direct_chats/${chatId}`;
      const directDocRef = doc(db, 'direct_chats', chatId);

      try {
        const directSnap = await getDoc(directDocRef);
        if (!directSnap.exists()) {
          await setDoc(directDocRef, {
            id: chatId,
            participants: [currentUser.uid, id],
            updatedAt: serverTimestamp()
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathDC);
      }
      
      setActiveTarget({ type, id });
    }
  };

  // Create Channel action
  const handleCreateChannel = async (name: string, description: string) => {
    if (!currentUser) return;
    const cleanId = name.toLowerCase().replace(/[^a-z0-9_\u0600-\u06FF]/g, '-');
    const safeId = cleanId + '-' + Math.floor(Math.random() * 100000);
    const pathCh = `channels/${safeId}`;

    try {
      await setDoc(doc(db, 'channels', safeId), {
        id: safeId,
        name,
        description,
        createdAt: serverTimestamp(),
        createdBy: currentUser.uid
      });
      // Set active channel to new created channel
      setActiveTarget({ type: 'channel', id: safeId });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, pathCh);
    }
  };

  // Submit Message
  const handleSendMessage = async (content: string) => {
    if (!currentUser || !activeTarget) return;

    if (activeTarget.type === 'channel') {
      const cleanId = 'msg-' + Math.floor(Math.random() * 100000) + Date.now();
      const pathMsg = `channels/${activeTarget.id}/messages/${cleanId}`;
      
      try {
        await setDoc(doc(db, 'channels', activeTarget.id, 'messages', cleanId), {
          id: cleanId,
          userId: currentUser.uid,
          userName: currentUser.displayName,
          userPhoto: currentUser.photoURL,
          content,
          createdAt: serverTimestamp()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathMsg);
      }
    } else {
      const chatId = [currentUser.uid, activeTarget.id].sort().join('_');
      const cleanId = 'msg-' + Math.floor(Math.random() * 100000) + Date.now();
      const pathMsg = `direct_chats/${chatId}/messages/${cleanId}`;

      try {
        await setDoc(doc(db, 'direct_chats', chatId, 'messages', cleanId), {
          id: cleanId,
          senderId: currentUser.uid,
          recipientId: activeTarget.id,
          content,
          createdAt: serverTimestamp()
        });

        // Update the direct chat parent modified timestamp
        const dcRef = doc(db, 'direct_chats', chatId);
        await updateDoc(dcRef, {
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathMsg);
      }
    }
  };

  // Delete message handler
  const handleDeleteMessage = async (messageId: string) => {
    if (!currentUser || !activeTarget) return;

    if (activeTarget.type === 'channel') {
      const pathMsg = `channels/${activeTarget.id}/messages/${messageId}`;
      try {
        await deleteDoc(doc(db, 'channels', activeTarget.id, 'messages', messageId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, pathMsg);
      }
    } else {
      const chatId = [currentUser.uid, activeTarget.id].sort().join('_');
      const pathMsg = `direct_chats/${chatId}/messages/${messageId}`;
      try {
        await deleteDoc(doc(db, 'direct_chats', chatId, 'messages', messageId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, pathMsg);
      }
    }
  };

  // Profile details update handler
  const handleUpdateProfile = async (displayName: string, photoURL: string) => {
    if (!currentUser) return;
    try {
      const uRef = doc(db, 'users', currentUser.uid);
      await setDoc(uRef, {
        uid: currentUser.uid,
        displayName: displayName.trim(),
        photoURL: photoURL.trim(),
        email: currentUser.email,
        status: 'online',
        lastSeen: serverTimestamp()
      });
      setCurrentUser(prev => prev ? {
        ...prev,
        displayName: displayName.trim(),
        photoURL: photoURL.trim()
      } : null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  };

  // Safety Log Out presence handler
  const handleLogout = async () => {
    if (currentUser) {
      try {
        const uRef = doc(db, 'users', currentUser.uid);
        // Overwrite user document with exactly the 6 fields expected by status and rules
        await setDoc(uRef, {
          uid: currentUser.uid,
          displayName: currentUser.displayName,
          photoURL: currentUser.photoURL,
          email: currentUser.email,
          status: 'offline',
          lastSeen: serverTimestamp()
        });
      } catch (err) {
        console.error("Presense exit error: ", err);
      }
    }
    await logoutUser();
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#F0F4FF] flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4 shadow-lg shadow-indigo-100" />
        <p className="text-sm font-bold text-indigo-700 font-mono">جاري تأمين اتصال تواصل السحابي...</p>
      </div>
    );
  }

  return (
    <div id="app-root" className="min-h-screen bg-[#F0F4FF] flex overflow-hidden font-sans">
      {!currentUser ? (
        <LoginScreen
          onLoginSuccess={(user, token) => {
            if (token) {
              setGoogleAccessToken(token);
            }
          }}
          isLoading={isActionLoading}
          setIsLoading={setIsActionLoading}
        />
      ) : (
        <div className="flex flex-col w-full h-screen overflow-hidden">
          
          {/* Top Brand Header */}
          <header className="h-16 bg-white border-b border-indigo-50 flex items-center justify-between px-6 shrink-0 z-20 shadow-sm shadow-indigo-100/10">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
                <svg className="w-5.5 h-5.5 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h1 className="text-lg font-black bg-gradient-to-r from-indigo-600 to-pink-500 bg-clip-text text-transparent font-sans">
                تواصل الحقيقي - ChatStream
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 bg-slate-50 border border-indigo-50/50 px-3.5 py-1.5 rounded-2xl">
                <div className="w-4 h-4 bg-white rounded-full flex items-center justify-center shadow-sm">
                  <svg className="w-2.5 h-2.5" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                </div>
                <span className="text-[10px] font-bold text-slate-500 font-mono">{currentUser.email}</span>
              </div>
            </div>
          </header>

          {/* Lower interactive workspace */}
          <div className="flex-1 flex overflow-hidden w-full">
            {/* Leftside navigation bar */}
            <Sidebar
              currentUser={currentUser}
              channels={channels}
              users={users}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              activeTarget={activeTarget}
              onSelectTarget={handleSelectTarget}
              onCreateChannel={handleCreateChannel}
              onLogout={handleLogout}
              onUpdateProfile={handleUpdateProfile}
            />

            {/* Middle interaction chat center */}
            {activeTab === 'gmail' ? (
              googleAccessToken ? (
                <GmailView accessToken={googleAccessToken} />
              ) : (
                <ConnectWorkspace onConnect={handleConnectWorkspace} isLoading={isWorkspaceConnecting} />
              )
            ) : activeTab === 'chat' ? (
              googleAccessToken ? (
                <ChatView accessToken={googleAccessToken} />
              ) : (
                <ConnectWorkspace onConnect={handleConnectWorkspace} isLoading={isWorkspaceConnecting} />
              )
            ) : activeTab === 'meet' ? (
              googleAccessToken ? (
                <MeetView accessToken={googleAccessToken} />
              ) : (
                <ConnectWorkspace onConnect={handleConnectWorkspace} isLoading={isWorkspaceConnecting} />
              )
            ) : activeTab === 'contacts' ? (
              googleAccessToken ? (
                <ContactsView accessToken={googleAccessToken} />
              ) : (
                <ConnectWorkspace onConnect={handleConnectWorkspace} isLoading={isWorkspaceConnecting} />
              )
            ) : (
              <ChatArea
                currentUser={currentUser}
                activeTarget={activeTarget}
                targetDetails={targetDetails}
                messages={messages}
                onSendMessage={handleSendMessage}
                onDeleteMessage={handleDeleteMessage}
              />
            )}

            {/* Rightside bento metrics profile panel */}
            <RightSidebar
              currentUser={currentUser}
              activeTarget={activeTarget}
              targetDetails={targetDetails}
              channelsCount={channels.length}
              onlineUsersCount={users.filter(u => u.status === 'online').length}
            />
          </div>

        </div>
      )}
    </div>
  );
}
