import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function setAuthCookie(token: string, days = 7) {
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);

  document.cookie = `auth_token=${encodeURIComponent(
    token,
  )}; expires=${expires.toUTCString()}; path=/; SameSite=Lax`;
}

export function removeAuthCookie() {
  document.cookie =
    "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
}

export function clearAuthStorage() {
  localStorage.removeItem("auth_token");
  localStorage.removeItem("user_data");
  localStorage.removeItem("user_name");
  localStorage.removeItem("user_mobile");
  localStorage.removeItem("username");
  localStorage.removeItem("remember_me");
  localStorage.removeItem("user_permission_name");

  removeAuthCookie();
}

export function getStoredToken() {
  return localStorage.getItem("auth_token");
}

export function redirectToLogin() {
  const isAlreadyOnLogin = window.location.pathname === "/auth/login";

  if (isAlreadyOnLogin) {
    return;
  }

  const currentUrl =
    window.location.pathname + window.location.search + window.location.hash;

  const redirect =
    currentUrl && currentUrl !== "/"
      ? `?redirect=${encodeURIComponent(currentUrl)}`
      : "";

  window.location.replace(`/auth/login${redirect}`);
}
