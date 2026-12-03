import ProjectForm from "@/components/ProjectForm";

export const metadata = {
  title: "Create New Project — CREVANTA",
};

export default function NewProjectPage() {
  return (
    <div className="py-4">
      <ProjectForm />
    </div>
  );
}
