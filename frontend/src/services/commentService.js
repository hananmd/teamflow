import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { apiRequest } from './apiClient';

export function syncTaskCommentsAccess(taskId, signal) {
  return apiRequest(`/api/tasks/${taskId}/comments-access`, {
    method: 'POST',
    signal,
  });
}

export function subscribeToTaskComments(taskId, onComments, onError) {
  if (!db) {
    onError?.(new Error('Firestore is not configured. Check your frontend/.env values.'));
    return () => {};
  }

  const commentsRef = collection(db, 'tasks', String(taskId), 'comments');
  const commentsQuery = query(commentsRef, orderBy('createdAt', 'asc'));

  return onSnapshot(
    commentsQuery,
    (snapshot) => {
      const items = snapshot.docs.map((doc) => {
        const data = doc.data();
        const createdAtDate =
          typeof data.createdAt?.toDate === 'function'
            ? data.createdAt.toDate()
            : data.createdAt instanceof Date
              ? data.createdAt
              : null;

        return {
          id: doc.id,
          userId: data.userId || '',
          userName: data.userName || 'Team Member',
          message: data.message || '',
          createdAt: createdAtDate,
        };
      });
      onComments(items);
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function addTaskComment(taskId, { userId, userName, message }) {
  if (!db) {
    throw new Error('Firestore is not configured. Check your frontend/.env values.');
  }

  const trimmedMessage = message?.trim() || '';
  if (!trimmedMessage) {
    throw new Error('Comment message is required.');
  }
  if (trimmedMessage.length > 1000) {
    throw new Error('Comment must be 1000 characters or fewer.');
  }

  const commentsRef = collection(db, 'tasks', String(taskId), 'comments');
  await addDoc(commentsRef, {
    userId,
    userName: userName?.trim() || 'Team Member',
    message: trimmedMessage,
    createdAt: serverTimestamp(),
  });
}
