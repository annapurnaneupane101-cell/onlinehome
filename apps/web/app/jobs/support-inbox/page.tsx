import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { jobRedirect } from "@/lib/jobsewa/routes-server";
import {
  Briefcase,
  Clock,
  Headset,
  MapPin,
  Phone,
  ShieldAlert,
  User,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { getCurrentUser } from "@/actions/auth";
import { getSupportChatSessionsAction } from "@/actions/chat";
import { getWhatsAppLeadsAction } from "@/actions/jobs";
import { getAdminNotificationStatusAction, getSupportAdminDirectoryAction } from "@/actions/notifications";
import { LiveChatInbox } from "@/components/jobsewa/employers/live-chat-inbox";
import { AdminAlertsPanel } from "@/components/jobsewa/support/admin-alerts-panel";
import { AdminTeamManager } from "@/components/jobsewa/support/admin-team-manager";
import { WhatsAppIcon } from "@/components/jobsewa/icons/whatsapp";
import { isSupportAdminUser } from "@/lib/jobsewa/support-admin";
import { JOBSEWA_OFFICE, toWhatsAppDigits } from "@/lib/jobsewa/support-config";

export const dynamic = "force-dynamic";

interface SupportInboxPageProps {
  searchParams?: Promise<{ session?: string }>;
}

export default async function SupportInboxPage({
  searchParams,
}: SupportInboxPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    return await jobRedirect("/jobs/login?redirect=/jobs/support-inbox");
  }

  if (!(await isSupportAdminUser(user))) {
    const profileHref =
      user.role === "employer"
        ? "/jobs/employer-dashboard/settings"
        : "/jobs/dashboard/settings";

    return (
      <div className="container mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-2xl border border-amber-200 bg-white p-6 sm:p-8 shadow-sm text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Admin Support Access Restricted
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            This live support inbox is restricted to Job Sewa admin numbers (
            <strong>{JOBSEWA_OFFICE.primaryPhone}</strong> and{" "}
            <strong>{JOBSEWA_OFFICE.partnerPhone}</strong>). Your current
            account has phone{" "}
            <strong>{user.phoneNumber || "not saved yet"}</strong>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href={profileHref}
              className="inline-flex items-center justify-center rounded-xl bg-[#0d3056] hover:bg-[#103b6b] text-white px-4 py-2.5 text-sm font-bold transition-colors"
            >
              Update Profile Phone
            </Link>
            <Link
              href="/jobs"
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-4 py-2.5 text-sm font-bold transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const parsedSessionId = resolvedParams.session
    ? Number.parseInt(resolvedParams.session, 10)
    : null;
  const initialSelectedId =
    parsedSessionId && Number.isInteger(parsedSessionId) && parsedSessionId > 0
      ? parsedSessionId
      : null;

  const [alertStatus, adminDirectory, whatsappLeads, chatSessions] =
    await Promise.all([
      getAdminNotificationStatusAction(),
      getSupportAdminDirectoryAction(),
      getWhatsAppLeadsAction(50),
      getSupportChatSessionsAction(20),
    ]);

  return (
    <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0d3056] to-[#075E54] text-white p-5 sm:p-6 shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-emerald-100">
            <Headset className="w-3.5 h-3.5" />
            <span>Job Sewa Support Admin Desk</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold">
            WhatsApp Leads &amp; Support Admin Panel
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-amber-300" />
              {JOBSEWA_OFFICE.address}
            </span>
            <span className="inline-flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-emerald-300" />
              Primary WhatsApp: {JOBSEWA_OFFICE.primaryPhone}
            </span>
          </p>
        </div>

        <a
          href={JOBSEWA_OFFICE.mapNavigateUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors shrink-0"
        >
          <MapPin className="w-4 h-4 text-amber-300" />
          <span>Navigate to Office</span>
        </a>
      </div>

      {/* Team Admins Directory (Add/Remove extra Admin WhatsApp Numbers & Emails) */}
      <AdminTeamManager initialAdmins={adminDirectory} />

      {/* Free Push & Email Alert Controls */}
      <AdminAlertsPanel
        vapidPublicKey={alertStatus.vapidPublicKey}
        smtpConfigured={alertStatus.smtpConfigured}
        initialSubscriptionCount={alertStatus.subscriptionCount}
        adminPhones={alertStatus.adminPhones}
        alertEmails={alertStatus.alertEmails}
      />

      {/* Captured WhatsApp Inquiries (Chat Now & Direct Call Leads) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#25D366] text-white">
              <WhatsAppIcon className="h-5 w-5 fill-current" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                WhatsApp Direct Call &amp; Chat Now Leads
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Saved caller contacts (Name, Phone &amp; Message) — zero chat
                history stored
              </p>
            </div>
          </div>
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 w-fit">
            {whatsappLeads.length} Saved{" "}
            {whatsappLeads.length === 1 ? "Lead" : "Leads"}
          </span>
        </div>

        {whatsappLeads.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 py-8 px-4 text-center text-sm text-slate-500">
            No WhatsApp Direct Call or Chat Now inquiries recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Caller Name</th>
                  <th className="py-2.5 px-4">Phone / WhatsApp</th>
                  <th className="py-2.5 px-4">Message / Job</th>
                  <th className="py-2.5 pl-4 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {whatsappLeads.map((lead) => {
                  const waDigits = toWhatsAppDigits(lead.phoneNumber);
                  return (
                    <tr
                      key={lead.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 pr-4 font-bold text-slate-900">
                        <span className="inline-flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {lead.name}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`tel:${lead.phoneNumber}`}
                            className="inline-flex items-center gap-1 font-semibold text-slate-800 hover:underline"
                          >
                            <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            {lead.phoneNumber}
                          </a>
                          <a
                            href={`https://wa.me/${waDigits}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-wa-bypass="true"
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2 py-0.5 text-[11px] font-bold"
                          >
                            <WhatsAppIcon className="w-3 h-3 fill-current" />
                            WhatsApp
                          </a>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs">
                        {lead.jobTitle ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                            <Briefcase className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            {lead.jobTitle}
                            {lead.companyName ? ` (${lead.companyName})` : ""}
                          </span>
                        ) : null}
                        {lead.message ? (
                          <p className="text-xs text-slate-700 line-clamp-2 mt-0.5">
                            {lead.message}
                          </p>
                        ) : !lead.jobTitle ? (
                          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            {lead.source.replace(/_/g, " ")}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3 pl-4 text-right text-xs text-slate-500 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {formatDistanceToNow(new Date(lead.createdAt), {
                            addSuffix: true,
                          })}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Legacy archived chat threads (only displayed if prior sessions exist) */}
      {chatSessions.length > 0 && (
        <LiveChatInbox
          initialSessions={chatSessions}
          initialSelectedId={initialSelectedId}
        />
      )}
    </div>
  );
}
