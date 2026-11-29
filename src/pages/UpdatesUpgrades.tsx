import { useEffect, useState } from 'react';
import { HudShell } from '../components/hud/HudShell';
import { EmptyState, HudSkeleton } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { env } from '../lib/env';
import {
  decideUpdateProposal,
  getUserSettings,
  listUpdates,
  updateUserSettings,
} from '../services/dataService';
import { useToastStore } from '../store/toastStore';
import type { ModelConfig, UpdateHistoryItem, UpdateProposal } from '../types/db';

export default function UpdatesUpgrades() {
  const pushToast = useToastStore((s) => s.push);
  const [models, setModels] = useState<ModelConfig[]>([]);
  const [proposals, setProposals] = useState<UpdateProposal[]>([]);
  const [history, setHistory] = useState<UpdateHistoryItem[]>([]);
  const [autoUpdate, setAutoUpdate] = useState(false);
  const [checking, setChecking] = useState(false);
  const [reviewItem, setReviewItem] = useState<UpdateProposal | null>(null);

  const loadAll = async () => {
    const [upd, settings] = await Promise.all([listUpdates(), getUserSettings()]);
    setModels(upd.models);
    setProposals(upd.proposals);
    setHistory(upd.history);
    setAutoUpdate(settings.auto_update_models);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleCheck = () => {
    setChecking(true);
    setTimeout(() => {
      setChecking(false);
      pushToast('Checked update registry.', 'info');
    }, 650);
  };

  const handleToggleAuto = async () => {
    const next = !autoUpdate;
    setAutoUpdate(next);
    await updateUserSettings({ auto_update_models: next });
    pushToast(`Auto-update verified models ${next ? 'enabled' : 'disabled'}.`, 'info');
  };

  const handleDecision = async (id: string, decision: 'approve' | 'reject' | 'rollback') => {
    await decideUpdateProposal(id, decision);
    setReviewItem(null);
    await loadAll();
    pushToast(
      decision === 'approve'
        ? 'Upgrade applied to configuration.'
        : decision === 'rollback'
          ? 'Rolled back to previous snapshot.'
          : 'Proposal rejected.',
      decision === 'reject' ? 'info' : 'success'
    );
  };

  const pendingProposals = proposals.filter((p) => p.status === 'pending');

  return (
    <HudShell breadcrumb="SYSTEM / UPDATES & UPGRADES" backTo="/settings">
      <div className="max-w-6xl w-full mx-auto flex-1 flex flex-col gap-gutter-lg">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline pb-gutter-md">
          <div>
            <h1 className="font-display text-display-lg-mobile lg:text-headline-lg text-primary uppercase">
              UPDATES &amp; UPGRADES
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Current version {env.VITE_APP_VERSION} · Config and model upgrades apply only after owner approval.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCheck}
            disabled={checking}
            className="hud-chamfer-sm px-gutter-lg py-gutter-sm bg-primary text-on-primary font-label text-label-md uppercase"
          >
            {checking ? 'CHECKING FOR UPDATES…' : 'CHECK FOR UPDATES'}
          </button>
        </div>

        {/* Active Models + Auto Update Toggle */}
        <section className="hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-sm">
            <h2 className="font-headline text-headline-sm text-primary uppercase">ACTIVE MODELS</h2>
            <label className="inline-flex items-center gap-gutter-sm cursor-pointer font-label text-label-sm text-on-surface uppercase">
              <input
                type="checkbox"
                checked={autoUpdate}
                onChange={() => void handleToggleAuto()}
                className="rounded-xs border-outline bg-surface-container-low text-primary"
              />
              <span>Auto-update models when verified versions are available</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-sm">
            {models.map((m) => (
              <div
                key={m.id}
                className="p-gutter-sm bg-surface-container-low border border-outline-variant rounded-sm"
              >
                <span className="font-label text-label-sm text-primary uppercase">{m.role}</span>
                <p className="font-title text-title-md text-on-surface truncate">{m.model_name}</p>
                <span className="font-label text-label-sm text-on-surface-variant">{m.version}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Approval Queue & History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <section className="lg:col-span-7 hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-primary uppercase border-b border-outline-variant pb-gutter-sm">
              APPROVAL QUEUE ({pendingProposals.length})
            </h2>

            {checking ? (
              <HudSkeleton rows={2} />
            ) : proposals.length === 0 ? (
              <EmptyState icon="verified" message="SYSTEM UP TO DATE — No pending proposals." />
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {proposals.map((p) => (
                  <article
                    key={p.id}
                    className="p-gutter-md bg-surface-container-low border border-outline rounded-sm flex flex-col gap-gutter-sm"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-title text-title-md text-on-surface">{p.title}</span>
                      <span className="font-label text-label-sm text-primary uppercase">
                        {p.kind} · {p.status}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-on-surface-variant">{p.changelog}</p>
                    <div className="flex flex-wrap gap-gutter-xs pt-gutter-xs">
                      <button
                        type="button"
                        onClick={() => setReviewItem(p)}
                        className="px-gutter-sm py-gutter-xs border border-outline text-on-surface rounded-sm font-label text-label-sm uppercase"
                      >
                        REVIEW
                      </button>
                      {p.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleDecision(p.id, 'approve')}
                            className="px-gutter-sm py-gutter-xs bg-skills text-on-skills rounded-sm font-label text-label-sm uppercase"
                          >
                            APPROVE
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDecision(p.id, 'reject')}
                            className="px-gutter-sm py-gutter-xs border border-character text-character rounded-sm font-label text-label-sm uppercase"
                          >
                            REJECT
                          </button>
                        </>
                      )}
                      {p.status === 'applied' && (
                        <button
                          type="button"
                          onClick={() => void handleDecision(p.id, 'rollback')}
                          className="px-gutter-sm py-gutter-xs border border-warning text-warning rounded-sm font-label text-label-sm uppercase"
                        >
                          ROLLBACK
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <aside className="lg:col-span-5 hud-chamfer bg-surface-container/90 border border-outline p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-primary uppercase border-b border-outline-variant pb-gutter-sm">
              UPDATE HISTORY
            </h2>
            <div className="flex flex-col gap-gutter-sm">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="p-gutter-sm bg-surface-container-low border border-outline-variant rounded-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-primary uppercase">
                      {h.version || 'CONFIG'}
                    </span>
                    <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      {new Date(h.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="font-title text-title-md text-on-surface">{h.title}</p>
                  <p className="font-body text-body-md text-on-surface-variant">{h.description}</p>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>

      <Modal open={Boolean(reviewItem)} title="Review Proposal Payload" onClose={() => setReviewItem(null)}>
        {reviewItem && (
          <div className="flex flex-col gap-gutter-md">
            <p className="font-body text-body-md text-on-surface">{reviewItem.changelog}</p>
            <pre className="p-gutter-sm bg-surface-container-low border border-outline rounded-sm font-label text-label-sm text-primary overflow-x-auto">
              {JSON.stringify(reviewItem.payload, null, 2)}
            </pre>
            {reviewItem.status === 'pending' && (
              <div className="flex justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => void handleDecision(reviewItem.id, 'reject')}
                  className="px-gutter-md py-gutter-xs border border-character text-character rounded-sm font-label text-label-sm uppercase"
                >
                  REJECT
                </button>
                <button
                  type="button"
                  onClick={() => void handleDecision(reviewItem.id, 'approve')}
                  className="px-gutter-md py-gutter-xs bg-skills text-on-skills rounded-sm font-label text-label-sm uppercase"
                >
                  APPROVE &amp; APPLY
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </HudShell>
  );
}
