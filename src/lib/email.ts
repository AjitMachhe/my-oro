import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY || "");
const FROM = process.env.RESEND_FROM || "My Oro <onboarding@resend.dev>";

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  if (!process.env.RESEND_API_KEY) {
    console.warn("[email] RESEND_API_KEY missing — skipping send to", to);
    return { skipped: true };
  }
  try {
    const res = await resend.emails.send({ from: FROM, to, subject, html });
    return res;
  } catch (e) {
    console.error("[email] failed:", e);
    return { error: String(e) };
  }
}

export function depositApprovedHtml(amount: number, name: string) {
  return `
    <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc">
      <div style="background:#fff;border-radius:16px;padding:24px;border:1px solid #e2e8f0">
        <h2 style="color:#4f46e5;margin:0 0 8px">My Oro</h2>
        <p style="color:#64748b;font-size:13px;margin:0 0 20px">Deposit approved</p>
        <p style="font-size:15px;color:#0f172a">Hi ${name || "there"},</p>
        <p style="font-size:15px;color:#334155">
          Your deposit of <b>${amount.toFixed(2)} USDT</b> has been approved.
          It will be added to the trading pool on Monday (IST).
        </p>
        <p style="font-size:13px;color:#64748b;margin-top:24px">
          Trading involves significant risk. My Oro is not responsible for any trading losses.
        </p>
      </div>
    </div>
  `;
}

export function withdrawalPaidHtml(amount: number, txHash: string, name: string) {
  return `
    <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc">
      <div style="background:#fff;border-radius:16px;padding:24px;border:1px solid #e2e8f0">
        <h2 style="color:#4f46e5;margin:0 0 8px">My Oro</h2>
        <p style="color:#64748b;font-size:13px;margin:0 0 20px">Withdrawal paid</p>
        <p style="font-size:15px;color:#0f172a">Hi ${name || "there"},</p>
        <p style="font-size:15px;color:#334155">
          Your withdrawal of <b>${amount.toFixed(2)} USDT</b> has been sent (BEP20).
        </p>
        ${
          txHash
            ? `<p style="font-size:13px;color:#334155;background:#f1f5f9;padding:10px;border-radius:8px;font-family:monospace;word-break:break-all">${txHash}</p>`
            : ""
        }
        <p style="font-size:13px;color:#64748b;margin-top:24px">
          Trading involves significant risk. My Oro is not responsible for any trading losses.
        </p>
      </div>
    </div>
  `;
}

export function profitCreditedHtml(
  profit: number,
  newBalance: number,
  name: string
) {
  const positive = profit > 0;
  return `
    <div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc">
      <div style="background:#fff;border-radius:16px;padding:24px;border:1px solid #e2e8f0">
        <h2 style="color:#4f46e5;margin:0 0 8px">My Oro</h2>
        <p style="color:#64748b;font-size:13px;margin:0 0 20px">Weekly cycle settled</p>
        <p style="font-size:15px;color:#0f172a">Hi ${name || "there"},</p>
        <p style="font-size:15px;color:#334155">
          This week's trading cycle has settled.
          Your profit share: <b style="color:${positive ? "#16a34a" : "#dc2626"}">${
    positive ? "+" : ""
  }${profit.toFixed(2)} USDT</b>.
        </p>
        <p style="font-size:15px;color:#334155">
          New balance: <b>${newBalance.toFixed(2)} USDT</b>.
        </p>
        <p style="font-size:13px;color:#64748b;margin-top:24px">
          Trading involves significant risk. My Oro is not responsible for any trading losses.
        </p>
      </div>
    </div>
  `;
}