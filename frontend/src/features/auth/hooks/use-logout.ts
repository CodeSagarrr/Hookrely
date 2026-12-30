/*
 * Ends the server session and discards all cached tenant data.
 * Successful logout sends the browser back to the public login route.
 * The shared sidebar uses this mutation for its Logout action.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { logout } from "../api";

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: logout,
    onSuccess: async () => {
      queryClient.clear();
      router.replace("/login");
    },
  });
}
