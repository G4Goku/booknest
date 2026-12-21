import { StatusMessage } from "@/components/status-message";

export default function BusinessNotFoundPage() {
  return (
    <StatusMessage
      title="We can't find this business"
      description="Its link may have changed. Ask the business for the new one."
    />
  );
}
