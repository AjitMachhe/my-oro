import { requireUser } from "@/lib/auth/role";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const res = await requireUser();
  if (!res) return null;
  const { user, profile } = res;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Profile</h1>

      <div className="rounded-2xl bg-white border border-slate-200 p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-slate-500 text-xs uppercase">Email</p>
            <p className="font-medium text-slate-900 mt-1">{user.email}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs uppercase">Referral code</p>
            <p className="font-mono font-bold text-indigo-600 mt-1">
              {profile?.referral_code || "—"}
            </p>
          </div>
        </div>
      </div>

      <ProfileForm
        fullName={profile?.full_name || ""}
        wallet={profile?.bep20_wallet || ""}
      />
    </div>
  );
}