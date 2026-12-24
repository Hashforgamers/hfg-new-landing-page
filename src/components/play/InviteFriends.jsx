"use client";

import { UserPlus } from "lucide-react";
import { track } from "@/lib/analytics-client";
import { buttonClass } from "./ui";

/** Sends friends a link to book the same cafe: the phone's share sheet, or WhatsApp where there is none. */
export default function InviteFriends({ cafeName, when, path, className }) {
  async function invite() {
    const url = `${window.location.origin}${path}?utm_source=invite`;
    const text = `Come play with me at ${cafeName}${when ? `, ${when}` : ""}. Book your spot on Hash:`;
    track("Shared", { method: "invite", title: cafeName });
    if (navigator.share) {
      // Closing the share sheet rejects: nothing to report.
      await navigator.share({ title: `Play at ${cafeName}`, text, url }).catch(() => {});
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener,noreferrer");
  }
  return (
    <button type="button" onClick={invite} className={className || buttonClass({ variant: "subtle", className: "w-full" })}>
      <UserPlus className="h-4 w-4" aria-hidden /> Invite friends
    </button>
  );
}
