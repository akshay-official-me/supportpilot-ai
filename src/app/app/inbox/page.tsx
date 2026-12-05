import { Suspense } from "react";
import { InboxPage } from "@/components/app/inbox";
export const metadata = { title: "Inbox · SupportPilot AI demo" };
export default function Page() { return <Suspense fallback={<h1 className="sr-only">Inbox</h1>}><InboxPage /></Suspense>; }
