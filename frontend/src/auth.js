import { createContext, useContext } from 'react';

// Prisijungęs naudotojas ({ id_Naudotojas, Vardas, Pavarde, El_pastas, Role }) arba null
export const AuthContext = createContext(null);

export function useAuth() {
  return useContext(AuthContext);
}
