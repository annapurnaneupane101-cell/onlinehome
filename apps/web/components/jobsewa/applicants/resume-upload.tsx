import { useRef, useState } from "react";
import { UploadCloud, Loader2, X, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/jobsewa/ui/button";
import { cn } from "@/lib/jobsewa/utils";
import { uploadFileToSupabaseAction } from "@/actions/applicant";

interface ResumeUploadProps {
  value?: string;
  onChange: (url: string, fileName: string, fileSize: number) => void;
  className?: string;
}

export const ResumeUpload = ({
  value,
  onChange,
  className,
}: ResumeUploadProps) => {
  const [isUploading, setIsUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileSelect = async (files: FileList | File[] | null) => {
    const file = files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      toast.error("Please select a PDF file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Resume file size must be under 5 MB");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "resumes");
      const res = await uploadFileToSupabaseAction(formData);
      if (res.success && res.url) {
        onChange(res.url, res.fileName || file.name, res.fileSize || file.size);
        setFileName(res.fileName || file.name);
        toast.success("Resume uploaded to Supabase successfully!");
      } else {
        toast.error(res.message || "Upload failed");
      }
    } catch (error) {
      toast.error("Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("", "", 0);
    setFileName(null);
  };

  if (value) {
    return (
      <div
        className={cn(
          "border border-border rounded-lg p-4 flex items-center justify-between bg-blue-50/50",
          className,
        )}
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground line-clamp-1">
              {fileName || "Uploaded Resume.pdf"}
            </p>
            <a
              href={value}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-blue-600 hover:underline"
            >
              View Document
            </a>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-destructive hover:bg-destructive/10"
          onClick={handleRemove}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div
      onClick={() => !isUploading && inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragActive(true);
      }}
      onDragLeave={() => setIsDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragActive(false);
        if (!isUploading) handleFileSelect(e.dataTransfer.files);
      }}
      className={cn(
        "border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center transition cursor-pointer",
        isDragActive
          ? "border-primary bg-primary/5"
          : "border-muted-foreground/25 hover:border-primary/50",
        isUploading && "opacity-50 pointer-events-none",
        className,
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => handleFileSelect(e.target.files)}
      />

      {isUploading ? (
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-sm font-medium">Uploading to Supabase...</p>
        </div>
      ) : (
        <>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-full mb-3">
            <UploadCloud className="h-6 w-6" />
          </div>
          <h4 className="font-medium text-sm">
            <span className="text-primary">Browse file</span> or drop here
          </h4>
          <p className="text-xs text-muted-foreground mt-1">
            Only PDF format available. Max file size 5 MB.
          </p>
        </>
      )}
    </div>
  );
};
