import { redirect } from "next/navigation";
import { DEFAULT_HOME_PATH } from "@/core/navigation";

export default function Home() {
  redirect(DEFAULT_HOME_PATH);
}
