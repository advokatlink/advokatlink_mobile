import React, { createContext, useContext, useState } from 'react';

export type UserRole = 'lawyer' | 'client' | null;

export interface UserProfile {
  id: string;
  name: string;
  role: 'lawyer' | 'client';
  details: string;
  email?: string;
  phone?: string;
  certificateNumber?: string;
  certificateDate?: string;
  certificateIssuedBy?: string;
}

interface RoleContextType {
  role: UserRole;
  user: UserProfile | null;
  selectRole: (role: 'lawyer' | 'client') => void;
  resetRole: () => void;
}

const RoleContext = createContext<RoleContextType>({
  role: null,
  user: null,
  selectRole: () => {},
  resetRole: () => {},
});

export const lawyerMockUser: UserProfile = {
  id: 'lawyer-main',
  name: 'Адвокат',
  role: 'lawyer',
  details: 'Адвокат',
  phone: '+380501234567',
  email: 'advokat@example.com',
  certificateNumber: '№ 004812',
  certificateDate: '15.04.2018',
  certificateIssuedBy: 'Рада адвокатів міста Києва',
};

export const clientMockUser: UserProfile = {
  id: 'client-kovalenko',
  name: 'Олександр Коваленко',
  role: 'client',
  details: 'Справа № 757/12842/26 (Цивільний позов)',
  phone: '+380679876543',
  email: 'o.kovalenko@example.com',
};

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<UserRole>(null);

  const selectRole = (selectedRole: 'lawyer' | 'client') => {
    setRole(selectedRole);
  };

  const resetRole = () => {
    setRole(null);
  };

  const user = role === 'lawyer' ? lawyerMockUser : role === 'client' ? clientMockUser : null;

  return (
    <RoleContext.Provider value={{ role, user, selectRole, resetRole }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error('useRole must be used within a RoleProvider');
  }
  return context;
}
