"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { withdrawMyApplicationAction } from "@/actions/applicant";
import { Button } from "@/components/jobsewa/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/jobsewa/ui/alert-dialog";

export function WithdrawApplicationButton({
  applicationId,
  jobTitle,
}: {
  applicationId: number;
  jobTitle: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleWithdraw = async () => {
    setLoading(true);
    try {
      const res = await withdrawMyApplicationAction(applicationId);
      if (res.status === "SUCCESS") {
        toast.success("Application withdrawn.");
        router.refresh();
      } else {
        toast.error(res.message || "Could not withdraw application.");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          disabled={loading}
          className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 font-semibold gap-1.5 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
          Withdraw
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Withdraw application?</AlertDialogTitle>
          <AlertDialogDescription>
            This will remove your application for{" "}
            <span className="font-semibold text-foreground">{jobTitle}</span>. You can
            always apply again later if the vacancy is still open.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleWithdraw}
            className="bg-rose-600 text-white hover:bg-rose-700"
          >
            Withdraw Application
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
