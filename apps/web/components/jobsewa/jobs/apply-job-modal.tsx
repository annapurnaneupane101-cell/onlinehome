"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { applyForJobAction, uploadFileToSupabaseAction } from "@/actions/applicant";
import { toast } from "sonner";
import {
  Loader2,
  ArrowRight,
  CheckCircle2,
  SquarePen,
  User,
  Mail,
  Phone,
  FileText,
  Upload,
  MapPin,
  GraduationCap,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/jobsewa/ui/button";
import { Input } from "@/components/jobsewa/ui/input";
import { Textarea } from "@/components/jobsewa/ui/textarea";
import { Label } from "@/components/jobsewa/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/jobsewa/ui/dialog";
import { applyJobSchema, ApplyJobSchema } from "@/lib/jobsewa/validators";

interface ApplyJobModalProps {
  jobId: number;
  jobTitle: string;
  hasApplied: boolean;
  user?: {
    name?: string | null;
    email?: string | null;
    phoneNumber?: string | null;
  } | null;
  savedProfile?: {
    location?: string | null;
    experience?: string | null;
    education?: string | null;
    resumeUrl?: string | null;
    resumeName?: string | null;
  } | null;
  resumes?: { id: number; fileName: string }[];
  triggerLabel?: string;
}

const SEEKER_QUICK_INFO_KEY = "jobsewa_seeker_quick_info";

export const ApplyJobModal = ({
  jobId,
  jobTitle,
  hasApplied,
  user,
  savedProfile,
  triggerLabel = "Apply for Job",
}: ApplyJobModalProps) => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [appliedSuccessfully, setAppliedSuccessfully] = useState(hasApplied);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [useSavedCv, setUseSavedCv] = useState(Boolean(savedProfile?.resumeUrl));
  const [isUploading, setIsUploading] = useState(false);

  const initialEmail =
    user?.email && !user.email.endsWith("@jobsewa.com.np") ? user.email : "";
  const profileExperienceSummary = [
    savedProfile?.education?.trim(),
    savedProfile?.experience?.trim(),
  ]
    .filter(Boolean)
    .join(" · ");

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ApplyJobSchema>({
    resolver: zodResolver(applyJobSchema),
    defaultValues: {
      jobId: jobId,
      applicantName: user?.name || "",
      applicantPhone: user?.phoneNumber || "",
      applicantEmail: initialEmail,
      applicantLocation: savedProfile?.location || "",
      applicantExperience: profileExperienceSummary,
      coverLetter: "",
    },
  });

  useEffect(() => {
    setAppliedSuccessfully(hasApplied);
  }, [hasApplied]);

  // Pre-fill saved quick-apply info from localStorage if available
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(SEEKER_QUICK_INFO_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        applicantName?: string;
        applicantPhone?: string;
        applicantEmail?: string;
        applicantLocation?: string;
        applicantExperience?: string;
      };
      if (!getValues("applicantName") && saved.applicantName) {
        setValue("applicantName", saved.applicantName);
      }
      if (!getValues("applicantPhone") && saved.applicantPhone) {
        setValue("applicantPhone", saved.applicantPhone);
      }
      if (!getValues("applicantEmail") && saved.applicantEmail) {
        setValue("applicantEmail", saved.applicantEmail);
      }
      if (!getValues("applicantLocation") && saved.applicantLocation) {
        setValue("applicantLocation", saved.applicantLocation);
      }
      if (!getValues("applicantExperience") && saved.applicantExperience) {
        setValue("applicantExperience", saved.applicantExperience);
      }
    } catch {
      // Ignore storage error
    }
  }, [getValues, setValue]);

  const onSubmit = async (data: ApplyJobSchema) => {
    try {
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            SEEKER_QUICK_INFO_KEY,
            JSON.stringify({
              applicantName: data.applicantName.trim(),
              applicantPhone: data.applicantPhone.trim(),
              applicantEmail: (data.applicantEmail || "").trim(),
              applicantLocation: (data.applicantLocation || "").trim(),
              applicantExperience: (data.applicantExperience || "").trim(),
            })
          );
        } catch {
          // Ignore storage error
        }
      }

      let uploadedResumeUrl: string | undefined =
        useSavedCv && savedProfile?.resumeUrl ? savedProfile.resumeUrl : undefined;
      let uploadedResumeName: string | undefined =
        useSavedCv && savedProfile?.resumeUrl
          ? savedProfile.resumeName || "Saved CV"
          : undefined;

      // If user selected a resume file, upload to Supabase storage
      if (selectedFile) {
        setIsUploading(true);
        const uploadForm = new FormData();
        uploadForm.set("file", selectedFile);
        uploadForm.set("folder", "resumes");

        const uploadRes = await uploadFileToSupabaseAction(uploadForm);
        if (uploadRes.success && uploadRes.url) {
          uploadedResumeUrl = uploadRes.url;
          uploadedResumeName = uploadRes.fileName || selectedFile.name;
        } else {
          toast.warning(
            "Could not upload resume attachment, proceeding with contact details."
          );
        }
        setIsUploading(false);
      }

      const res = await applyForJobAction({
        ...data,
        resumeUrl: uploadedResumeUrl,
        resumeName: uploadedResumeName,
      });

      if (res.status === "SUCCESS") {
        toast.success(res.message);
        setAppliedSuccessfully(true);
        setIsOpen(false);
        reset({
          jobId,
          applicantName: data.applicantName,
          applicantPhone: data.applicantPhone,
          applicantEmail: data.applicantEmail,
          applicantLocation: data.applicantLocation,
          applicantExperience: data.applicantExperience,
          coverLetter: "",
        });
        router.refresh();
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("An error occurred while submitting your application.");
    } finally {
      setIsUploading(false);
    }
  };

  if (appliedSuccessfully) {
    return (
      <Button
        disabled
        className="w-full sm:w-auto bg-emerald-50 hover:bg-emerald-50 text-emerald-800 border-2 border-emerald-500 font-bold cursor-default flex items-center justify-center gap-2 h-11 sm:h-12 px-6 rounded-xl shadow-xs"
      >
        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
        Already Applied
      </Button>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="w-full sm:w-auto bg-[#229544] hover:bg-[#1b7a37] text-white font-bold h-11 sm:h-12 px-6 rounded-xl flex items-center justify-center gap-2 shadow-sm text-base transition-colors cursor-pointer">
          <SquarePen className="w-4 h-4" />
          {triggerLabel}
          <ArrowRight className="w-4 h-4" />
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[540px] max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 mb-1">
            <Sparkles className="w-3 h-3" />
            15-Second Quick Apply • No PDF Required
          </div>
          <DialogTitle className="text-xl font-extrabold text-slate-900 leading-snug">
            Apply: {jobTitle}
          </DialogTitle>
          <DialogDescription className="text-slate-600 text-xs sm:text-sm">
            Enter your Name &amp; Mobile Number. Your Job Sewa profile is saved
            automatically so our Kalanki team can call you with personalized support.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5 sm:space-y-4 mt-2">
          {/* Hidden Job ID */}
          <input
            type="hidden"
            {...register("jobId", { valueAsNumber: true })}
            value={jobId}
          />

          {/* Top 2 Mandatory Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label
                htmlFor="applicantName"
                className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5 text-blue-600" />
                Full Name <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="applicantName"
                {...register("applicantName")}
                placeholder="e.g. Aarav Sharma"
                className={`border-2 ${
                  errors.applicantName
                    ? "border-rose-500"
                    : "border-blue-100 focus:border-blue-600"
                }`}
              />
              {errors.applicantName && (
                <p className="text-xs font-semibold text-rose-600">
                  {errors.applicantName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="applicantPhone"
                className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                Mobile / WhatsApp <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="applicantPhone"
                type="tel"
                {...register("applicantPhone")}
                placeholder="e.g. 9841234567"
                className={`border-2 ${
                  errors.applicantPhone
                    ? "border-rose-500"
                    : "border-emerald-200 focus:border-emerald-600"
                }`}
              />
              {errors.applicantPhone && (
                <p className="text-xs font-semibold text-rose-600">
                  {errors.applicantPhone.message}
                </p>
              )}
            </div>
          </div>

          {/* Location & Experience (Optional - Helpful for Candidates without CV) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label
                htmlFor="applicantLocation"
                className="font-semibold text-slate-700 text-xs sm:text-sm flex items-center gap-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                Your Address / Area{" "}
                <span className="text-[11px] font-normal text-slate-400">
                  (Optional)
                </span>
              </Label>
              <Input
                id="applicantLocation"
                {...register("applicantLocation")}
                placeholder="e.g. Kalanki, Kathmandu"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="applicantExperience"
                className="font-semibold text-slate-700 text-xs sm:text-sm flex items-center gap-1.5"
              >
                <GraduationCap className="w-3.5 h-3.5 text-slate-500" />
                Education / Experience{" "}
                <span className="text-[11px] font-normal text-slate-400">
                  (Optional)
                </span>
              </Label>
              <Input
                id="applicantExperience"
                {...register("applicantExperience")}
                placeholder="e.g. +2 Pass, 1 yr Sales"
              />
            </div>
          </div>

          {/* Optional Email Address */}
          <div className="space-y-1.5">
            <Label
              htmlFor="applicantEmail"
              className="font-semibold text-slate-700 text-xs sm:text-sm flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5 text-slate-500" />
              Email Address{" "}
              <span className="text-[11px] font-normal text-slate-400">
                (Optional — for instant email updates)
              </span>
            </Label>
            <Input
              id="applicantEmail"
              type="email"
              {...register("applicantEmail")}
              placeholder="e.g. aarav@gmail.com"
              className={errors.applicantEmail ? "border-rose-500" : ""}
            />
            {errors.applicantEmail && (
              <p className="text-xs font-semibold text-rose-600">
                {errors.applicantEmail.message}
              </p>
            )}
          </div>

          {/* Optional Cover Letter / Skills */}
          <div className="space-y-1.5">
            <Label
              htmlFor="coverLetter"
              className="font-semibold text-slate-700 text-xs sm:text-sm flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              Short Note / Skills{" "}
              <span className="text-[11px] font-normal text-slate-400">
                (Optional)
              </span>
            </Label>
            <Textarea
              id="coverLetter"
              {...register("coverLetter")}
              placeholder="Mention your past work, bike license, computer skills, or preferred shift..."
              className="min-h-[75px] text-sm"
            />
          </div>

          {/* Optional Resume Attachment */}
          <div className="space-y-1.5">
            <Label
              htmlFor="resumeFile"
              className="font-semibold text-slate-700 text-xs sm:text-sm flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              Upload Resume / CV{" "}
              <span className="text-[11px] font-normal text-slate-400">
                (Optional — PDF, DOC, Photo)
              </span>
            </Label>
            {useSavedCv && savedProfile?.resumeUrl && !selectedFile && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                <span className="font-semibold truncate">
                  Saved Profile CV ready: {savedProfile.resumeName || "Resume.pdf"}
                </span>
                <button
                  type="button"
                  onClick={() => setUseSavedCv(false)}
                  className="text-rose-600 hover:underline font-bold shrink-0 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}
            <Input
              id="resumeFile"
              type="file"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setSelectedFile(e.target.files[0]);
                } else {
                  setSelectedFile(null);
                }
              }}
              className="text-xs sm:text-sm cursor-pointer file:cursor-pointer file:font-semibold"
            />
            {selectedFile && (
              <p className="text-xs font-medium text-emerald-700">
                Selected: {selectedFile.name} (
                {(selectedFile.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsOpen(false)}
              className="font-medium"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="bg-[#229544] hover:bg-[#1b7a37] text-white font-bold gap-2 min-w-[150px] cursor-pointer"
            >
              {(isSubmitting || isUploading) && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              {isSubmitting || isUploading
                ? "Submitting..."
                : "Submit Application"}
              {!isSubmitting && !isUploading && <ArrowRight className="w-4 h-4" />}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
