import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  workspaceApi,
  type Workspace,
  type WorkspaceRole,
} from "../services/workspace";
import { useAuth } from "./AuthContext";

export const WORKSPACES_QUERY_KEY = ["workspaces"] as const;
const ACTIVE_WORKSPACE_KEY = "secureflow-active-workspace-id";

interface WorkspaceContextValue {
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  activeWorkspaceId: string | null;
  activeRole: WorkspaceRole | null;
  isAdmin: boolean;
  isDeveloperOrAdmin: boolean;
  isLoading: boolean;
  setActiveWorkspaceId: (id: string | null) => void;
  refreshWorkspaces: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function readStoredWorkspaceId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_WORKSPACE_KEY);
  } catch {
    return null;
  }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(
    readStoredWorkspaceId,
  );

  const workspacesQuery = useQuery({
    queryKey: WORKSPACES_QUERY_KEY,
    queryFn: workspaceApi.listWorkspaces,
    enabled: isAuthenticated,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const workspaces = useMemo(
    () => (isAuthenticated ? (workspacesQuery.data?.workspaces ?? []) : []),
    [isAuthenticated, workspacesQuery.data?.workspaces],
  );

  const activeWorkspace = useMemo(() => {
    if (workspaces.length === 0) return null;
    if (selectedId) {
      const match = workspaces.find((w) => w.id === selectedId);
      if (match) return match;
    }
    return workspaces[0];
  }, [workspaces, selectedId]);

  const setActiveWorkspaceId = useCallback((id: string | null) => {
    setSelectedId(id);
    try {
      if (id) {
        window.localStorage.setItem(ACTIVE_WORKSPACE_KEY, id);
      } else {
        window.localStorage.removeItem(ACTIVE_WORKSPACE_KEY);
      }
    } catch {
      // Ignore storage errors.
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      queryClient.removeQueries({ queryKey: WORKSPACES_QUERY_KEY });
      return;
    }
    if (activeWorkspace && activeWorkspace.id !== selectedId) {
      setActiveWorkspaceId(activeWorkspace.id);
    }
  }, [
    isAuthenticated,
    activeWorkspace,
    selectedId,
    setActiveWorkspaceId,
    queryClient,
  ]);

  const refreshWorkspaces = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });
  }, [queryClient]);

  const activeRole = activeWorkspace?.role ?? null;

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspaces,
      activeWorkspace,
      activeWorkspaceId: activeWorkspace?.id ?? null,
      activeRole,
      isAdmin: activeRole === "ADMIN",
      isDeveloperOrAdmin: activeRole === "ADMIN" || activeRole === "DEVELOPER",
      isLoading: isAuthenticated && workspacesQuery.isLoading,
      setActiveWorkspaceId,
      refreshWorkspaces,
    }),
    [
      workspaces,
      activeWorkspace,
      activeRole,
      isAuthenticated,
      workspacesQuery.isLoading,
      setActiveWorkspaceId,
      refreshWorkspaces,
    ],
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider");
  }
  return context;
}
