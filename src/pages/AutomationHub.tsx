import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Key, Plus, Workflow } from 'lucide-react';
import { ApiKeyRecord, WebhookEndpoint, WorkflowRule } from '../types';
import { enterpriseService } from '../services/enterpriseService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/common/PageHeader';
import { WorkflowsPanel } from '../components/automation/WorkflowsPanel';
import { WorkflowModal } from '../components/automation/WorkflowModal';
import { ApiIntegrationsPanel } from '../components/automation/ApiIntegrationsPanel';

export const AutomationHub: React.FC = () => {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState<'workflows' | 'api'>(() =>
    searchParams.get('tab') === 'api' ? 'api' : 'workflows'
  );
  const [workflows, setWorkflows] = useState<WorkflowRule[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookEndpoint[]>([]);
  const [highlightedWfId, setHighlightedWfId] = useState<string | null>(null);
  const [isWfOpen, setIsWfOpen] = useState(false);

  const canManageWorkflows = hasPermission('workflows.manage');
  const canManageIntegrations = hasPermission('integrations.manage');

  const loadAll = useCallback(async () => {
    try {
      if (canManageWorkflows) {
        const wfRes = await enterpriseService.getWorkflows();
        if (wfRes.success && Array.isArray(wfRes.data)) setWorkflows(wfRes.data);
      }
      if (canManageIntegrations) {
        const [kRes, wRes] = await Promise.all([
          enterpriseService.getApiKeys(),
          enterpriseService.getWebhooks(),
        ]);
        if (kRes.success && Array.isArray(kRes.data)) setApiKeys(kRes.data);
        if (wRes.success && Array.isArray(wRes.data)) setWebhooks(wRes.data);
      }
    } catch {
      // Ignore unauthorized sections
    }
  }, [canManageWorkflows, canManageIntegrations]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    const openId = searchParams.get('open');
    if (paramTab === 'api' && canManageIntegrations) setTab('api');
    else if (paramTab === 'workflows') setTab('workflows');

    if (openId) {
      setTab('workflows');
      setHighlightedWfId(openId);
      const next = new URLSearchParams(searchParams);
      next.delete('open');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, canManageIntegrations]);

  const handleToggleWorkflow = useCallback(
    async (wf: WorkflowRule) => {
      await enterpriseService.updateWorkflow(wf.id, { enabled: !wf.enabled });
      await loadAll();
    },
    [loadAll]
  );

  const handleExecuteWorkflow = useCallback(
    async (wf: WorkflowRule) => {
      await enterpriseService.executeWorkflow(wf.id);
      showToast(`Executed "${wf.name}"`, 'success');
      await loadAll();
    },
    [loadAll, showToast]
  );

  const handleDeleteWorkflow = useCallback(
    async (id: string) => {
      await enterpriseService.deleteWorkflow(id);
      await loadAll();
    },
    [loadAll]
  );

  return (
    <div className="space-y-6 w-full min-w-0">
      <PageHeader
        title="Workflow Automation & API Hub"
        subtitle="Configure event-driven CRM workflows, scoped REST API keys, and outbound webhooks."
        badge="Enterprise Ops"
        actions={
          canManageWorkflows ? (
            <button
              type="button"
              onClick={() => setIsWfOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Workflow Rule</span>
            </button>
          ) : null
        }
      />

      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          type="button"
          onClick={() => setTab('workflows')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
            tab === 'workflows' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Workflow className="w-4 h-4" />
          <span>Workflow Rules ({workflows.length})</span>
        </button>
        {canManageIntegrations && (
          <button
            type="button"
            onClick={() => setTab('api')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'api' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Key className="w-4 h-4" />
            <span>API Keys &amp; Webhooks</span>
          </button>
        )}
      </div>

      {tab === 'workflows' ? (
        <WorkflowsPanel
          workflows={workflows}
          highlightedId={highlightedWfId}
          onToggle={handleToggleWorkflow}
          onExecute={handleExecuteWorkflow}
          onDelete={handleDeleteWorkflow}
        />
      ) : (
        <ApiIntegrationsPanel apiKeys={apiKeys} webhooks={webhooks} onRefresh={loadAll} />
      )}

      <WorkflowModal
        isOpen={isWfOpen}
        onClose={() => setIsWfOpen(false)}
        onCreated={loadAll}
      />
    </div>
  );
};
