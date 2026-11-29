import { getCurrentUser } from "@/actions/auth";
import { getWhatsAppLeadsAction } from "@/actions/jobs";
import { getSupportChatSessionsAction } from "@/actions/chat";
import { EmployerProfileCompletionStatus } from "@/components/jobsewa/employers/employer-profile-status";
import { StatsCards } from "@/components/jobsewa/employers/employer-stats";
import { LiveChatInbox } from "@/components/jobsewa/employers/live-chat-inbox";
import { WhatsAppIcon } from "@/components/jobsewa/icons/whatsapp";
import { Phone, Clock, Briefcase, User } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { jobRedirect } from "@/lib/jobsewa/routes-server";
import { JobLink as Link } from "@/components/jobsewa/portal-link";

const EmployerDashboard = async () => {
  const user = await getCurrentUser();

  if (!user) return await jobRedirect("/jobs/login");

  const isAdmin = Boolean(user.isSupportAdmin);
  const [whatsappLeads, chatSessions] = isAdmin
    ? await Promise.all([
        getWhatsAppLeadsAction(25),
        getSupportChatSessionsAction(25),
      ])
    : [[], []];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground">
          Hello, <span className="capitalize">{user?.name.toLowerCase()}</span>
        </h1>
        <p className="text-muted-foreground">
          {isAdmin
            ? "Here is your daily activities, applications, and WhatsApp inquiries"
            : "Manage your posted jobs, applicants, and hiring pipeline"}
        </p>
      </div>

      {/* Stats Cards */}
      <StatsCards />

      <EmployerProfileCompletionStatus />

      {isAdmin && (
        <>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Admin Team Numbers &amp; Push Alerts
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Add team member phones/emails and enable browser push alerts in
                your Support Admin Panel.
              </p>
            </div>
            <Link
              href="/jobs/support-inbox"
              className="inline-flex items-center justify-center rounded-xl bg-[#075E54] hover:bg-[#064d45] text-white px-4 py-2 text-xs sm:text-sm font-bold shrink-0"
            >
              Open Support Admin Panel
            </Link>
          </div>

          {chatSessions.length > 0 && (
            <LiveChatInbox initialSessions={chatSessions} />
          )}

          {/* Captured WhatsApp Direct Call Leads */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#25D366] text-white">
              <WhatsAppIcon className="h-5 w-5 fill-current" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                WhatsApp Direct Call Inquiries
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Saved caller names and phone numbers from Supabase (
                <code className="text-xs font-mono">whatsapp_leads</code>)
              </p>
            </div>
          </div>
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 w-fit">
            {whatsappLeads.length} Saved{" "}
            {whatsappLeads.length === 1 ? "Caller" : "Callers"}
          </span>
        </div>

        {whatsappLeads.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 py-8 px-4 text-center text-sm text-slate-500">
            No WhatsApp Direct Call inquiries recorded yet. When visitors click
            Direct Call or WhatsApp buttons, their name and phone number will
            appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Caller Name</th>
                  <th className="py-2.5 px-4">Phone Number</th>
                  <th className="py-2.5 px-4">Job / Source</th>
                  <th className="py-2.5 pl-4 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {whatsappLeads.map((lead) => {
                  const cleanDigits = lead.phoneNumber.replace(/\D/g, "");
                  const waNumber = cleanDigits.startsWith("977")
                    ? cleanDigits
                    : `977${cleanDigits}`;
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
                        <a
                          href={`https://wa.me/${waNumber}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-wa-bypass="true"
                          className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5 shrink-0" />
                          {lead.phoneNumber}
                        </a>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {lead.jobTitle ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                            <Briefcase className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            {lead.jobTitle}
                            {lead.companyName ? ` (${lead.companyName})` : ""}
                          </span>
                        ) : (
                          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            {lead.source.replace(/_/g, " ")}
                          </span>
                        )}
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
        </>
      )}
    </div>
  );
};
export default EmployerDashboard;
