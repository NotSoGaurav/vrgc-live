import { collection, getDocs, query, where } from 'firebase/firestore';
import { formDb } from '@/utils/firebase/client';
import {
  CodeHeistRegistration,
  CodeHeistSquadAllotment,
  MOCK_CODE_HEIST_REGISTRATIONS,
  MOCK_SQUAD_ALLOTMENTS,
} from '@/types/codeHeist';

/**
 * Looks up a Code Heist registration by student email in vrgc-form Firestore
 * (`code_heist_passholders`), falling back to mock entries for offline/demo testing.
 */
export async function fetchCodeHeistRegistration(
  email: string
): Promise<CodeHeistRegistration | null> {
  const cleanEmail = email.trim().toLowerCase();

  try {
    const colRef = collection(formDb, 'code_heist_passholders');
    const q = query(colRef, where('leaderEmail', '==', cleanEmail));
    const snap = await getDocs(q);

    if (!snap.empty) {
      const docData = snap.docs[0].data() as CodeHeistRegistration;
      return {
        ...docData,
        ticketId: docData.ticketId || snap.docs[0].id,
      };
    }

    // Also check if the user is listed inside a Duo/Squad members array
    const allSnap = await getDocs(colRef);
    for (const d of allSnap.docs) {
      const data = d.data() as CodeHeistRegistration;
      const inMembers = data.members?.some(
        (m) => m.email?.trim().toLowerCase() === cleanEmail
      );
      if (inMembers) {
        return {
          ...data,
          ticketId: data.ticketId || d.id,
        };
      }
    }
  } catch (err) {
    console.warn('Code Heist Firestore lookup failed, checking mock:', err);
  }

  // Fallback to mock registrations
  const mockMatch = MOCK_CODE_HEIST_REGISTRATIONS.find(
    (r) =>
      r.leaderEmail.toLowerCase() === cleanEmail ||
      r.members.some((m) => m.email.toLowerCase() === cleanEmail)
  );
  return mockMatch || null;
}

/**
 * Looks up the post-attendance allotted squad for Solo / Duo participants
 * by email or registration number.
 */
export async function fetchAllottedSquad(
  identifier: string
): Promise<CodeHeistSquadAllotment | null> {
  const needle = identifier.trim().toLowerCase();
  if (!needle) return null;

  try {
    const colRef = collection(formDb, 'code_heist_squads');
    const snap = await getDocs(colRef);
    for (const d of snap.docs) {
      const squad = d.data() as CodeHeistSquadAllotment;
      const found = squad.members?.some(
        (m) =>
          m.email?.trim().toLowerCase() === needle ||
          m.regNumber?.trim().toLowerCase() === needle
      );
      if (found) {
        return { ...squad, squadId: squad.squadId || d.id };
      }
    }
  } catch (err) {
    console.warn('Squad allotment lookup failed, checking mock:', err);
  }

  const mockSquad = MOCK_SQUAD_ALLOTMENTS.find((s) =>
    s.members.some(
      (m) =>
        m.email.toLowerCase() === needle ||
        m.regNumber.toLowerCase() === needle
    )
  );
  return mockSquad || null;
}
