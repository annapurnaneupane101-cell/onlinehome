import { EmployerJobList } from "@/components/jobsewa/employers/employer-job-list";

export default function JobsPage() {
  return (
    <div className="container mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">My Job Posts</h1>
      <EmployerJobList />
    </div>
  );
}
