import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useActor } from "./useActor";

export function useGetCommandHistory() {
  const { actor, isFetching } = useActor();
  return useQuery<Array<[string, string]>>({
    queryKey: ["commandHistory"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getCommandHistory();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useProcessCommand() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (command: string) => {
      if (!actor) throw new Error("Actor not initialized");
      return actor.processCommand(command);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commandHistory"] });
    },
  });
}

export function useClearHistory() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not initialized");
      return actor.clearHistory();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commandHistory"] });
    },
  });
}
