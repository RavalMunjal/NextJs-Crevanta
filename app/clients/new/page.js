import ClientForm from "@/components/ClientForm";

export const metadata = {
  title: "Add New Client — CREVANTA",
};

export default function NewClientPage() {
  return (
    <div className="py-4">
      <ClientForm />
    </div>
  );
}
