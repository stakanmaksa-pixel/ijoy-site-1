import { ReviewWidget } from "@/components/ReviewWidget";

export function ExternalReviews({ url }: { url: string }) {
  // Keep the existing per-view opt-in, independent of analytics preferences.
  return (
    <div className="[&>div]:mt-6 [&>div]:border-(--line) [&>div]:bg-(--surface) [&>div]:px-5 sm:[&>div]:px-8 [&_button]:min-h-11 [&_button]:text-left [&_button]:underline-offset-4">
      <ReviewWidget src={url} />
    </div>
  );
}
