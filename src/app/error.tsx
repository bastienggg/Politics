"use client";

import { Crash } from "@/components/shared/crash";

export default function PageError({ retry }: { error: Error; retry: () => void }) {
  return <Crash retry={retry} />;
}
