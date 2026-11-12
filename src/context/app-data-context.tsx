import React, { createContext, useContext, useState } from 'react';
import {
  CaseItem,
  CaseNote,
  ClientContact,
  HearingItem,
  INITIAL_CASES,
  INITIAL_CLIENTS,
  INITIAL_INVOICES,
  INITIAL_SERVICES,
  INITIAL_TIMELINE_EVENTS,
  InvoiceItem,
  InvoiceStatus,
  ServiceItem,
  TaskItem,
  TimelineEvent,
} from '@/data/mock-data';

interface AppDataContextType {
  cases: CaseItem[];
  timeline: TimelineEvent[];
  invoices: InvoiceItem[];
  services: ServiceItem[];
  clients: ClientContact[];
  updateCasePublicState: (caseId: string, newState: string) => void;
  updateInternalNotes: (caseId: string, newNotes: string) => void;
  addNoteToCase: (caseId: string, noteText: string) => void;
  updateNoteInCase: (caseId: string, noteId: string, newText: string) => void;
  addCase: (newCase: {
    caseNumber: string;
    title: string;
    caseType: 'Цивільна' | 'Господарська' | 'Кримінальна' | 'Адміністративна';
    clientName: string;
    clientPhone?: string;
    clientEmail?: string;
    status?: 'В провадженні' | 'Зупинено' | 'Завершено';
  }) => void;
  updateCase: (caseId: string, updated: Partial<CaseItem>) => void;
  addHearingToCase: (caseId: string, hearing: Omit<HearingItem, 'id'>) => void;
  updateHearingInCase: (caseId: string, hearingId: string, updated: Partial<HearingItem>) => void;
  proposeTask: (caseId: string, taskTitle: string, dueDate?: string) => void;
  approveTask: (caseId: string, taskId: string) => void;
  updateTaskInCase: (caseId: string, taskId: string, updated: Partial<TaskItem>) => void;
  createInvoice: (invoiceData: {
    caseId: string;
    clientName: string;
    amount: number;
    serviceTitle: string;
    dueDate?: string;
    number?: string;
    status?: InvoiceStatus;
    iban?: string;
  }) => void;
  updateInvoice: (invoiceId: string, updated: Partial<InvoiceItem>) => void;
  markInvoicePaid: (invoiceId: string) => void;
  cancelInvoice: (invoiceId: string) => void;
  sendMessage: (clientId: string, text: string, senderRole: 'lawyer' | 'client') => void;
  addClient: (client: {
    name: string;
    phone: string;
    email: string;
    activeCaseNumber?: string;
  }) => void;
  addService: (service: Omit<ServiceItem, 'id'>) => void;
  updateService: (id: string, updated: Partial<ServiceItem>) => void;
}

const AppDataContext = createContext<AppDataContextType | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [cases, setCases] = useState<CaseItem[]>(INITIAL_CASES);
  const [timeline, setTimeline] = useState<TimelineEvent[]>(INITIAL_TIMELINE_EVENTS);
  const [invoices, setInvoices] = useState<InvoiceItem[]>(INITIAL_INVOICES);
  const [services, setServices] = useState<ServiceItem[]>(INITIAL_SERVICES);
  const [clients, setClients] = useState<ClientContact[]>(INITIAL_CLIENTS);

  const addTimelineEvent = (event: Omit<TimelineEvent, 'id' | 'date' | 'time'>) => {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newEvent: TimelineEvent = {
      id: `evt-${Date.now()}`,
      date: dateStr,
      time: timeStr,
      ...event,
    };

    setTimeline((prev) => [newEvent, ...prev]);
  };

  const updateCasePublicState = (caseId: string, newState: string) => {
    const nowStr = `${new Date().toISOString().split('T')[0]} ${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`;

    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              currentPublicState: newState,
              stateUpdatedAt: nowStr,
            }
          : c
      )
    );

    const targetCase = cases.find((c) => c.id === caseId);
    addTimelineEvent({
      title: `Оновлено стан справи № ${targetCase?.caseNumber ?? ''}`,
      description: newState,
      type: 'case',
      caseId,
      clientId: targetCase?.clientId,
    });
  };

  const updateInternalNotes = (caseId: string, newNotes: string) => {
    setCases((prev) =>
      prev.map((c) => (c.id === caseId ? { ...c, internalNotes: newNotes } : c))
    );

    addTimelineEvent({
      title: 'Оновлено внутрішні нотатки адвоката',
      description: 'Додано нові відомості або правову позицію.',
      type: 'task',
      lawyerOnly: true,
      caseId,
    });
  };

  const addNoteToCase = (caseId: string, noteText: string) => {
    const nowStr = `${new Date().toISOString().split('T')[0]} ${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`;
    const newNote: CaseNote = {
      id: `note-${Date.now()}`,
      text: noteText,
      createdAt: nowStr,
    };

    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              notes: [newNote, ...c.notes],
              internalNotes: `${noteText}\n${c.internalNotes}`,
            }
          : c
      )
    );

    const targetCase = cases.find((c) => c.id === caseId);
    addTimelineEvent({
      title: `Додано нову особисту нотатку по справі № ${targetCase?.caseNumber ?? ''}`,
      description: noteText,
      type: 'task',
      lawyerOnly: true,
      caseId,
      clientId: targetCase?.clientId,
    });
  };

  const updateNoteInCase = (caseId: string, noteId: string, newText: string) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              notes: c.notes.map((n) => (n.id === noteId ? { ...n, text: newText } : n)),
            }
          : c
      )
    );
  };

  const addCase = (newCaseData: {
    caseNumber: string;
    title: string;
    caseType: 'Цивільна' | 'Господарська' | 'Кримінальна' | 'Адміністративна';
    clientName: string;
    clientPhone?: string;
    clientEmail?: string;
    status?: 'В провадженні' | 'Зупинено' | 'Завершено';
  }) => {
    const nowStr = `${new Date().toISOString().split('T')[0]} ${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`;
    const newCaseId = `case-${Date.now()}`;

    const newCase: CaseItem = {
      id: newCaseId,
      caseNumber: newCaseData.caseNumber,
      title: newCaseData.title,
      caseType: newCaseData.caseType,
      clientId: 'client-kovalenko',
      clientName: newCaseData.clientName,
      clientPhone: newCaseData.clientPhone ?? '+380671112233',
      clientEmail: newCaseData.clientEmail ?? 'client@example.com',
      googleDriveFolderUrl: 'https://drive.google.com/drive/folders/example',
      currentPublicState: 'Справу зареєстровано в системі, розпочато підготовку процесуальних документів.',
      stateUpdatedAt: nowStr,
      internalNotes: '',
      notes: [],
      hearings: [],
      tasks: [],
      linkedServices: ['Комплексне представництво'],
      documents: [],
      invoicesCount: 0,
      status: newCaseData.status ?? 'В провадженні',
    };

    setCases((prev) => [newCase, ...prev]);

    addTimelineEvent({
      title: `Створено нову справу № ${newCase.caseNumber}`,
      description: `${newCase.title} (Клієнт: ${newCase.clientName}).`,
      type: 'case',
      caseId: newCaseId,
      clientId: newCase.clientId,
    });
  };

  const updateCase = (caseId: string, updated: Partial<CaseItem>) => {
    setCases((prev) =>
      prev.map((c) => (c.id === caseId ? { ...c, ...updated } : c))
    );
    addTimelineEvent({
      title: `Оновлено дані справи`,
      description: `Внесено зміни в інформацію про справу.`,
      type: 'case',
      caseId,
    });
  };

  const addHearingToCase = (caseId: string, hearing: Omit<HearingItem, 'id'>) => {
    const newHearing: HearingItem = {
      id: `h-${Date.now()}`,
      ...hearing,
    };
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId ? { ...c, hearings: [newHearing, ...c.hearings] } : c
      )
    );
    addTimelineEvent({
      title: `Додано нове засідання`,
      description: `${newHearing.hearingType || 'Судове засідання'}: ${newHearing.date} о ${newHearing.time} (${newHearing.court}).`,
      type: 'hearing',
      caseId,
    });
  };

  const updateHearingInCase = (caseId: string, hearingId: string, updated: Partial<HearingItem>) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              hearings: c.hearings.map((h) =>
                h.id === hearingId ? { ...h, ...updated } : h
              ),
            }
          : c
      )
    );
  };

  const proposeTask = (caseId: string, taskTitle: string, dueDate: string = '2026-11-12') => {
    const newTask = {
      id: `t-${Date.now()}`,
      title: taskTitle,
      dueDate,
      status: 'Очікує погодження' as const,
      isInternal: false,
      proposedByClient: true,
    };

    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId ? { ...c, tasks: [newTask, ...c.tasks] } : c
      )
    );

    const targetCase = cases.find((c) => c.id === caseId);
    addTimelineEvent({
      title: `Клієнт запропонував задачу у справі № ${targetCase?.caseNumber ?? ''}`,
      description: taskTitle,
      type: 'task',
      caseId,
      clientId: targetCase?.clientId,
    });
  };

  const approveTask = (caseId: string, taskId: string) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              tasks: c.tasks.map((t) =>
                t.id === taskId ? { ...t, status: 'В процесі' as const } : t
              ),
            }
          : c
      )
    );

    const targetCase = cases.find((c) => c.id === caseId);
    const targetTask = targetCase?.tasks.find((t) => t.id === taskId);
    addTimelineEvent({
      title: `Адвокат погодив задачу: ${targetTask?.title ?? ''}`,
      description: 'Задачу переведено в статус «В процесі».',
      type: 'task',
      caseId,
      clientId: targetCase?.clientId,
    });
  };

  const updateTaskInCase = (caseId: string, taskId: string, updated: Partial<TaskItem>) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              tasks: c.tasks.map((t) =>
                t.id === taskId ? { ...t, ...updated } : t
              ),
            }
          : c
      )
    );
  };

  const createInvoice = (data: {
    caseId: string;
    clientName: string;
    amount: number;
    serviceTitle: string;
    dueDate?: string;
    number?: string;
    status?: InvoiceStatus;
    iban?: string;
  }) => {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const targetCase = cases.find((c) => c.id === data.caseId);
    const nextNumber =
      data.number ?? `INV-2026-${String(invoices.length + 45).padStart(4, '0')}`;

    const newInvoice: InvoiceItem = {
      id: `inv-${Date.now()}`,
      number: nextNumber,
      caseId: data.caseId,
      caseTitle: targetCase?.title ? `Справа № ${targetCase.caseNumber}` : 'Юридична справа',
      clientId: targetCase?.clientId ?? 'client-kovalenko',
      clientName: data.clientName,
      amount: data.amount,
      date: dateStr,
      dueDate: data.dueDate ?? '2026-11-20',
      status: data.status ?? 'Виставлено',
      serviceTitle: data.serviceTitle,
      paymentLink: 'https://pay.example.com/inv-new',
      iban: data.iban ?? 'UA683052990000026001234567890',
    };

    setInvoices((prev) => [newInvoice, ...prev]);

    // update case invoices count
    setCases((prev) =>
      prev.map((c) =>
        c.id === data.caseId ? { ...c, invoicesCount: c.invoicesCount + 1 } : c
      )
    );

    addTimelineEvent({
      title: `Виставлено рахунок № ${newInvoice.number}`,
      description: `${newInvoice.serviceTitle} — ${newInvoice.amount.toLocaleString()} грн (Клієнт: ${newInvoice.clientName}).`,
      type: 'invoice',
      caseId: data.caseId,
      clientId: targetCase?.clientId,
    });
  };

  const updateInvoice = (invoiceId: string, updated: Partial<InvoiceItem>) => {
    setInvoices((prev) =>
      prev.map((inv) => (inv.id === invoiceId ? { ...inv, ...updated } : inv))
    );
  };

  const markInvoicePaid = (invoiceId: string) => {
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId ? { ...inv, status: 'Сплачено' as const } : inv
      )
    );

    const targetInvoice = invoices.find((inv) => inv.id === invoiceId);
    addTimelineEvent({
      title: `Підтверджено оплату рахунку ${targetInvoice?.number ?? ''}`,
      description: `Сума: ${targetInvoice?.amount.toLocaleString()} грн (${targetInvoice?.clientName ?? ''}).`,
      type: 'invoice',
      caseId: targetInvoice?.caseId,
      clientId: targetInvoice?.clientId,
    });
  };

  const cancelInvoice = (invoiceId: string) => {
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId ? { ...inv, status: 'Скасовано' as const } : inv
      )
    );

    const targetInvoice = invoices.find((inv) => inv.id === invoiceId);
    addTimelineEvent({
      title: `Скасовано рахунок ${targetInvoice?.number ?? ''}`,
      description: `Рахунок переведено у статус «Скасовано».`,
      type: 'invoice',
      caseId: targetInvoice?.caseId,
      clientId: targetInvoice?.clientId,
    });
  };

  const sendMessage = (clientId: string, text: string, senderRole: 'lawyer' | 'client') => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newMsg = {
      id: `m-${Date.now()}`,
      senderRole,
      senderName: senderRole === 'lawyer' ? 'Адвокат' : 'Клієнт',
      text,
      timestamp: timeStr,
      isRead: false,
    };

    setClients((prev) =>
      prev.map((cl) =>
        cl.id === clientId
          ? {
              ...cl,
              lastMessage: text,
              lastMessageTime: timeStr,
              unreadCount: senderRole === 'lawyer' ? cl.unreadCount : cl.unreadCount + 1,
              messages: [...cl.messages, newMsg],
            }
          : cl
      )
    );

    addTimelineEvent({
      title: senderRole === 'lawyer' ? 'Адвокат надіслав повідомлення' : 'Клієнт надіслав повідомлення',
      description: text,
      type: 'message',
      clientId,
    });
  };

  const addClient = (newClient: {
    name: string;
    phone: string;
    email: string;
    activeCaseNumber?: string;
  }) => {
    const client: ClientContact = {
      id: `client-${Date.now()}`,
      name: newClient.name,
      phone: newClient.phone,
      email: newClient.email,
      activeCaseNumber: newClient.activeCaseNumber ?? '',
      unreadCount: 0,
      lastMessage: '',
      lastMessageTime: '',
      messages: [],
    };
    setClients((prev) => [client, ...prev]);

    addTimelineEvent({
      title: 'Додано нового клієнта',
      description: `Зареєстровано клієнта: ${client.name}.`,
      type: 'system',
      lawyerOnly: true,
      clientId: client.id,
    });
  };

  const addService = (newSrv: Omit<ServiceItem, 'id'>) => {
    const item: ServiceItem = {
      id: `srv-${Date.now()}`,
      ...newSrv,
    };
    setServices((prev) => [item, ...prev]);

    addTimelineEvent({
      title: 'Оновлено каталог послуг',
      description: `Додано нову послугу: «${item.title}» (${item.price.toLocaleString()} грн).`,
      type: 'system',
      lawyerOnly: true,
    });
  };

  const updateService = (id: string, updated: Partial<ServiceItem>) => {
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updated } : s))
    );
  };

  return (
    <AppDataContext.Provider
      value={{
        cases,
        timeline,
        invoices,
        services,
        clients,
        updateCasePublicState,
        updateInternalNotes,
        addNoteToCase,
        updateNoteInCase,
        addCase,
        updateCase,
        addHearingToCase,
        updateHearingInCase,
        proposeTask,
        approveTask,
        updateTaskInCase,
        createInvoice,
        updateInvoice,
        markInvoicePaid,
        cancelInvoice,
        sendMessage,
        addClient,
        addService,
        updateService,
      }}>
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return context;
}
