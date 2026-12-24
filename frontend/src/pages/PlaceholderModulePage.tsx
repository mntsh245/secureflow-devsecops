import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Alert,
  buttonClasses,
  EmptyState,
  PageHeader,
} from "../components/ui";
import type { NavItem } from "../config/navigation";

export function PlaceholderModulePage({ item }: { item: NavItem }) {
  const Icon = item.icon;

  return (
    <div className="space-y-6">
      <PageHeader
        title={item.label}
        description={item.description}
        badge={item.phase}
        actions={
          <Link
            to="/app/overview"
            className={buttonClasses({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Overview</span>
          </Link>
        }
      />

      <Alert variant="info" title={`Scheduled for ${item.phase}`}>
        This route is part of the Phase 2 application shell and responsive
        navigation. Real data, mutations, and backend authorization will be
        implemented when <strong>{item.phase}</strong> is approved.
      </Alert>

      <EmptyState
        icon={<Icon className="h-5 w-5" />}
        title={`No ${item.label.toLowerCase()} data available`}
        description="Placeholder metrics and fake records are intentionally omitted per MASTER_PROJECT_SPEC.md."
        action={
          <Link
            to="/app/overview"
            className={buttonClasses({ variant: "primary", size: "sm" })}
          >
            Check Live Platform Health
          </Link>
        }
      />
    </div>
  );
}
