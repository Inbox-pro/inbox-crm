import React, { useState } from 'react';
import { SegmentCriteria } from '../../types';
import { marketingService } from '../../services/marketingService';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../common/Modal';

interface SegmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => Promise<void> | void;
}

export const SegmentModal: React.FC<SegmentModalProps> = React.memo(({ isOpen, onClose, onCreated }) => {
  const { showToast } = useToast();
  const [segName, setSegName] = useState('');
  const [segDesc, setSegDesc] = useState('');
  const [criteria, setCriteria] = useState<SegmentCriteria>({ entity: 'Lead', minLeadScore: 70 });
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePreviewSegment = async () => {
    try {
      const res = await marketingService.previewSegment(criteria);
      if (res.success && res.data) {
        setPreviewCount(res.data.count);
      }
    } catch {
      showToast('Unable to preview segment audience', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!segName.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await marketingService.createSegment({
        name: segName.trim(),
        description: segDesc.trim(),
        criteria,
      });
      if (res.success && res.data) {
        showToast(`Created segment "${res.data.name}" (${res.data.matchedCount} matched)`, 'success');
        setSegName('');
        setSegDesc('');
        setPreviewCount(null);
        onClose();
        await onCreated();
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to create segment', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Customer Segment"
      subtitle="Filter Contacts, Leads, or Companies dynamically."
    >
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <input
          type="text"
          required
          value={segName}
          onChange={(e) => setSegName(e.target.value)}
          placeholder="Segment Name (e.g., Qualified Fintech Leads)"
          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
        />
        <input
          type="text"
          value={segDesc}
          onChange={(e) => setSegDesc(e.target.value)}
          placeholder="Description"
          className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
        />
        <div className="grid grid-cols-2 gap-3">
          <select
            value={criteria.entity}
            onChange={(e) => {
              setPreviewCount(null);
              setCriteria({ ...criteria, entity: e.target.value as SegmentCriteria['entity'] });
            }}
            className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          >
            <option value="Lead">Lead</option>
            <option value="Contact">Contact</option>
            <option value="Company">Company</option>
          </select>
          <input
            type="number"
            min={0}
            max={100}
            value={criteria.minLeadScore ?? ''}
            onChange={(e) => {
              setPreviewCount(null);
              setCriteria({
                ...criteria,
                minLeadScore: e.target.value ? Number(e.target.value) : undefined,
              });
            }}
            placeholder="Min Lead Score (0-100)"
            className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="text"
            value={criteria.status || ''}
            onChange={(e) => {
              setPreviewCount(null);
              setCriteria({ ...criteria, status: e.target.value || undefined });
            }}
            placeholder="Status (e.g., Qualified, Customer)"
            className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
          <input
            type="text"
            value={criteria.industry || ''}
            onChange={(e) => {
              setPreviewCount(null);
              setCriteria({ ...criteria, industry: e.target.value || undefined });
            }}
            placeholder="Industry keyword (optional)"
            className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
        </div>
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={handlePreviewSegment}
            className="text-blue-600 hover:underline font-semibold cursor-pointer"
          >
            Preview Audience Match {previewCount !== null ? `(${previewCount} matched)` : ''}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Saving...' : 'Save Segment'}
          </button>
        </div>
      </form>
    </Modal>
  );
});
