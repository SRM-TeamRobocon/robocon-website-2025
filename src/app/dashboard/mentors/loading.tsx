import { TableSkeleton } from "@/components/ui/RoboconSkeleton";

export default function Loading() {
  return <TableSkeleton rows={5} cols={4} />;
}
