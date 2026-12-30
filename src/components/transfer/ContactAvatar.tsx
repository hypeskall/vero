import { Contact } from "@/types";
import { RevolutLogo } from "@/components/ui/RevolutLogo";

export function ContactAvatar({
  contact,
  className = "reference-contact-avatar",
}: {
  contact: Contact;
  className?: string;
}) {
  return (
    <span
      className={className}
      style={{ background: contact.avatarColor || "#36343e" }}
    >
      {contact.avatarUrl ? (
        <img src={contact.avatarUrl} alt="" />
      ) : (
        contact.initials
      )}
      <i>
        {contact.badgeUrl ? <img className="bank-emblem" alt="" src={contact.badgeUrl} /> : contact.badge === "Salt" ? (
          <span className="salt-badge">Salt</span>
        ) : contact.badge === "BCR" ? (
          <span className="bcr-badge">Š</span>
        ) : (
          <RevolutLogo variant="black" />
        )}
      </i>
    </span>
  );
}
