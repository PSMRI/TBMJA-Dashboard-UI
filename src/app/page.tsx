import { redirect } from "next/navigation";
import { ClientRedirect } from "@/components/layout/ClientRedirect";

export default function Home() {
  // A server redirect needs a server; the static export (NEXT_OUTPUT=export) redirects in the browser instead.
  if (process.env.NEXT_OUTPUT !== "export") redirect("/login");
  return <ClientRedirect to="/login" />;
}
