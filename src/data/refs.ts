import { collection, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export const userRef = (uid: string) => doc(db, 'users', uid);
export const coursesCol = (uid: string) => collection(db, 'users', uid, 'courses');
export const courseRef = (uid: string, courseId: string) => doc(db, 'users', uid, 'courses', courseId);
export const studentsCol = (uid: string, courseId: string) => collection(courseRef(uid, courseId), 'students');
export const slotsCol = (uid: string, courseId: string) => collection(courseRef(uid, courseId), 'slots');
export const sessionsCol = (uid: string, courseId: string) => collection(courseRef(uid, courseId), 'sessions');
export const extrasCol = (uid: string, courseId: string) => collection(courseRef(uid, courseId), 'extras');
export const recesosCol = (uid: string) => collection(db, 'users', uid, 'recesos');
