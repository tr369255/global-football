import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import PredictAdmin from "@/components/predict/PredictAdmin";

export const instant = false;

export default async function AdminGamePage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (!session.staffRole) redirect("/system");
  return <PredictAdmin />;
}
