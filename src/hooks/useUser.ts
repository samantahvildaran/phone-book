import { useCallback, useEffect, useState } from "react";
import { authApi, type AuthUser } from "../lib/api-client";

type UseUserReturn = {
  user: AuthUser | null;
  permissionMenus: string[];
  loading: boolean;
  isAdmin: boolean;
  hasPermission: (permission: string) => boolean;
};

export function useUser(): UseUserReturn {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [permissionMenus, setPermissionMenus] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadUser = async () => {
      const token = localStorage.getItem("auth_token");

      if (!token) {
        if (mounted) {
          setUser(null);
          setPermissionMenus([]);
          setLoading(false);
        }
        return;
      }

      const cachedUser = localStorage.getItem("user_data");

      if (cachedUser) {
        try {
          const parsed = JSON.parse(cachedUser) as AuthUser;

          if (mounted) {
            setUser(parsed);
            setPermissionMenus(parsed.permission?.menus || []);
          }
        } catch {
          localStorage.removeItem("user_data");
        }
      }

      try {
        const response = await authApi.profile();

        if (response.success && response.data?.user && mounted) {
          const freshUser = response.data.user;

          setUser(freshUser);
          setPermissionMenus(freshUser.permission?.menus || []);

          localStorage.setItem("user_data", JSON.stringify(freshUser));
          localStorage.setItem(
            "user_name",
            encodeURIComponent(freshUser.name || ""),
          );
          localStorage.setItem("user_mobile", freshUser.mobile || "");
          localStorage.setItem("username", freshUser.username || "");
          localStorage.setItem(
            "user_permission_name",
            freshUser.permission?.name || "",
          );
        }
      } catch {
        // silent
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadUser();

    return () => {
      mounted = false;
    };
  }, []);

  const isAdmin = Boolean(user?.isAdmin);
  const hasPermission = useCallback(
    (permission: string) => isAdmin || permissionMenus.includes(permission),
    [isAdmin, permissionMenus],
  );

  return {
    user,
    permissionMenus,
    loading,
    isAdmin,
    hasPermission,
  };
}
