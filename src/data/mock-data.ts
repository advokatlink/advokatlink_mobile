export interface TimelineEvent {
  id: string;
  date: string; // YYYY-MM-DD
  time: string;
  createdAtIso?: string;
  title: string;
  description: string;
  type: "case" | "hearing" | "invoice" | "task" | "note" | "message" | "system";
  lawyerOnly?: boolean;
  caseId?: string;
  clientId?: string;
  entityId?: string;
}

export interface HearingItem {
  id: string;
  hearingType?: string; // наприклад, "Підготовче засідання", "Розгляд по суті", "Апеляційний розгляд", "Судові дебати"
  date: string;
  time: string; // або діапазон, наприклад "10:00 - 11:30"
  court: string;
  room: string;
  address?: string; // адреса суду
  videoConferenceUrl?: string; // посилання на ВКЗ (не відображається на картці списку)
  format: "Очно" | "В режимі ВКЗ";
  judge?: string; // ПІБ головуючого або склад колегії
  status: "Заплановано" | "Відбулося" | "Перенесено" | "Скасовано";
}

export type TaskStatus =
  | "Чернетка"
  | "На розгляді"
  | "Активна"
  | "Виконано"
  | "Відхилена";

export interface TaskItem {
  id: string;
  title: string;
  dueDate: string;
  createdAtIso?: string;
  status: TaskStatus;
  isInternal: boolean; // true = внутрішня адвоката, false = видима клієнту
  proposedByClient?: boolean;
}

export type InvoiceStatus =
  | "Виставлено"
  | "Сплачено"
  | "Частково сплачено"
  | "Прострочено"
  | "Скасовано";

export interface InvoiceItem {
  id: string;
  number: string;
  caseId: string;
  caseTitle: string;
  clientId: string;
  clientName: string;
  amount: number;
  paidAmount?: number;
  date: string;
  dueDate: string;
  status: InvoiceStatus;
  serviceTitle: string;
  paymentLink?: string;
  iban?: string;
}

export const DEFAULT_SERVICE_CATEGORIES: string[] = [
  "Судовий процес",
  "Консультації",
  "Документи",
  "Слідчі дії",
];

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  price: number;
  priceNote?: string;
}

export interface CaseNote {
  id: string;
  text: string;
  createdAt: string;
  updatedAtIso?: string;
}

export interface CaseDocument {
  id: string;
  title: string;
  type: string;
  dateAdded: string;
  driveUrl: string;
}

export type CaseStatus = "Відкрита" | "Закрита";

export interface CaseClientSummary {
  id: string;
  name: string;
  phone: string;
  email: string;
  avatarColorIndex?: number;
  privateLabel?: string;
}

export interface CaseStateHistoryEntry {
  id: string;
  text: string;
  createdAt: string;
  createdAtIso: string;
  updatedAt?: string;
  updatedAtIso?: string;
}

export interface CaseItem {
  id: string;
  caseNumber: string; // e.g. "757/12842/26"
  title: string;
  caseType: "Цивільна" | "Господарська" | "Кримінальна" | "Адміністративна";
  clientId: string;
  clientIds: string[];
  clients: CaseClientSummary[];
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  googleDriveFolderUrl: string;
  currentPublicState: string;
  stateUpdatedAt: string;
  stateUpdatedAtIso?: string;
  stateHistory?: CaseStateHistoryEntry[];
  internalNotes: string;
  notes: CaseNote[];
  hearings: HearingItem[];
  tasks: TaskItem[];
  linkedServices: string[];
  documents: CaseDocument[];
  invoicesCount: number;
  status: CaseStatus;
}

export interface ChatMessage {
  id: string;
  senderRole: "lawyer" | "client";
  senderName: string;
  senderAvatarColorIndex?: number;
  text: string;
  timestamp: string;
  createdAtIso?: string;
  editedAt?: string;
  editedAtIso?: string;
  isRead: boolean;
}

export interface ClientContact {
  id: string;
  name: string;
  phone: string;
  email: string;
  avatarColorIndex?: number;
  privateLabel?: string;
  isAccessRestricted?: boolean;
  activeCaseNumber: string;
  closedCasesCount?: number;
  unreadCount: number;
  lastMessage: string;
  lastMessageTime: string;
  messages: ChatMessage[];
}

export const INITIAL_TIMELINE_EVENTS: TimelineEvent[] = [
  {
    id: "evt-1",
    date: "2026-11-02",
    time: "14:15",
    title: "Оновлено публічний стан справи № 757/12842/26",
    description:
      "Отримано ухвалу суду про відкриття провадження, підготовлено та подано відзив на позовну заяву.",
    type: "case",
    caseId: "case-1",
    clientId: "client-kovalenko",
  },
  {
    id: "evt-t1",
    date: "2026-11-02",
    time: "13:10",
    title: "Подати клопотання про витребування оригіналів актів",
    description: "Підготувати пакет документів для подання через Електронний суд.",
    type: "task",
    caseId: "case-2",
    clientId: "client-melnyk",
  },
  {
    id: "evt-2",
    date: "2026-11-02",
    time: "11:40",
    title: "Виставлено рахунок № СФ-0042",
    description:
      "Підготовка процесуальних документів та представництво в суді першої інстанції (15 000 грн).",
    type: "invoice",
    caseId: "case-1",
    clientId: "client-kovalenko",
  },
  {
    id: "evt-3",
    date: "2026-11-01",
    time: "16:00",
    title: "Призначено судове засідання",
    description:
      "Печерський районний суд м. Києва, зал 14 на 15 листопада 2026 р. о 14:30 (Очно).",
    type: "hearing",
    caseId: "case-1",
    clientId: "client-kovalenko",
  },
  {
    id: "evt-t2",
    date: "2026-11-01",
    time: "12:30",
    title: "Подати клопотання про залучення свідка",
    description: "Узгодити контактні дані та явку свідка на наступне засідання.",
    type: "task",
    caseId: "case-1",
    clientId: "client-kovalenko",
  },
  {
    id: "evt-4",
    date: "2026-10-30",
    time: "18:20",
    title: "Підготувати тези виступу до судових дебатів",
    description:
      "Звірено докази згідно з матеріалами судової практики ВСУ у справі № 910/4412/25.",
    type: "task",
    lawyerOnly: true,
    caseId: "case-1",
    clientId: "client-kovalenko",
  },
  {
    id: "evt-t3",
    date: "2026-10-29",
    time: "15:45",
    title: "Надіслати клієнту проєкт мирової угоди",
    description: "Підготовлено фінальну редакцію умов реструктуризації заборгованості.",
    type: "task",
    caseId: "case-2",
    clientId: "client-melnyk",
  },
  {
    id: "evt-5",
    date: "2026-10-28",
    time: "12:05",
    title: "Завантажено матеріали справи в Google Drive",
    description:
      "Додано скан-копії довіреності, договору про правову допомогу та позовної заяви.",
    type: "case",
    caseId: "case-1",
    clientId: "client-kovalenko",
  },
  {
    id: "evt-6",
    date: "2026-10-25",
    time: "10:00",
    title: "Відкрито провадження за договором про правову допомогу",
    description:
      "Реєстрація клієнта та створення картки справи № 757/12842/26.",
    type: "system",
    caseId: "case-1",
    clientId: "client-kovalenko",
  },
];

export const INITIAL_SERVICES: ServiceItem[] = [
  {
    id: "srv-1",
    title: "Комплексне представництво в суді першої інстанції",
    description:
      "Вивчення матеріалів, підготовка позовної заяви/відзиву, збір доказів, участь у засіданнях.",
    category: "Судовий процес",
    subcategory: "Перша інстанція",
    price: 15000,
    priceNote: "орієнтовна вартість",
  },
  {
    id: "srv-2",
    title: "Участь у судовому засіданні (1 суднодень)",
    description: "Представництво інтересів клієнта очно або у форматі ВКЗ.",
    category: "Судовий процес",
    subcategory: "Перша інстанція",
    price: 3500,
    priceNote: "за засідання",
  },
  {
    id: "srv-3",
    title: "Складання адвокатського запиту",
    description:
      "Формування офіційного запиту до органів держвлади чи юросіб зі строком відповіді до 5 днів.",
    category: "Документи",
    subcategory: "Запити та звернення",
    price: 2000,
  },
  {
    id: "srv-4",
    title: "Підготовка апеляційної / касаційної скарги",
    description:
      "Правовий аналіз рішення суду, виявлення порушень норм матеріального/процесуального права.",
    category: "Судовий процес",
    subcategory: "Апеляція та касація",
    price: 12000,
    priceNote: "залежить від обсягу",
  },
  {
    id: "srv-5",
    title: "Усна правова консультація",
    description:
      "Аналіз ситуації клієнта, розробка покрокової стратегії захисту прав (до 60 хв).",
    category: "Консультації",
    subcategory: "Правовий аналіз",
    price: 1500,
    priceNote: "за годину",
  },
  {
    id: "srv-6",
    title: "Підготовка позовної заяви / відзиву",
    description:
      "Складання процесуального документа з обґрунтуванням правової позиції та підбором судової практики.",
    category: "Документи",
    subcategory: "Процесуальні документи",
    price: 5000,
    priceNote: "орієнтовна вартість",
  },
  {
    id: "srv-7",
    title: "Супровід під час допиту або обшуку",
    description:
      "Терміновий виїзд адвоката та захист прав клієнта під час проведення слідчих дій.",
    category: "Слідчі дії",
    subcategory: "Невідкладні дії",
    price: 6000,
  },
];

export const INITIAL_INVOICES: InvoiceItem[] = [
  {
    id: "inv-1",
    number: "INV-2026-0042",
    caseId: "case-1",
    caseTitle: "Справа № 757/12842/26",
    clientId: "client-kovalenko",
    clientName: "Олександр Коваленко",
    amount: 15000,
    date: "2026-11-02",
    dueDate: "2026-11-10",
    status: "Виставлено",
    serviceTitle: "Комплексне представництво в суді першої інстанції",
    paymentLink: "https://pay.example.com/inv-0042",
    iban: "UA683052990000026001234567890",
  },
  {
    id: "inv-2",
    number: "INV-2026-0038",
    caseId: "case-1",
    caseTitle: "Справа № 757/12842/26",
    clientId: "client-kovalenko",
    clientName: "Олександр Коваленко",
    amount: 2000,
    date: "2026-10-26",
    dueDate: "2026-10-29",
    status: "Сплачено",
    serviceTitle: "Складання адвокатського запиту",
    iban: "UA683052990000026001234567890",
  },
  {
    id: "inv-3",
    number: "INV-2026-0035",
    caseId: "case-2",
    caseTitle: "Справа № 910/3421/26",
    clientId: "client-melnyk",
    clientName: "ТОВ «АгроТрейд» (Мельник І.В.)",
    amount: 25000,
    date: "2026-10-15",
    dueDate: "2026-10-25",
    status: "Сплачено",
    serviceTitle: "Господарський спір: договірне право",
    iban: "UA683052990000026001234567890",
  },
];

export const INITIAL_CASES: CaseItem[] = [
  {
    id: "case-1",
    caseNumber: "757/12842/26",
    title: "Стягнення заборгованості за договором поставки",
    caseType: "Цивільна",
    clientId: "client-kovalenko",
    clientIds: ["client-kovalenko"],
    clients: [
      {
        id: "client-kovalenko",
        name: "Олександр Коваленко",
        phone: "+380679876543",
        email: "o.kovalenko@example.com",
        avatarColorIndex: 1,
      },
    ],
    clientName: "Олександр Коваленко",
    clientPhone: "+380679876543",
    clientEmail: "o.kovalenko@example.com",
    googleDriveFolderUrl:
      "https://drive.google.com/drive/folders/1aBcDeFgHiJkLmNoPqRsTuVwXyZ",
    currentPublicState:
      "Отримано ухвалу суду про відкриття провадження, підготовлено та подано відзив на позовну заяву.",
    stateUpdatedAt: "2026-11-02 14:15",
    internalNotes:
      "Звернути особливу увагу на строки позовної давності по першій накладній від 12.03.2023. Подати клопотання про витребування банківських виписок.",
    notes: [
      {
        id: "note-1",
        text: "Звернути особливу увагу на строки позовної давності по першій накладній від 12.03.2023.",
        createdAt: "2026-10-30 18:20",
      },
      {
        id: "note-2",
        text: "Подати клопотання про витребування банківських виписок за березень-квітень 2023.",
        createdAt: "2026-11-01 11:00",
      },
    ],
    hearings: [
      {
        id: "h-1",
        hearingType: "Розгляд справи по суті",
        date: "2026-11-15",
        time: "14:30 - 15:30",
        court: "Печерський районний суд м. Києва",
        address: "м. Київ, вул. Володимирська, 15",
        room: "Зал 14",
        format: "Очно",
        judge: "Суддя Вовк С.В.",
        status: "Заплановано",
      },
      {
        id: "h-2",
        hearingType: "Підготовче засідання",
        date: "2026-10-20",
        time: "11:00 - 11:45",
        court: "Печерський районний суд м. Києва",
        address: "м. Київ, вул. Володимирська, 15",
        room: "Зал 10",
        videoConferenceUrl: "https://vkz.court.gov.ua/hearing/pech-12842",
        format: "В режимі ВКЗ",
        judge: "Суддя Вовк С.В.",
        status: "Відбулося",
      },
    ],
    tasks: [
      {
        id: "t-1",
        title: "Подати клопотання про залучення свідка",
        dueDate: "2026-11-10",
        status: "Активна",
        isInternal: false,
      },
      {
        id: "t-2",
        title: "Узгодити з клієнтом фінальний розрахунок пені",
        dueDate: "2026-11-08",
        status: "Активна",
        isInternal: false,
        proposedByClient: true,
      },
      {
        id: "t-3",
        title: "Підготувати тези виступу до судових дебатів",
        dueDate: "2026-11-14",
        status: "Активна",
        isInternal: true, // internal to lawyer
      },
    ],
    linkedServices: [
      "Комплексне представництво в суді першої інстанції",
      "Складання адвокатського запиту",
    ],
    documents: [
      {
        id: "doc-1",
        title: "Позовна заява з додатками.pdf",
        type: "Позов",
        dateAdded: "2026-10-18",
        driveUrl: "https://drive.google.com/open?id=doc1",
      },
      {
        id: "doc-2",
        title: "Ухвала про відкриття провадження.pdf",
        type: "Судове рішення",
        dateAdded: "2026-10-25",
        driveUrl: "https://drive.google.com/open?id=doc2",
      },
      {
        id: "doc-3",
        title: "Відзив на позовну заяву.pdf",
        type: "Процесуальний документ",
        dateAdded: "2026-11-01",
        driveUrl: "https://drive.google.com/open?id=doc3",
      },
    ],
    invoicesCount: 2,
    status: "Відкрита",
  },
  {
    id: "case-2",
    caseNumber: "910/3421/26",
    title: "Визнання недійсним договору оренди нерухомого майна",
    caseType: "Господарська",
    clientId: "client-melnyk",
    clientIds: ["client-melnyk"],
    clients: [
      {
        id: "client-melnyk",
        name: "ТОВ «АгроТрейд» (Мельник І.В.)",
        phone: "+380503332211",
        email: "melnyk@agrotrade.ua",
        avatarColorIndex: 7,
      },
    ],
    clientName: "ТОВ «АгроТрейд» (Мельник І.В.)",
    clientPhone: "+380503332211",
    clientEmail: "melnyk@agrotrade.ua",
    googleDriveFolderUrl:
      "https://drive.google.com/drive/folders/2bCdEfGhIjKlMnOpQrStUvWxYz",
    currentPublicState:
      "Справу призначено до розгляду по суті в Господарському суді м. Києва.",
    stateUpdatedAt: "2026-10-29 17:00",
    internalNotes:
      "Провести звірку оригіналів актів приймання-передачі об’єкта оренди.",
    notes: [
      {
        id: "note-3",
        text: "Провести звірку оригіналів актів приймання-передачі об’єкта оренди.",
        createdAt: "2026-10-29 17:05",
      },
    ],
    hearings: [
      {
        id: "h-3",
        hearingType: "Підготовче засідання",
        date: "2026-11-20",
        time: "10:00 - 11:00",
        court: "Господарський суд міста Києва",
        address: "м. Київ, вул. Богдана Хмельницького, 44-Б",
        room: "Зал 204",
        videoConferenceUrl: "https://vkz.court.gov.ua/hearing/kiev-3421",
        format: "В режимі ВКЗ",
        judge: "Суддя Смирнова О.М.",
        status: "Заплановано",
      },
    ],
    tasks: [
      {
        id: "t-4",
        title: "Сплатити судовий збір за розгляд заяви про забезпечення",
        dueDate: "2026-11-05",
        status: "Виконано",
        isInternal: false,
      },
      {
        id: "t-5",
        title: "Подати клопотання про витребування оригіналів актів",
        dueDate: "2026-11-12",
        status: "Активна",
        isInternal: false,
      },
      {
        id: "t-6",
        title: "Надіслати клієнту проєкт мирової угоди",
        dueDate: "2026-11-15",
        status: "Активна",
        isInternal: false,
      },
    ],
    linkedServices: ["Господарський спір: договірне право"],
    documents: [
      {
        id: "doc-4",
        title: "Договір оренди комерційного приміщення.pdf",
        type: "Договір",
        dateAdded: "2026-10-12",
        driveUrl: "https://drive.google.com/open?id=doc4",
      },
    ],
    invoicesCount: 1,
    status: "Відкрита",
  },
  {
    id: "case-3",
    caseNumber: "761/5104/25",
    title: "Оскарження податкового повідомлення-рішення",
    caseType: "Адміністративна",
    clientId: "client-kovalenko",
    clientIds: ["client-kovalenko"],
    clients: [
      {
        id: "client-kovalenko",
        name: "Олександр Коваленко",
        phone: "+380679876543",
        email: "o.kovalenko@example.com",
        avatarColorIndex: 1,
      },
    ],
    clientName: "Олександр Коваленко",
    clientPhone: "+380679876543",
    clientEmail: "o.kovalenko@example.com",
    googleDriveFolderUrl: "",
    currentPublicState:
      "Рішення суду набрало законної сили, позовні вимоги задоволено повністю.",
    stateUpdatedAt: "2026-09-14 11:30",
    internalNotes: "Справу успішно завершено та передано в архів.",
    notes: [],
    hearings: [],
    tasks: [],
    linkedServices: ["Адміністративне судочинство"],
    documents: [],
    invoicesCount: 0,
    status: "Закрита",
  },
];

export const INITIAL_CLIENTS: ClientContact[] = [
  {
    id: "client-kovalenko",
    name: "Олександр Коваленко",
    phone: "+380679876543",
    email: "o.kovalenko@example.com",
    avatarColorIndex: 1,
    activeCaseNumber: "757/12842/26",
    unreadCount: 1,
    lastMessage:
      "Доброго дня! Чи вдалося отримати відповідь на адвокатський запит?",
    lastMessageTime: "14:20",
    messages: [
      {
        id: "m-1",
        senderRole: "client",
        senderName: "Олександр Коваленко",
        text: "Доброго дня! Надіслав на пошту підписані акти.",
        timestamp: "10:15",
        isRead: true,
      },
      {
        id: "m-2",
        senderRole: "lawyer",
        senderName: "Адвокат",
        text: "Вітаю, Олександре! Отримав, матеріали вже додано до папки справи в Google Drive.",
        timestamp: "10:45",
        isRead: true,
      },
      {
        id: "m-3",
        senderRole: "client",
        senderName: "Олександр Коваленко",
        text: "Доброго дня! Чи вдалося отримати відповідь на адвокатський запит?",
        timestamp: "14:20",
        isRead: false,
      },
    ],
  },
  {
    id: "client-melnyk",
    name: "ТОВ «АгроТрейд» (Мельник І.В.)",
    phone: "+380503332211",
    email: "melnyk@agrotrade.ua",
    avatarColorIndex: 7,
    activeCaseNumber: "910/3421/26",
    unreadCount: 0,
    lastMessage: "Дякую, рахунок сплатили, платіжку завантажили.",
    lastMessageTime: "Вчора",
    messages: [
      {
        id: "m-4",
        senderRole: "lawyer",
        senderName: "Адвокат",
        text: "Надіслав рахунок за супровід господарської справи.",
        timestamp: "Вчора 11:00",
        isRead: true,
      },
      {
        id: "m-5",
        senderRole: "client",
        senderName: "Мельник І.В.",
        text: "Дякую, рахунок сплатили, платіжку завантажили.",
        timestamp: "Вчора 15:30",
        isRead: true,
      },
    ],
  },
];
