import { Redirect } from "expo-router";
import { CUSTOMER_TAB_ROUTES } from "@/navigation/customerRoutes";

export default function IndexRedirect() {
  return <Redirect href={CUSTOMER_TAB_ROUTES.home} />;
}
