import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, Download, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Badge,
  Button,
  buttonClasses,
  DataTable,
  EmptyState,
  ErrorState,
  FormField,
  LoadingState,
  Modal,
  PageHeader,
  type ColumnDef,
} from "../../components/ui";
import { useToast } from "../../context/ToastContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { ApiError } from "../../services/api";
import {
  securityApi,
  type ReportFormat,
  type ReportRecord,
  type ReportType,
} from "../../services/security";

export function ReportsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const {
    activeWorkspace,
    activeWorkspaceId,
    isDeveloperOrAdmin,
    isLoading: wsLoading,
  } = useWorkspace();

  const [genOpen, setGenOpen] = useState(false);
  const [type, setType] = useState<ReportType>("SECURITY_SUMMARY");
  const [format, setFormat] = useState<ReportFormat>("PDF");
  const [isGenerating, setIsGenerating] = useState(false);

  const reportsQuery = useQuery({
    queryKey: ["reports", activeWorkspaceId],
    queryFn: () => securityApi.listReports(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  const handleGenerate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeWorkspaceId) return;
    setIsGenerating(true);
    try {
      await securityApi.generateReport(activeWorkspaceId, { type, format });
      setGenOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      showToast({ variant: "success", title: "Report generated" });
    } catch (err) {
      showToast({
        variant: "danger",
        title: "Failed to generate report",
        description: err instanceof ApiError ? err.message : undefined,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  if (wsLoading) return <LoadingState label="Loading workspace..." />;
  if (!activeWorkspace) {
    return (
      <div className="space-y-6">
        <PageHeader title="Reports" description="Export security and pipeline reports." />
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="Create a workspace first"
          description="Reports are generated per workspace."
          action={<Link to="/onboarding" className={buttonClasses()}>Start Onboarding</Link>}
        />
      </div>
    );
  }

  const columns: ColumnDef<ReportRecord>[] = [
    {
      key: "type",
      header: "Type",
      render: (r) => (
        <span className="font-medium text-sf-text">
          {r.type.replace(/_/g, " ")}
        </span>
      ),
    },
    {
      key: "format",
      header: "Format",
      render: (r) => <Badge variant="primary">{r.format}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge dot variant={r.status === "COMPLETED" ? "success" : "muted"}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: "requestedBy",
      header: "Requested By",
      render: (r) => <span className="text-xs">{r.requestedBy.name}</span>,
    },
    {
      key: "createdAt",
      header: "Generated",
      render: (r) => (
        <span className="text-xs text-sf-text-muted">
          {new Date(r.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      key: "download",
      header: "",
      className: "text-right",
      render: (r) => (
        <Button
          variant="outline"
          size="sm"
          leftIcon={<Download className="h-3.5 w-3.5" />}
          onClick={() => {
            if (!activeWorkspaceId) return;
            void securityApi
              .downloadReport(activeWorkspaceId, r.id)
              .catch(() =>
                showToast({ variant: "danger", title: "Download failed" }),
              );
          }}
        >
          Download
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description={`Export PDF, CSV, and JSON reports from live data in ${activeWorkspace.name}.`}
        badge="Phase 8 · Live"
        actions={
          isDeveloperOrAdmin ? (
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setGenOpen(true)}
            >
              Generate Report
            </Button>
          ) : undefined
        }
      />

      {reportsQuery.isLoading ? (
        <LoadingState label="Loading reports..." />
      ) : reportsQuery.isError ? (
        <ErrorState
          title="Unable to load reports"
          onRetry={() => void reportsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={reportsQuery.data?.reports ?? []}
          rowKey={(r) => r.id}
          caption="Generated reports"
          emptyState={
            <EmptyState
              icon={<BarChart3 className="h-5 w-5" />}
              title="No reports generated yet"
              description="Generate a security, vulnerability, pipeline, or deployment report in PDF, CSV, or JSON format."
            />
          }
        />
      )}

      <Modal
        open={genOpen}
        onClose={() => setGenOpen(false)}
        title="Generate report"
      >
        <form onSubmit={(e) => void handleGenerate(e)} className="space-y-4">
          <FormField id="rep-type" label="Report type">
            <select
              id="rep-type"
              value={type}
              onChange={(e) => setType(e.target.value as ReportType)}
              className="h-10 w-full rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
            >
              <option value="SECURITY_SUMMARY">Security Summary</option>
              <option value="VULNERABILITY">Vulnerability Report</option>
              <option value="PIPELINE">Pipeline Report</option>
              <option value="DEPLOYMENT">Deployment Report</option>
              <option value="PROJECT_SECURITY">Project Security Report</option>
              <option value="MONTHLY_TREND">Monthly Trend Report</option>
            </select>
          </FormField>
          <FormField id="rep-fmt" label="Format">
            <select
              id="rep-fmt"
              value={format}
              onChange={(e) => setFormat(e.target.value as ReportFormat)}
              className="h-10 w-full rounded-lg border border-sf-border bg-sf-surface px-3 text-sm text-sf-text"
            >
              <option value="PDF">PDF</option>
              <option value="CSV">CSV</option>
              <option value="JSON">JSON</option>
            </select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setGenOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isGenerating}>
              Generate
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
