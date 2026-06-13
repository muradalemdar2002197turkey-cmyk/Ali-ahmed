// src/lib/workspace.ts

export interface GmailMessage {
  id: string;
  threadId: string;
}

export interface GmailMessageDetails {
  id: string;
  snippet: string;
  from: string;
  subject: string;
  date: string;
  body: string;
}

export interface ChatSpace {
  name: string; // "spaces/AAA..."
  displayName: string;
  type: string;
}

export interface ChatMessage {
  name: string;
  sender: {
    displayName: string;
    avatarUrl?: string;
  };
  text: string;
  createTime: string;
}

export interface GoogleContact {
  resourceName: string;
  name: string;
  email: string;
  phoneNumber: string;
  photoUrl: string;
}

export interface MeetSpace {
  name: string; // "spaces/..."
  meetingUri: string;
  meetingCode: string;
}

// ------------------- ERROR HANDLING HELPER -------------------

async function handleResponseError(res: Response, defaultMessage: string): Promise<never> {
  let errorDetail = '';
  try {
    const errData = await res.json();
    if (errData?.error?.message) {
      errorDetail = errData.error.message;
    } else {
      errorDetail = JSON.stringify(errData);
    }
  } catch {
    try {
      const text = await res.text();
      if (text) errorDetail = text;
    } catch {}
  }
  
  const fullMsg = errorDetail ? `${defaultMessage}: ${errorDetail}` : `${defaultMessage} (${res.status} ${res.statusText})`;
  throw new Error(fullMsg);
}

// ------------------- GMAIL API IMPLEMENTATIONS -------------------

export async function fetchGmailMessages(accessToken: string): Promise<GmailMessageDetails[]> {
  try {
    const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      await handleResponseError(res, 'Gmail API error');
    }
    const data = await res.json();
    if (!data.messages) return [];

    // Fetch details for each message in parallel
    const detailPromises = data.messages.map((msg: GmailMessage) => fetchGmailMessageDetails(accessToken, msg.id));
    return await Promise.all(detailPromises);
  } catch (error) {
    console.error('fetchGmailMessages failed:', error);
    throw error;
  }
}

export async function fetchGmailMessageDetails(accessToken: string, messageId: string): Promise<GmailMessageDetails> {
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    await handleResponseError(res, 'Gmail Message detail error');
  }
  const data = await res.json();

  const headers = data.payload?.headers || [];
  const from = headers.find((h: any) => h.name.toLowerCase() === 'from')?.value || 'Unknown Sender';
  const subject = headers.find((h: any) => h.name.toLowerCase() === 'subject')?.value || '(No Subject)';
  const date = headers.find((h: any) => h.name.toLowerCase() === 'date')?.value || '';

  // Parse body text simply
  let body = '';
  if (data.payload?.parts) {
    const textPart = data.payload.parts.find((part: any) => part.mimeType === 'text/plain');
    if (textPart && textPart.body?.data) {
      body = decodeBase64Safe(textPart.body.data);
    } else {
      body = data.snippet || '';
    }
  } else if (data.payload?.body?.data) {
    body = decodeBase64Safe(data.payload.body.data);
  } else {
    body = data.snippet || '';
  }

  return {
    id: data.id,
    snippet: data.snippet || '',
    from,
    subject,
    date,
    body,
  };
}

export async function sendGmailMessage(accessToken: string, to: string, subject: string, body: string): Promise<any> {
  const email = [
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: 7bit',
    '',
    body,
  ].join('\n');

  const base64Safe = btoa(unescape(encodeURIComponent(email)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: base64Safe }),
  });

  if (!res.ok) {
    await handleResponseError(res, 'Failed to send email');
  }
  return await res.json();
}

function decodeBase64Safe(base64: string): string {
  try {
    const raw = base64.replace(/-/g, '+').replace(/_/g, '/');
    return decodeURIComponent(
      atob(raw)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
  } catch (e) {
    try {
      return atob(base64.replace(/-/g, '+').replace(/_/g, '/'));
    } catch {
      return 'Could not decode content';
    }
  }
}

// ------------------- GOOGLE CHAT API IMPLEMENTATIONS -------------------

export async function fetchChatSpaces(accessToken: string): Promise<ChatSpace[]> {
  try {
    const res = await fetch('https://chat.googleapis.com/v1/spaces', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      await handleResponseError(res, 'Chat spaces API error');
    }
    const data = await res.json();
    return data.spaces || [];
  } catch (error) {
    console.error('fetchChatSpaces failed:', error);
    throw error;
  }
}

export async function fetchChatMessages(accessToken: string, spaceId: string): Promise<ChatMessage[]> {
  try {
    const res = await fetch(`https://chat.googleapis.com/v1/${spaceId}/messages`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      await handleResponseError(res, 'Chat messages API error');
    }
    const data = await res.json();
    return data.messages || [];
  } catch (error) {
    console.error('fetchChatMessages failed:', error);
    throw error;
  }
}

export async function postChatMessage(accessToken: string, spaceId: string, text: string): Promise<ChatMessage> {
  const res = await fetch(`https://chat.googleapis.com/v1/${spaceId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    await handleResponseError(res, 'Failed to post chat message');
  }
  return await res.json();
}

// ------------------- GOOGLE MEET API IMPLEMENTATIONS -------------------

export async function createMeetSpace(accessToken: string): Promise<MeetSpace> {
  // Meet API v2 requires an empty body or custom space settings
  const res = await fetch('https://meet.googleapis.com/v2/spaces', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(`Failed to create Google Meet space: ${res.statusText} (${msg})`);
  }
  const data = await res.json();
  return {
    name: data.name,
    meetingUri: data.meetingUri, // full join URL e.g., https://meet.google.com/abc-defg-hij
    meetingCode: data.meetingCode || data.name?.split('/')?.pop() || '',
  };
}

// ------------------- GOOGLE CONTACTS (PEOPLE API) IMPLEMENTATIONS -------------------

export async function fetchGoogleContacts(accessToken: string): Promise<GoogleContact[]> {
  try {
    const res = await fetch(
      'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers,photos&pageSize=100',
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (!res.ok) {
      throw new Error(`People API error: ${res.statusText}`);
    }
    const data = await res.json();
    if (!data.connections) return [];

    return data.connections.map((conn: any) => {
      const nameObj = conn.names?.[0];
      const name = nameObj?.displayName || 'Unknown Contact';
      const email = conn.emailAddresses?.[0]?.value || '';
      const phoneNumber = conn.phoneNumbers?.[0]?.value || '';
      const photoUrl = conn.photos?.[0]?.url || 'https://api.dicebear.com/7.x/initials/svg?seed=' + encodeURIComponent(name);

      return {
        resourceName: conn.resourceName,
        name,
        email,
        phoneNumber,
        photoUrl,
      };
    });
  } catch (error) {
    console.error('fetchGoogleContacts failed:', error);
    throw error;
  }
}
