import { StatusMessage } from "@/components/status-message";

export default function BookingNotFoundPage() {
  return (
    <StatusMessage
      title="We can't find this booking"
      description="Check that you copied the whole link from your email."
    />
  );
}
