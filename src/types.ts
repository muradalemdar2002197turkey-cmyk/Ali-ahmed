export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  email: string;
  status: 'online' | 'offline';
  lastSeen: any;
}

export interface Channel {
  id: string;
  name: string;
  description: string;
  createdAt: any;
  createdBy: string;
}

export interface ChannelMessage {
  id: string;
  userId: string;
  userName: string;
  userPhoto: string;
  content: string;
  createdAt: any;
}

export interface DirectChat {
  id: string;
  participants: string[];
  updatedAt: any;
  lastMessage?: string;
  partnerProfile?: UserProfile; // local cached metadata
}

export interface DirectMessage {
  id: string;
  senderId: string;
  recipientId: string;
  content: string;
  createdAt: any;
}
