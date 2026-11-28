export type CodeHeistTicketType = 'SOLO' | 'DUO' | 'SQUAD';

export interface CodeHeistMember {
  name: string;
  regNumber: string;
  email: string;
  present?: boolean;
}

export interface CodeHeistRegistration {
  ticketId: string;
  ticketType: CodeHeistTicketType;
  teamName?: string;
  leaderEmail: string;
  members: CodeHeistMember[];
  vtopTransactionId: string;
  qrPayload: string;
  verificationCode: string;
  issuedAt: string;
}

export interface CodeHeistSquadAllotment {
  squadId: string;
  squadName: string;
  tableNumber: string;
  slotTime: string;
  members: {
    name: string;
    regNumber: string;
    email: string;
    originType: CodeHeistTicketType;
  }[];
}

export const MOCK_CODE_HEIST_REGISTRATIONS: CodeHeistRegistration[] = [];

export const MOCK_SQUAD_ALLOTMENTS: CodeHeistSquadAllotment[] = [];
