import { ProfilePage } from "@/features/profile/ProfilePage";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProfilePage id={id} />;
}
