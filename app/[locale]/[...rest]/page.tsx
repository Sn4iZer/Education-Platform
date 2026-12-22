import { notFound } from "next/navigation";

/** Sends unknown URLs to the localized not-found page. */
export default function UnknownPage() {
  notFound();
}
