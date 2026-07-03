import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAffiliateAuth } from "@/contexts/auth-context";

const BASE = (import.meta.env.BASE_URL || "/affiliate-portal/").replace(/\/$/, "");

export default function RegisterPage() {
  const { isLoggedIn } = useAffiliateAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (isLoggedIn) { navigate("/"); return; }
    window.location.replace(window.location.origin + BASE + "/login");
  }, [isLoggedIn]);

  return null;
}
