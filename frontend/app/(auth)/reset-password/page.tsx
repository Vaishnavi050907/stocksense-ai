import { AuthLayout } from "@/components/auth-layout";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <AuthLayout mode="reset" resetToken={token || ""} />;
}
