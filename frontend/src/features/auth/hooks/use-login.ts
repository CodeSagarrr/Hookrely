/*
 * Submits login credentials and stores the returned session profile.
 * Successful login replaces the current route with the events dashboard.
 * The form calls mutateAsync so API errors can be mapped beside its fields.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { login, type LoginInput } from "../api";
import { queryKeys } from "@/lib/query-keys";

export function useLogin() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: (session) => {
      queryClient.setQueryData(queryKeys.me(), session);
      queryClient.invalidateQueries({queryKey : queryKeys.me()})
      router.replace("/");
    },
  });
}
