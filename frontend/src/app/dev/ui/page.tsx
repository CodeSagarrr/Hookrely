/*
 * Development-only route entry for the shared component review gallery.
 * It returns a 404 response in production deployments.
 * The client gallery contains the interactive component examples.
 */
import { notFound } from "next/navigation";
import { UiGallery } from "@/features/ui/components/ui-gallery";

export default function UiPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <UiGallery />;
}
