import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flame,
  House,
  List,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Receipt,
  Scroll,
  Search,
  Send,
  Settings,
  SquareCheck,
  Trash2,
  User,
  X,
} from "lucide-react-native";

export interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export function HomeIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <House size={size} color={color} strokeWidth={strokeWidth} />;
}

export function ClockIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Clock size={size} color={color} strokeWidth={strokeWidth} />;
}

export function ChatIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <MessageCircle size={size} color={color} strokeWidth={strokeWidth} />;
}

export function BriefcaseIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Briefcase size={size} color={color} strokeWidth={strokeWidth} />;
}

export function ScrollIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Scroll size={size} color={color} strokeWidth={strokeWidth} />;
}

export function ReceiptIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Receipt size={size} color={color} strokeWidth={strokeWidth} />;
}

export function CatalogIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <List size={size} color={color} strokeWidth={strokeWidth} />;
}

export function FileTextIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <FileText size={size} color={color} strokeWidth={strokeWidth} />;
}

export function CalendarIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Calendar size={size} color={color} strokeWidth={strokeWidth} />;
}

export function CheckSquareIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <SquareCheck size={size} color={color} strokeWidth={strokeWidth} />;
}

export function CheckIcon({ size = 18, color = "currentColor", strokeWidth = 2 }: IconProps) {
  return <Check size={size} color={color} strokeWidth={strokeWidth} />;
}

export function UserIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <User size={size} color={color} strokeWidth={strokeWidth} />;
}

export function PlusIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Plus size={size} color={color} strokeWidth={strokeWidth} />;
}

export function LockIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Lock size={size} color={color} strokeWidth={strokeWidth} />;
}

export function ExternalLinkIcon({ size = 16, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <ExternalLink size={size} color={color} strokeWidth={strokeWidth} />;
}

export function EditIcon({ size = 16, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Pencil size={size} color={color} strokeWidth={strokeWidth} />;
}

export function PhoneIcon({ size = 16, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Phone size={size} color={color} strokeWidth={strokeWidth} />;
}

export function MailIcon({ size = 16, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Mail size={size} color={color} strokeWidth={strokeWidth} />;
}

export function ArrowLeftIcon({ size = 22, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <ArrowLeft size={size} color={color} strokeWidth={strokeWidth} />;
}

export function SettingsIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Settings size={size} color={color} strokeWidth={strokeWidth} />;
}

export function LogoutIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <LogOut size={size} color={color} strokeWidth={strokeWidth} />;
}

export function SearchIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Search size={size} color={color} strokeWidth={strokeWidth} />;
}

export function ChevronDownIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <ChevronDown size={size} color={color} strokeWidth={strokeWidth} />;
}

export function ChevronUpIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <ChevronUp size={size} color={color} strokeWidth={strokeWidth} />;
}

export function XIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <X size={size} color={color} strokeWidth={strokeWidth} />;
}

export function MoreHorizontalIcon({ size = 20, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <MoreHorizontal size={size} color={color} strokeWidth={strokeWidth} />;
}

export function FlameIcon({ size = 16, color = "#D9730D", strokeWidth = 1.75 }: IconProps) {
  return <Flame size={size} color={color} strokeWidth={strokeWidth} />;
}

export function EyeIcon({ size = 18, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Eye size={size} color={color} strokeWidth={strokeWidth} />;
}

export function EyeOffIcon({ size = 18, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <EyeOff size={size} color={color} strokeWidth={strokeWidth} />;
}

export function TrashIcon({ size = 16, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Trash2 size={size} color={color} strokeWidth={strokeWidth} />;
}

export function SendIcon({ size = 18, color = "currentColor", strokeWidth = 1.75 }: IconProps) {
  return <Send size={size} color={color} strokeWidth={strokeWidth} />;
}
