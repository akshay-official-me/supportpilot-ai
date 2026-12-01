import { Suspense } from "react";
import { InboxPage } from "@/components/app/inbox";
export const metadata = { title: "Inbox · SupportPilot AI demo" };
export default function Page() { return <Suspense fallback={null}><InboxPage /></Suspense>; }
