import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
  ErrorState,
  FormField,
  Input,
  LoadingState,
  PageHeader,
} from "../../components/ui";
import { useToast } from "../../context/ToastContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { ApiError } from "../../services/api";
import { securityApi } from "../../services/security";

export function FindingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { activeWorkspaceId, isAdmin, isDeveloperOrAdmin } = useWorkspace();

  const [status, setStatus] = useState<"OPEN" | "IN_PROGRESS" | "RESOLVED">(
    "IN_PROGRESS",
  );
  const [note, setNote] = useState("");
  const [justification, setJustification] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const query = useQuery({
    queryKey: ["finding", activeWorkspaceId, id],
    queryFn: () => securityApi.getFinding(activeWorkspaceId!, id!),
    enabled: Boolean(activeWorkspaceId && id),
  });

  const handleStatusUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeWorkspaceId || !id) return;
    setActionError(null);
    setIsUpdating(true);
    try {
      await securityApi.updateFindingStatus(activeWorkspaceId, id, {
        status,
        note: note.trim() || undefined,
      });
      setNote("");
      await queryClient.invalidateQueries({ queryKey: ["finding"] });
      await queryClient.invalidateQueries({ queryKey: ["findings"] });
      showToast({ variant: "success", title: "Finding status updated" });
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Update failed.",
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAcceptRisk = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeWorkspaceId || !id) return;
    setActionError(null);
    setIsUpdating(true);
    try {
      await securityApi.acceptFindingRisk(activeWorkspaceId, id, {
        justification: justification.trim(),
        expiresAt: new Date(expiresAt).toISOString(),
      });
      setJustification("");
      setExpiresAt("");
      await queryClient.invalidateQueries({ queryKey: ["finding"] });
      await queryClient.invalidateQueries({ queryKey: ["findings"] });
      showToast({ variant: "warning", title: "Risk acceptance recorded" });
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Risk acceptance failed.",
      );
    } finally {
      setIsUpdating(false);
    }
  };

  if (query.isLoading) return <LoadingState label="Loading finding..." />;
  if (query.isError || !query.data?.finding) {
    return (
      <ErrorState
        title="Finding not found"
        onRetry={() => navigate("/app/vulnerabilities")}
      />
    );
  }

  const f = query.data.finding;

  return (
    <div className="space-y-6">
      <PageHeader
        title={f.title}
        description={`Project: ${f.project.name} · Scanner: ${f.scanner}${f.cveId ? ` · ${f.cveId}` : ""}`}
        badge={`${f.severity} · ${f.status.replace(/_/g, " ")}`}
        actions={
          <Link
            to="/app/vulnerabilities"
            className={buttonClasses({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>
        }
      />

      {actionError && <Alert variant="danger">{actionError}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Details &amp; Remediation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="text-sf-text-secondary">{f.description}</p>
              <div className="grid gap-2 rounded-lg bg-sf-bg-subtle p-3 text-xs sm:grid-cols-2">
                <p>
                  <span className="text-sf-text-muted">File / Target:</span>{" "}
                  <code>{f.filePath ?? "—"}</code>
                </p>
                <p>
                  <span className="text-sf-text-muted">Line:</span>{" "}
                  <code>{f.lineNumber ?? "—"}</code>
                </p>
                <p>
                  <span className="text-sf-text-muted">Package:</span>{" "}
                  <code>{f.packageName ?? "—"}</code>
                </p>
                <p>
                  <span className="text-sf-text-muted">Detected:</span>{" "}
                  {new Date(f.detectedAt).toLocaleString()}
                </p>
              </div>
              {f.remediation && (
                <div>
                  <p className="text-xs font-semibold text-sf-text">
                    Recommended Remediation
                  </p>
                  <p className="mt-1 text-sf-text-secondary">{f.remediation}</p>
                </div>
              )}
              {f.riskJustification && (
                <Alert variant="warning" title="Accepted Risk">
                  <p>{f.riskJustification}</p>
                  {f.riskExpiresAt && (
                    <p className="mt-1 text-xs">
                      Expires: {new Date(f.riskExpiresAt).toLocaleString()}
                    </p>
                  )}
                </Alert>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status History</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-sf-border text-sm">
                {f.statusHistory.map((h) => (
                  <li key={h.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="muted">{h.toStatus.replace(/_/g, " ")}</Badge>
                      <span className="text-xs text-sf-text-muted">
                        {new Date(h.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {h.note && (
                      <p className="mt-1 text-xs text-sf-text-secondary">{h.note}</p>
                    )}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {isDeveloperOrAdmin && (
            <Card>
              <CardHeader>
                <CardTitle>Update Status</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => void handleStatusUpdate(e)}
                  className="space-y-3"
                >
                  <FormField id="f-status" label="Status">
                    <select
                      id="f-status"
                      value={status}
                      onChange={(e) =>
                        setStatus(
                          e.target.value as "OPEN" | "IN_PROGRESS" | "RESOLVED",
                        )
                      }
                      className="h-10 w-full rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
                    >
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="RESOLVED">Resolved</option>
                    </select>
                  </FormField>
                  <FormField id="f-note" label="Note (optional)">
                    <Input
                      id="f-note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="PR link or remediation note"
                    />
                  </FormField>
                  <Button type="submit" size="sm" isLoading={isUpdating}>
                    Save Status
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle>Accept Risk (ADMIN)</CardTitle>
                <CardDescription>
                  Requires justification (15+ chars) and a future expiration date.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => void handleAcceptRisk(e)}
                  className="space-y-3"
                >
                  <FormField id="ar-just" label="Justification">
                    <Input
                      id="ar-just"
                      value={justification}
                      onChange={(e) => setJustification(e.target.value)}
                      placeholder="Compensating control pending upstream fix"
                      required
                    />
                  </FormField>
                  <FormField id="ar-exp" label="Expiration date">
                    <Input
                      id="ar-exp"
                      type="date"
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      required
                    />
                  </FormField>
                  <Button
                    type="submit"
                    variant="danger"
                    size="sm"
                    isLoading={isUpdating}
                  >
                    Record Risk Acceptance
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
