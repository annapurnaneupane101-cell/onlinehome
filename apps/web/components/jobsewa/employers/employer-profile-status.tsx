import { Button } from "@/components/jobsewa/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/jobsewa/ui/item";
import { getCurrentEmployerDetails } from "@/actions/employer";
import { ShieldAlertIcon } from "lucide-react";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { jobRedirect } from "@/lib/jobsewa/routes-server";

export async function EmployerProfileCompletionStatus() {
  const currentEmployer = await getCurrentEmployerDetails();

  if (!currentEmployer) return await jobRedirect("/jobs/login");

  if (currentEmployer.isProfileCompleted) return null;

  return (
    <div className="flex flex-col gap-6">
      <Item variant="destructive">
        <ItemMedia variant="icon" className="bg-destructive">
          <ShieldAlertIcon />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>Incomplete Profile</ItemTitle>
          <ItemDescription className="text-white/80">
            You haven't completed your employer profile yet. Please complete
            your profile to post jobs and access all features.
          </ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button size="sm" variant="destructive" asChild>
            <Link href="/jobs/employer-dashboard/settings">Complete Profile</Link>
          </Button>
        </ItemActions>
      </Item>
    </div>
  );
}
