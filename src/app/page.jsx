import { redirect } from "next/navigation";
function RootPage() {
  redirect("/dashboard");
}
export {
  RootPage as default
};
