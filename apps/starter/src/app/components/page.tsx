import type { Metadata } from "next";
import { ComponentCatalog } from "@/components/component-catalog";
export const metadata: Metadata = { title: "组件与状态" };
export default function ComponentsPage() {
  return <ComponentCatalog />;
}
