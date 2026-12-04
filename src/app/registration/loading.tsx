import { FormSkeleton } from "@/components/ui/RoboconSkeleton";

export default function Loading() {
  return (
    <div className="min-h-screen bg-black p-6 md:p-12 flex justify-center">
      <FormSkeleton fields={6} />
    </div>
  );
}
