import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export interface UseScrollAnimationResult {
  scrollProgressRef: MutableRefObject<number>;
  activeSection: number;
  scrollToSection: (sectionId: string) => void;
}

const SECTION_IDS = [
  'section-hero',
  'section-scoop',
  'section-waffle',
  'section-profile',
  'section-finale',
];

export function useScrollAnimation(): UseScrollAnimationResult {
  const scrollProgressRef = useRef<number>(0);
  const [activeSection, setActiveSection] = useState<number>(0);
  const lastSectionRef = useRef<number>(0);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const trigger = ScrollTrigger.create({
      trigger: '#section-hero',
      endTrigger: '#section-finale',
      start: 'top top',
      end: 'bottom bottom',
      scrub: prefersReducedMotion ? false : 0.4,
      onUpdate: (self) => {
        const progress = Math.max(0, Math.min(1, self.progress));
        scrollProgressRef.current = progress;

        let nextSection = 0;
        if (progress >= 0.84) nextSection = 4;
        else if (progress >= 0.62) nextSection = 3;
        else if (progress >= 0.39) nextSection = 2;
        else if (progress >= 0.14) nextSection = 1;

        if (nextSection !== lastSectionRef.current) {
          lastSectionRef.current = nextSection;
          setActiveSection(nextSection);
        }
      },
    });

    // Subtle editorial reveal transitions for copy blocks
    const reveals = gsap.utils.toArray<HTMLElement>('[data-reveal="copy"]');
    if (!prefersReducedMotion) {
      reveals.forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0.15, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 84%',
              toggleActions: 'play none none reverse',
            },
          }
        );
      });
    }

    return () => {
      trigger.kill();
      ScrollTrigger.getAll().forEach((st) => st.kill());
    };
  }, []);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const index = SECTION_IDS.indexOf(sectionId);
    if (index >= 0) {
      lastSectionRef.current = index;
      setActiveSection(index);
    }
  };

  return {
    scrollProgressRef,
    activeSection,
    scrollToSection,
  };
}
