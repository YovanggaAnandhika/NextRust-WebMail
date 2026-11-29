import {
  AlertOctagon,
  Clock,
  FileText,
  Inbox,
  Send,
  Star,
  Trash2,
} from "lucide-react";

export function FolderIcon({ slug, className }: { slug: string; className: string }) {
  switch (slug) {
    case "outbox":
      return <Clock className={className} strokeWidth={1.75} />;
    case "sent":
      return <Send className={className} strokeWidth={1.75} />;
    case "drafts":
      return <FileText className={className} strokeWidth={1.75} />;
    case "spam":
      return <AlertOctagon className={className} strokeWidth={1.75} />;
    case "trash":
      return <Trash2 className={className} strokeWidth={1.75} />;
    case "starred":
      return <Star className={className} strokeWidth={1.75} />;
    default:
      return <Inbox className={className} strokeWidth={1.75} />;
  }
}
