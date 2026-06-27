import { useGetMe, useLogin, useLogout, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export function useAuth() {
  const { data, isLoading } = useGetMe();
  const queryClient = useQueryClient();
  const loginMutation = useLogin({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
      },
    },
  });
  const logoutMutation = useLogout({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
      },
    },
  });

  return {
    isAuthenticated: data?.authenticated ?? false,
    isLoading,
    login: (password: string) => loginMutation.mutate({ data: { password } }),
    logout: () => logoutMutation.mutate({}),
    loginError: loginMutation.isError,
    loginPending: loginMutation.isPending,
  };
}
