import {
  IconClose,
  IconDna,
  IconDocument,
  IconGrid,
  IconLeaf,
  IconReset,
  IconSliders,
  IconSpark,
  IconTimeline,
} from './Icons';

/**
 * Botanical deep-forest sidebar navigation with mobile drawer support.
 */
export default function Sidebar({
  activeView,
  onSelectView,
  onViewLanding,
  onReset,
  userName,
  provenanceStatus = 'default_baseline',
  isMobileOpen,
  onCloseMobile,
}) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', Icon: IconGrid, tag: 'LIVE' },
    { id: 'nutrition', label: 'Nutrition', Icon: IconLeaf, tag: 'USDA' },
    { id: 'timeline', label: 'Timeline', Icon: IconTimeline, tag: 'LIVE' },
    { id: 'simulator', label: 'Simulator', Icon: IconSliders, tag: 'P2' },
    { id: 'reports', label: 'Reports', Icon: IconDocument, tag: 'P2' },
    { id: 'coach', label: 'AI Coach', Icon: IconSpark, tag: 'P2' },
  ];

  const handleSelect = (viewId) => {
    onSelectView(viewId);
    onCloseMobile?.();
  };

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-obsidian/60 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-3 left-3 z-40 flex w-68 shrink-0 flex-col justify-between rounded-3xl bg-forest p-5 text-ivory shadow-xl transition-transform duration-300 lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-[120%]'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="mb-6 flex items-center justify-between border-b border-lime/15 pb-4">
            <button
              type="button"
              onClick={onViewLanding}
              className="flex items-center gap-3 text-left transition hover:opacity-85"
              title="Return to landing overview"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-lime/30 bg-obsidian/35 text-lime">
                <IconDna className="h-4 w-4" />
              </span>
              <div>
                <div className="text-base font-semibold tracking-tight text-ivory">
                  BioTwin <span className="font-serif italic font-normal text-lime">AI</span>
                </div>
                <div className="font-mono text-[10px] tracking-[0.14em] text-botanical/75">
                  PERSONAL TWIN
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-full p-1.5 text-botanical hover:bg-white/10 hover:text-ivory lg:hidden"
              aria-label="Close navigation menu"
            >
              <IconClose className="h-4 w-4" />
            </button>
          </div>

          {/* Active Subject Card */}
          <div className="mb-5 rounded-2xl border border-lime/15 bg-obsidian/25 px-3.5 py-3">
            <div className="flex items-center justify-between font-mono text-[10px] text-botanical/80">
              <span>ACTIVE PROFILE</span>
              <span className="flex items-center gap-1.5 text-lime">
                <span className="h-1.5 w-1.5 rounded-full bg-lime" />
                {provenanceStatus === 'user_reported'
                  ? 'USER'
                  : provenanceStatus === 'mixed'
                    ? 'MIXED'
                    : 'SAMPLE'}
              </span>
            </div>
            <div className="mt-1 truncate text-sm font-semibold text-ivory">
              {userName || 'User'}
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1" aria-label="Primary dashboard navigation">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              const ItemIcon = item.Icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                    isActive
                      ? 'bg-lime text-obsidian'
                      : 'text-botanical hover:bg-white/8 hover:text-ivory'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <ItemIcon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                      isActive
                        ? 'bg-obsidian/15 text-obsidian'
                        : item.tag === 'LIVE' || item.tag === 'USDA'
                          ? 'bg-lime/15 text-lime'
                          : 'bg-obsidian/30 text-botanical/75'
                    }`}
                  >
                    {item.tag}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Controls */}
        <div className="mt-6 space-y-2.5 border-t border-lime/15 pt-4">
          {onViewLanding && (
            <button
              type="button"
              onClick={onViewLanding}
              className="flex w-full items-center justify-center rounded-2xl border border-lime/20 px-3.5 py-2 text-xs font-medium text-botanical transition hover:border-lime/50 hover:text-ivory"
            >
              View Editorial Overview
            </button>
          )}

          <button
            type="button"
            onClick={onReset}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-ivory/15 bg-obsidian/30 px-3.5 py-2.5 text-xs font-medium text-ivory/85 transition hover:border-ivory/35 hover:bg-obsidian/50"
          >
            <IconReset className="h-3.5 w-3.5" />
            Reset Twin Data
          </button>
        </div>
      </aside>
    </>
  );
}
