import {
  Activity,
  FilePlus2,
  FileText,
  FolderKanban,
  Gauge,
  GitCompareArrows,
  History,
  Inbox,
  LayoutDashboard,
  Lightbulb,
  ListChecks,
  MessageSquareQuote,
  Settings,
  ShieldAlert,
  UserCircle2,
} from 'lucide-react';

const ICON_MAP = {
  Activity,
  FilePlus2,
  FileText,
  FolderKanban,
  Gauge,
  GitCompareArrows,
  History,
  Inbox,
  LayoutDashboard,
  Lightbulb,
  ListChecks,
  MessageSquareQuote,
  Settings,
  ShieldAlert,
  UserCircle2,
};

/**
 * Renders a Lucide icon by name from the shared dashboard icon catalog.
 */
export function DashboardIcon({ name, className = 'h-4.5 w-4.5', ...props }) {
  const Icon = ICON_MAP[name] || LayoutDashboard;
  return <Icon className={className} aria-hidden="true" {...props} />;
}
