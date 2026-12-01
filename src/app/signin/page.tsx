import { Suspense } from "react";
import { SignIn } from "@/components/app/signin";
export const metadata = { title: "Sign in · SupportPilot AI demo" };
export default function Page() { return <Suspense fallback={null}><SignIn /></Suspense>; }
