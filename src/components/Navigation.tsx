import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';

export interface NavigationProps {
  activeNav: 'home' | 'story' | 'flavours' | 'contact';
  onNavigate: (targetId: string) => void;
}

const NAV_ITEMS: Array<{
  id: 'home' | 'story' | 'flavours' | 'contact';
  label: string;
  targetId: string;
}> = [
  { id: 'home', label: 'Home', targetId: 'section-hero' },
  { id: 'story', label: 'Our Story', targetId: 'section-scoop' },
  { id: 'flavours', label: 'Flavours', targetId: 'section-flavours' },
  { id: 'contact', label: 'Contact', targetId: 'section-contact' },
];

export function Navigation({ activeNav, onNavigate }: NavigationProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = (targetId: string) => {
    setMobileOpen(false);
    onNavigate(targetId);
  };

  return (
    <header
      className="fixed top-0 left-0 right-0 z-30 transition-colors duration-300"
      style={{
        backgroundColor: scrolled ? 'rgba(246, 239, 228, 0.94)' : 'rgba(246, 239, 228, 0.0)',
        borderBottom: scrolled ? '1px solid rgba(43, 27, 20, 0.12)' : '1px solid transparent',
      }}
    >
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-8 px-5 sm:px-8 lg:px-12">
        {/* Zone 1: Single-line Brand wordmark */}
        <a
          href="#section-hero"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('section-hero');
          }}
          className="font-display text-2xl font-medium tracking-[0.04em] text-[#2B1B14] whitespace-nowrap shrink-0"
        >
          Scoop Studio
        </a>

        {/* Zone 2: Clean single-line typography nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#432D22]"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.targetId}`}
              data-active={activeNav === item.id ? 'true' : 'false'}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(item.targetId);
              }}
              className="editorial-link whitespace-nowrap shrink-0 py-1 hover:text-[#2B1B14] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action (+ mobile menu toggle) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('section-scoop')}
            className="hidden sm:inline-flex items-center justify-center bg-[#2B1B14] px-5 py-2.5 text-xs font-medium tracking-[0.04em] text-[#FBF7F0] hover:bg-[#432D22] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex md:hidden items-center justify-center w-11 h-11 text-[#2B1B14] cursor-pointer"
          >
            {mobileOpen ? <X size={20} strokeWidth={1.6} /> : <Menu size={20} strokeWidth={1.6} />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#2B1B14]/12 bg-[#F6EFE4] px-5 py-4"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.targetId}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.targetId);
                }}
                className="flex items-center justify-between py-3 text-base font-medium text-[#2B1B14] border-b border-[#2B1B14]/10 last:border-b-0"
              >
                <span>{item.label}</span>
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={() => handleLinkClick('section-scoop')}
            className="mt-4 w-full bg-[#2B1B14] px-5 py-3 text-sm font-medium text-[#FBF7F0] hover:bg-[#432D22] transition-colors cursor-pointer"
          >
            Explore the Experience
          </button>
        </nav>
      )}
    </header>
  );
}
