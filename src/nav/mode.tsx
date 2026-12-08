import { createContext, useContext } from 'react';

export type AppMode = 'patient' | 'caregiver';
export const ModeCtx = createContext<{ stage: boolean; setMode: (m: AppMode) => void }>({ stage: false, setMode: () => {} });
export const useMode = () => useContext(ModeCtx);
