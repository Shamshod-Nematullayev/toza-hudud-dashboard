export type WorkspaceTab = 'targets' | 'postal' | 'sessions' | 'guide';

export interface OpenSessionIntent {
  abonentId?: string;
  accountNumber?: string;
  debtAmount?: string;
  targetId?: string;
}

export interface OpenPostalIntent {
  sessionId?: string;
  abonentId?: string;
  accountNumber?: string;
}
