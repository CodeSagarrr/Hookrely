/*
 * Creates an organization account and stores its returned session profile.
 * Signup logs in on the backend, so success opens the events dashboard.
 * The form calls mutateAsync to map API errors to its visible fields.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { signup, type SignupInput } from "../api";
import { queryKeys } from "@/lib/query-keys";

export function useSignup() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: (input: SignupInput) => signup(input),
    onSuccess: (session) => {
      queryClient.setQueryData(queryKeys.me(), session);
      router.replace("/events");
    },
  });
}
