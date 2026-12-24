import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MailPlus, Trash2, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  buttonClasses,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DataTable,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  type ColumnDef,
} from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { ApiError } from "../../services/api";
import {
  workspaceApi,
  type TeamInvitation,
  type TeamMember,
  type WorkspaceRole,
} from "../../services/workspace";

export function TeamPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { activeWorkspace, activeWorkspaceId, isAdmin, isLoading: wsLoading } =
    useWorkspace();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>("DEVELOPER");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [isInviting, setIsInviting] = useState(false);

  const teamQuery = useQuery({
    queryKey: ["team", activeWorkspaceId],
    queryFn: () => workspaceApi.listTeam(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["team"] });
    await queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    await queryClient.invalidateQueries({ queryKey: ["workspace-summary"] });
  };

  const handleInvite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeWorkspaceId) return;
    setInviteError(null);
    setIsInviting(true);
    try {
      await workspaceApi.inviteMember(activeWorkspaceId, {
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      setInviteOpen(false);
      setInviteEmail("");
      setInviteRole("DEVELOPER");
      await invalidate();
      showToast({
        variant: "success",
        title: "Invitation created",
        description:
          "In local development without SMTP, check the backend terminal for the accept link.",
      });
    } catch (err) {
      setInviteError(
        err instanceof ApiError ? err.message : "Could not send invitation.",
      );
    } finally {
      setIsInviting(false);
    }
  };

  const handleRoleChange = async (memberId: string, role: WorkspaceRole) => {
    if (!activeWorkspaceId) return;
    try {
      await workspaceApi.updateMemberRole(activeWorkspaceId, memberId, role);
      await invalidate();
      showToast({ variant: "success", title: "Role updated" });
    } catch (err) {
      showToast({
        variant: "danger",
        title: "Could not update role",
        description: err instanceof ApiError ? err.message : undefined,
      });
    }
  };

  const handleRemoveMember = async (member: TeamMember) => {
    if (!activeWorkspaceId) return;
    try {
      await workspaceApi.removeMember(activeWorkspaceId, member.id);
      await invalidate();
      showToast({ variant: "success", title: "Member removed" });
    } catch (err) {
      showToast({
        variant: "danger",
        title: "Could not remove member",
        description: err instanceof ApiError ? err.message : undefined,
      });
    }
  };

  const handleRevokeInvite = async (invite: TeamInvitation) => {
    if (!activeWorkspaceId) return;
    try {
      await workspaceApi.revokeInvitation(activeWorkspaceId, invite.id);
      await invalidate();
      showToast({ variant: "success", title: "Invitation revoked" });
    } catch (err) {
      showToast({
        variant: "danger",
        title: "Could not revoke invitation",
        description: err instanceof ApiError ? err.message : undefined,
      });
    }
  };

  if (wsLoading) return <LoadingState label="Loading workspace..." />;

  if (!activeWorkspace) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Team Members"
          description="Invite collaborators and enforce workspace roles."
        />
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="Create a workspace first"
          description="Team members and invitations are scoped to a workspace."
          action={
            <Link to="/onboarding" className={buttonClasses()}>
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  const members = teamQuery.data?.members ?? [];
  const invitations = teamQuery.data?.invitations ?? [];

  const memberColumns: ColumnDef<TeamMember>[] = [
    {
      key: "member",
      header: "Member",
      render: (m) => (
        <div>
          <p className="font-medium text-sf-text">
            {m.user.name}{" "}
            {m.user.id === user?.id && (
              <Badge variant="info" className="ml-1.5">
                You
              </Badge>
            )}
          </p>
          <p className="text-xs text-sf-text-muted">{m.user.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (m) =>
        isAdmin ? (
          <select
            aria-label={`Role for ${m.user.email}`}
            value={m.role}
            onChange={(e) =>
              void handleRoleChange(m.id, e.target.value as WorkspaceRole)
            }
            className="h-8 rounded-md border border-sf-border bg-sf-surface px-2 text-xs font-medium text-sf-text"
          >
            <option value="ADMIN">ADMIN</option>
            <option value="DEVELOPER">DEVELOPER</option>
            <option value="VIEWER">VIEWER</option>
          </select>
        ) : (
          <Badge variant="muted">{m.role}</Badge>
        ),
    },
    {
      key: "joined",
      header: "Joined",
      render: (m) => (
        <span className="text-xs text-sf-text-muted">
          {new Date(m.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (m) =>
        isAdmin ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void handleRemoveMember(m)}
            aria-label={`Remove ${m.user.email}`}
          >
            <Trash2 className="h-3.5 w-3.5 text-sf-danger" />
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team Members"
        description={`Members and invitations for ${activeWorkspace.name}.`}
        badge={activeWorkspace.role}
        actions={
          isAdmin ? (
            <Button
              leftIcon={<MailPlus className="h-4 w-4" />}
              onClick={() => setInviteOpen(true)}
            >
              Invite Member
            </Button>
          ) : undefined
        }
      />

      {teamQuery.isLoading ? (
        <LoadingState label="Loading team..." />
      ) : teamQuery.isError ? (
        <ErrorState
          title="Unable to load team members"
          onRetry={() => void teamQuery.refetch()}
        />
      ) : (
        <>
          <DataTable
            columns={memberColumns}
            data={members}
            rowKey={(m) => m.id}
            caption="Workspace members"
          />

          <Card>
            <CardHeader>
              <CardTitle>Pending Invitations</CardTitle>
              <CardDescription>
                Time-limited, single-use workspace invitations.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {invitations.length === 0 ? (
                <p className="text-sm text-sf-text-muted">
                  No pending invitations.
                </p>
              ) : (
                <ul className="divide-y divide-sf-border">
                  {invitations.map((invite) => (
                    <li
                      key={invite.id}
                      className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-medium text-sf-text">
                          {invite.email}
                        </p>
                        <p className="text-xs text-sf-text-muted">
                          Role: <strong>{invite.role}</strong> · Expires{" "}
                          {new Date(invite.expiresAt).toLocaleDateString()}
                        </p>
                      </div>
                      {isAdmin && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleRevokeInvite(invite)}
                        >
                          Revoke
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={inviteOpen}
        onClose={() => {
          setInviteOpen(false);
          setInviteError(null);
        }}
        title="Invite team member"
      >
        <form onSubmit={(e) => void handleInvite(e)} className="space-y-4">
          {inviteError && <Alert variant="danger">{inviteError}</Alert>}
          <FormField id="inv-email" label="Email address">
            <Input
              id="inv-email"
              type="email"
              placeholder="teammate@company.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              required
            />
          </FormField>
          <FormField id="inv-role" label="Workspace role">
            <select
              id="inv-role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as WorkspaceRole)}
              className="h-10 w-full rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
            >
              <option value="ADMIN">ADMIN — Full workspace control</option>
              <option value="DEVELOPER">
                DEVELOPER — Manage permitted repos &amp; findings
              </option>
              <option value="VIEWER">VIEWER — Read-only access</option>
            </select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isInviting}>
              Send Invitation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
