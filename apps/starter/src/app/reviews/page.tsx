import type { Metadata } from "next";
import { ReviewWorkbench } from "@/features/reviews/review-workbench";

export const metadata: Metadata = { title: "审核记录" };

export default function ReviewsPage() {
  return <ReviewWorkbench />;
}
