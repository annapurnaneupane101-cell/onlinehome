import Image from "next/image";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { jobRedirect } from "@/lib/jobsewa/routes-server";
import {
  Database,
  Server,
  HardDrive,
  CheckCircle2,
  ExternalLink,
  Briefcase,
  FileText,
  Layers,
  Activity,
  FileJson,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/jobsewa/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/jobsewa/ui/card";
import { getCurrentUser } from "@/actions/auth";
import EmployerSidebar from "@/components/jobsewa/employers/employer-sidebar";
import { getActiveSupabaseProjectRef, getActiveSupabaseUrl } from "@/lib/jobsewa/supabase";
import { getSupabaseDb } from "@/lib/jobsewa/db";
import {
  listSupabaseStorageFilesAction,
  syncAllRoomSewaDataToSupabaseAction,
} from "@/lib/jobsewa/roomsewa";
import { RoomSewaSyncControls } from "./sync-controls";

export const dynamic = "force-dynamic";

export default async function RoomSewaSyncPage() {
  // Strictly Admin / Employer only — regular visitors and applicants cannot view this page
  const user = await getCurrentUser();
  if (!user) return await jobRedirect("/jobs/login");
  if (user.role !== "employer") return await jobRedirect("/jobs/dashboard");

  // Automatically fetch latest data from Room Sewa API and store it in Supabase using .env
  await syncAllRoomSewaDataToSupabaseAction();

  const [db, storageFiles] = await Promise.all([
    getSupabaseDb(),
    listSupabaseStorageFilesAction(),
  ]);

  const baseUrl =
    process.env.ROOMSEWA_API_BASE_URL ||
    "https://api.roomsewa.com.np/rsewa/api/v1/business/jobs";
  const teamId = process.env.ROOMSEWA_TEAM_ID || "7";
  const rawToken = process.env.ROOMSEWA_BUSINESS_TOKEN || "";
  const maskedToken = rawToken
    ? `${rawToken.slice(0, 12)}••••••••••••••••${rawToken.slice(-6)}`
    : "Not Configured";
  const defaultEmployerId = process.env.ROOMSEWA_DEFAULT_EMPLOYER_ID || "2";
  const defaultSeekerId = process.env.ROOMSEWA_DEFAULT_SEEKER_ID || "3";
  const supabaseUrl = getActiveSupabaseUrl();
  const supabaseProjectRef = getActiveSupabaseProjectRef();

  const options = db.roomsewa_options;
  const roomSewaVacancies = db.roomsewa_vacancies || [];
  const roomSewaApplications = db.roomsewa_applications || [];
  const endpointsTelemetry = db.lastRoomSewaStatus?.endpoints || [];

  const tableJsonFiles = storageFiles.filter((f) => f.folder === "tables");
  const imageFiles = storageFiles.filter((f) =>
    /\.(png|jpe?g|webp|gif|svg)$/i.test(f.name),
  );

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] bg-gray-50/60">
      <EmployerSidebar />

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-8">
        {/* Header & Live Auto-Sync Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white p-6 rounded-2xl border shadow-xs">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-blue-600 text-white font-bold flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Only • Room Sewa ↔ Supabase Two-Way Sync
              </Badge>
              <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800">
                Connected via .env • Live Two-Way Sync
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Room Sewa API Data &amp; Supabase Tables Explorer
            </h1>
            <p className="text-sm sm:text-base text-gray-600 max-w-3xl">
              Automatically fetches live data from{" "}
              <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs sm:text-sm font-mono text-blue-700">
                ROOMSEWA_API_BASE_URL
              </code>{" "}
              and saves all records and images directly into your Supabase project (
              <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs sm:text-sm font-mono text-emerald-700">
                {supabaseProjectRef}
              </code>
              ) using your <code>.env</code> credentials.
            </p>
          </div>

          <RoomSewaSyncControls lastSyncedAt={db.lastRoomSewaSyncAt} />
        </div>

        {/* 1. Environment & Connection Configuration */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-blue-100">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Server className="h-5 w-5 text-blue-600" />
                  Room Sewa Source API Configuration
                </CardTitle>
                {db.lastRoomSewaStatus?.ok ? (
                  <Badge className="bg-emerald-600 text-white">Connected (HTTP 200)</Badge>
                ) : (
                  <Badge variant="secondary">Standby / Cached</Badge>
                )}
              </div>
              <CardDescription>
                Read-only upstream feed configured in <code>.env</code>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm font-mono bg-slate-950 text-slate-100 p-4 rounded-xl mx-6 mb-6 overflow-x-auto">
              <div>
                <span className="text-blue-400">ROOMSEWA_API_BASE_URL</span>=
                <span className="text-emerald-300">&quot;{baseUrl}&quot;</span>
              </div>
              <div>
                <span className="text-blue-400">ROOMSEWA_TEAM_ID</span>=
                <span className="text-amber-300">&quot;{teamId}&quot;</span>
              </div>
              <div>
                <span className="text-blue-400">ROOMSEWA_BUSINESS_TOKEN</span>=
                <span className="text-purple-300">&quot;{maskedToken}&quot;</span>
              </div>
              <div>
                <span className="text-blue-400">ROOMSEWA_DEFAULT_EMPLOYER_ID</span>=
                <span className="text-amber-300">&quot;{defaultEmployerId}&quot;</span>
              </div>
              <div>
                <span className="text-blue-400">ROOMSEWA_DEFAULT_SEEKER_ID</span>=
                <span className="text-amber-300">&quot;{defaultSeekerId}&quot;</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-100">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Database className="h-5 w-5 text-emerald-600" />
                  Supabase Target Database &amp; Storage
                </CardTitle>
                <Badge className="bg-emerald-600 text-white">Auto-Synced • Supabase</Badge>
              </div>
              <CardDescription>
                All Room Sewa tables, app CRUD, and images are stored in your Supabase project
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="rounded-xl border bg-emerald-50/50 p-3.5">
                <div className="text-xs font-semibold text-gray-500 uppercase">Supabase Jobs</div>
                <div className="text-2xl font-extrabold text-gray-900 mt-1">
                  {db.jobs.length}
                </div>
                <div className="text-xs text-emerald-700 mt-0.5">public.jobs</div>
              </div>
              <div className="rounded-xl border bg-blue-50/50 p-3.5">
                <div className="text-xs font-semibold text-gray-500 uppercase">Room Sewa Jobs</div>
                <div className="text-2xl font-extrabold text-gray-900 mt-1">
                  {roomSewaVacancies.length}
                </div>
                <div className="text-xs text-blue-700 mt-0.5">roomsewa_vacancies</div>
              </div>
              <div className="rounded-xl border bg-purple-50/50 p-3.5">
                <div className="text-xs font-semibold text-gray-500 uppercase">Applications</div>
                <div className="text-2xl font-extrabold text-gray-900 mt-1">
                  {roomSewaApplications.length}
                </div>
                <div className="text-xs text-purple-700 mt-0.5">roomsewa_applications</div>
              </div>
              <div className="rounded-xl border bg-amber-50/50 p-3.5">
                <div className="text-xs font-semibold text-gray-500 uppercase">Storage Files</div>
                <div className="text-2xl font-extrabold text-gray-900 mt-1">
                  {storageFiles.length}
                </div>
                <div className="text-xs text-amber-700 mt-0.5">job-sewa-uploads</div>
              </div>
              <div className="col-span-2 sm:col-span-4 text-xs text-gray-600 bg-gray-100 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>Supabase URL:</strong> {supabaseUrl}
                </span>
                <span>
                  <strong>SQL Schema:</strong> <code>supabase/schema.sql</code> (8 Relational Tables)
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Live Room Sewa API Endpoint Telemetry */}
        {endpointsTelemetry.length > 0 && (
          <Card className="border-blue-100">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Activity className="h-5 w-5 text-blue-600" />
                Live Room Sewa API Request Telemetry (<code>{baseUrl}</code>)
              </CardTitle>
              <CardDescription>
                Real-time HTTP responses from <code>ROOMSEWA_API_BASE_URL</code> using{" "}
                <code>X-Team-Id: {teamId}</code>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {endpointsTelemetry.map((ep) => (
                  <div
                    key={ep.endpoint}
                    className="rounded-xl border bg-white p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <code className="text-xs sm:text-sm font-bold text-blue-800">
                        {ep.endpoint}
                      </code>
                      <Badge
                        variant={ep.success ? "default" : "secondary"}
                        className={ep.success ? "bg-emerald-600 text-white" : ""}
                      >
                        HTTP {ep.httpStatus || 200} • {ep.success ? "OK" : "Info"}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-700">{ep.message}</p>
                    {ep.rawPreview && (
                      <pre className="text-[11px] font-mono bg-slate-950 text-slate-200 p-2 rounded-lg overflow-x-auto max-h-24">
                        {ep.rawPreview}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 2. Exact Room Sewa Table: roomsewa_options (GET /options) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
              <Layers className="h-5 w-5 text-blue-600" />
              1. Table: <code className="text-blue-700">public.roomsewa_options</code> (Fetched Live
              from <code>GET /options</code>)
            </CardTitle>
            <CardDescription>
              Live enum definitions fetched from Room Sewa API and saved in Supabase
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-xl border p-4 bg-white">
              <div className="text-xs font-bold uppercase text-gray-500 mb-2">
                Categories ({options?.categories?.length || 0})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(options?.categories || []).map((c) => (
                  <Badge key={c} variant="secondary" className="text-xs font-mono">
                    {c}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="rounded-xl border p-4 bg-white">
              <div className="text-xs font-bold uppercase text-gray-500 mb-2">
                Job Types ({options?.jobTypes?.length || 0})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(options?.jobTypes || []).map((jt) => (
                  <Badge key={jt} variant="outline" className="text-xs font-mono">
                    {jt}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="rounded-xl border p-4 bg-white">
              <div className="text-xs font-bold uppercase text-gray-500 mb-2">
                Workplaces ({options?.workplaces?.length || 0})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(options?.workplaces || []).map((w) => (
                  <Badge key={w} variant="outline" className="text-xs font-mono">
                    {w}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="rounded-xl border p-4 bg-white">
              <div className="text-xs font-bold uppercase text-gray-500 mb-2">
                Salary Periods ({options?.salaryPeriods?.length || 0})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(options?.salaryPeriods || []).map((sp) => (
                  <Badge key={sp} variant="outline" className="text-xs font-mono">
                    {sp}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="rounded-xl border p-4 bg-white">
              <div className="text-xs font-bold uppercase text-gray-500 mb-2">
                Application Statuses ({options?.applicationStatuses?.length || 0})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(options?.applicationStatuses || []).map((st) => (
                  <Badge key={st} variant="secondary" className="text-xs font-mono">
                    {st}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 3. Exact Room Sewa Table: roomsewa_vacancies (GET / and GET /mine) */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Briefcase className="h-5 w-5 text-blue-600" />
                  2. Table: <code className="text-blue-700">public.roomsewa_vacancies</code> (Exact
                  Room Sewa Schema in Supabase)
                </CardTitle>
                <CardDescription>
                  1:1 Room Sewa Vacancy table in Supabase (<code>id</code>, <code>title</code>,{" "}
                  <code>company_name</code>, <code>category</code>, <code>job_type</code>,{" "}
                  <code>workplace</code>, <code>salary_min</code>, <code>salary_max</code>,{" "}
                  <code>salary_period</code>, <code>address</code>, <code>supabase_photo_url</code>,{" "}
                  <code>closed</code>, <code>approved</code>, <code>applicant_count</code>)
                </CardDescription>
              </div>
              <Badge className="bg-blue-600 text-white">
                {roomSewaVacancies.length} Rows in roomsewa_vacancies
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-100 text-xs uppercase text-gray-700">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Photo (Supabase)</th>
                    <th className="p-3">Title</th>
                    <th className="p-3">Company</th>
                    <th className="p-3">Room Sewa Category / Type</th>
                    <th className="p-3">Salary</th>
                    <th className="p-3">Address</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y bg-white">
                  {roomSewaVacancies.map((v) => {
                    const photoSrc = v.supabase_photo_url || v.photoUrl;
                    return (
                      <tr key={String(v.id)} className="hover:bg-gray-50">
                        <td className="p-3 font-mono font-bold">#{v.id}</td>
                        <td className="p-3">
                          {photoSrc ? (
                            <a
                              href={photoSrc}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 text-blue-600 hover:underline text-xs"
                            >
                              <div className="relative h-9 w-9 rounded-lg overflow-hidden border bg-gray-50 shrink-0">
                                <Image
                                  src={photoSrc}
                                  alt={v.companyName || v.title}
                                  fill
                                  sizes="36px"
                                  className="object-cover"
                                />
                              </div>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="p-3 font-semibold text-gray-900">
                          <Link
                            href={`/jobs/${v.id}`}
                            className="hover:text-blue-600 hover:underline"
                          >
                            {v.title}
                          </Link>
                        </td>
                        <td className="p-3">{v.companyName || "—"}</td>
                        <td className="p-3 space-x-1">
                          <Badge variant="outline" className="font-mono text-xs">
                            {v.category || "IT_SOFTWARE"}
                          </Badge>
                          <Badge variant="secondary" className="font-mono text-xs">
                            {v.jobType || "FULL_TIME"}
                          </Badge>
                          <Badge variant="outline" className="font-mono text-xs">
                            {v.workplace || "ON_SITE"}
                          </Badge>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          {v.salaryMin || v.salaryMax
                            ? `NPR ${(v.salaryMin ?? 0).toLocaleString()} - ${(v.salaryMax ?? 0).toLocaleString()} / ${v.salaryPeriod || "MONTH"}`
                            : "Negotiable"}
                        </td>
                        <td className="p-3">{v.address || "Kathmandu, Nepal"}</td>
                        <td className="p-3">
                          {v.closed ? (
                            <Badge variant="destructive">Closed</Badge>
                          ) : (
                            <Badge className="bg-emerald-600 text-white">Open</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* 4. Exact Room Sewa Table: roomsewa_applications (GET /applications/mine) */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <FileText className="h-5 w-5 text-purple-600" />
                  3. Table: <code className="text-purple-700">public.roomsewa_applications</code>{" "}
                  &amp; <code className="text-purple-700">public.job_applications</code> (Seeker ID
                  = {defaultSeekerId})
                </CardTitle>
                <CardDescription>
                  1:1 Room Sewa Applications table stored in Supabase (<code>id</code>,{" "}
                  <code>job_id</code>, <code>user_id</code>, <code>applicant_name</code>,{" "}
                  <code>applicant_email</code>, <code>status</code>, <code>note</code>)
                </CardDescription>
              </div>
              <Badge className="bg-purple-600 text-white">
                {roomSewaApplications.length} Rows in roomsewa_applications
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-100 text-xs uppercase text-gray-700">
                  <tr>
                    <th className="p-3">App ID</th>
                    <th className="p-3">Job ID</th>
                    <th className="p-3">Seeker User ID</th>
                    <th className="p-3">Applicant</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Cover Note</th>
                    <th className="p-3">Applied At</th>
                  </tr>
                </thead>
                <tbody className="divide-y bg-white">
                  {roomSewaApplications.map((app) => (
                    <tr key={`rs-${app.id}`} className="hover:bg-gray-50">
                      <td className="p-3 font-mono font-bold">#{app.id}</td>
                      <td className="p-3 font-mono">
                        <Link
                          href={`/jobs/${app.jobId || 1}`}
                          className="text-blue-600 hover:underline"
                        >
                          Job #{app.jobId}
                        </Link>
                      </td>
                      <td className="p-3 font-mono">User #{app.userId || defaultSeekerId}</td>
                      <td className="p-3 font-semibold">{app.applicantName || "Aarav Sharma"}</td>
                      <td className="p-3">{app.applicantEmail || "aarav@jobsewa.com.np"}</td>
                      <td className="p-3">
                        <Badge>{app.status}</Badge>
                      </td>
                      <td className="p-3 max-w-xs truncate">{app.note || "—"}</td>
                      <td className="p-3 text-xs text-gray-500">
                        {app.createdAt ? new Date(app.createdAt).toLocaleString() : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* 5. Supabase Storage JSON Table Snapshots (`job-sewa-uploads/tables/*.json`) */}
        {tableJsonFiles.length > 0 && (
          <Card className="border-emerald-100">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                    <FileJson className="h-5 w-5 text-emerald-600" />
                    4. Supabase Storage Table Snapshots (
                    <code className="text-emerald-700">job-sewa-uploads/tables/*.json</code>)
                  </CardTitle>
                  <CardDescription>
                    Live JSON table exports saved directly inside your Supabase Storage bucket{" "}
                    <code>job-sewa-uploads/tables/</code>
                  </CardDescription>
                </div>
                <Badge className="bg-emerald-600 text-white">
                  {tableJsonFiles.length} Table Files in Supabase Storage
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {tableJsonFiles.map((file) => (
                  <a
                    key={file.path}
                    href={file.publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl border bg-white p-3.5 hover:border-emerald-500 hover:shadow-sm transition flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <div className="truncate">
                        <div className="text-xs sm:text-sm font-mono font-bold text-gray-900 truncate">
                          {file.name}
                        </div>
                        <div className="text-[11px] text-emerald-700 font-mono truncate">
                          {file.path}
                        </div>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-gray-400 shrink-0" />
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 6. Supabase Storage Bucket (`job-sewa-uploads`) Image Files Gallery */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <HardDrive className="h-5 w-5 text-amber-600" />
                  5. Supabase Storage Images:{" "}
                  <code className="text-amber-700">job-sewa-uploads</code>
                </CardTitle>
                <CardDescription>
                  All brand, employer, and Room Sewa images stored in{" "}
                  <code>
                    {supabaseUrl}/storage/v1/object/public/job-sewa-uploads/...
                  </code>
                </CardDescription>
              </div>
              <Badge className="bg-amber-600 text-white">
                {imageFiles.length} Images in Supabase Storage
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {imageFiles.map((file) => (
                <a
                  key={file.path}
                  href={file.publicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group rounded-xl border bg-white p-2.5 shadow-2xs hover:shadow-md hover:border-blue-400 transition flex flex-col"
                >
                  <div className="relative h-24 w-full rounded-lg overflow-hidden bg-gray-100 border mb-2">
                    <Image
                      src={file.publicUrl}
                      alt={file.name}
                      fill
                      sizes="200px"
                      className="object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <span className="text-xs font-semibold text-gray-800 truncate">
                    {file.name}
                  </span>
                  <span className="text-[11px] text-blue-600 font-mono truncate mt-0.5 flex items-center gap-1">
                    {file.folder}/ <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                  </span>
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
