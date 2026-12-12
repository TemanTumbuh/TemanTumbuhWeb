import PublicProfile from "@/components/profile/PublicProfile";

export const metadata = {
  title: "Profil · Teman Tumbuh",
};

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PublicProfile userId={id} />;
}
