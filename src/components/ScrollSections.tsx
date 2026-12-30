import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import type { CameraPresetId } from '../scene/cameraRig';

export interface ScrollSectionsProps {
  onFocusCamera: (preset: CameraPresetId) => void;
  onScrollToTop: () => void;
  onPickModelFile: () => void;
}

interface FlavourCard {
  id: string;
  chapter: string;
  name: string;
  notes: string;
  origin: string;
  imageUrl: string;
  alt: string;
  tintBg: string;
}

const FLAVOURS: FlavourCard[] = [
  {
    id: 'vanilla',
    chapter: '01',
    name: 'Madagascar Vanilla Bean',
    notes: 'Whole cured pods steeped overnight in cold pasture cream for a velvety, matte finish.',
    origin: 'Sava Region · Cold Steeped',
    imageUrl: '/src/assets/images/flavour_vanilla_bean_1798633167505.jpg',
    alt: 'Artisan Madagascar vanilla bean ice cream quenelle on travertine stone',
    tintBg: '#EAE0D2',
  },
  {
    id: 'caramel',
    chapter: '02',
    name: 'Burnt Amber Caramel',
    notes: 'Slow-darkened cane sugar balanced with cultured butter and crisp coastal sea salt flakes.',
    origin: 'Copper Kettle · Flaky Salt',
    imageUrl: '/src/assets/images/flavour_salted_caramel_1798633167997.jpg',
    alt: 'Burnt caramel ice cream swirl inside a handmade ceramic bowl',
    tintBg: '#DFCCB3',
  },
  {
    id: 'espresso',
    chapter: '03',
    name: 'Roasted Espresso Cream',
    notes: 'Single-origin dark roast folded into dense custard for lingering cocoa warmth.',
    origin: 'Small Batch · Dark Roast',
    imageUrl: '/src/assets/images/flavour_espresso_cream_1798633167966.jpg',
    alt: 'Rich espresso gelato scoop beside roasted coffee beans on sandstone',
    tintBg: '#D4C3B3',
  },
];

function FlavourImage({ item }: { item: FlavourCard }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className="flex aspect-[4/3] w-full items-center justify-center p-6 text-center"
        style={{ backgroundColor: item.tintBg }}
      >
        <span className="font-display text-2xl text-[#2B1B14]">{item.name}</span>
      </div>
    );
  }

  return (
    <div className="aspect-[4/3] w-full overflow-hidden" style={{ backgroundColor: item.tintBg }}>
      <img
        src={item.imageUrl}
        alt={item.alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
      />
    </div>
  );
}

export function ScrollSections({
  onFocusCamera,
  onScrollToTop,
  onPickModelFile,
}: ScrollSectionsProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setFormError('Please complete your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setFormError(null);
    setSubmitted(true);
  };

  return (
    <>
      {/* SECTION 2: Close-up on the ice cream scoop */}
      <section
        id="section-scoop"
        className="relative z-10 min-h-screen w-full pointer-events-none flex items-center px-5 sm:px-8 lg:px-12 py-24"
      >
        <div className="mx-auto flex w-full max-w-[1440px] justify-end">
          <div
            data-reveal="copy"
            className="pointer-events-auto max-w-md border border-[#2B1B14]/12 p-7 sm:p-9"
            style={{ backgroundColor: 'rgba(251, 247, 240, 0.90)' }}
          >
            <p className="text-xs font-medium tracking-[0.12em] text-[#8F5C2D]">
              Chapter 01 · Texture &amp; Melt
            </p>
            <h2
              className="font-display text-balance mt-3 font-normal text-[#2B1B14] leading-[1.04]"
              style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.4rem)' }}
            >
              Made to Melt Your Heart.
            </h2>
            <p className="mt-4 text-[15px] leading-[1.7] text-[#5B4438]">
              Soft diffused key light glides across the vanilla scoop and delicate melt ribbons,
              preserving the quiet, natural sheen of chilled cream without artificial glare.
            </p>
            <div className="mt-6 flex items-center gap-4 text-xs text-[#6B5347]">
              <span>Vanilla_Scoop</span>
              <span aria-hidden="true">·</span>
              <span>Melt_Drip_A–D</span>
            </div>
            <button
              type="button"
              onClick={() => onFocusCamera('scoop')}
              className="mt-6 inline-flex items-center border-b border-[#2B1B14] pb-1 text-xs font-medium tracking-[0.06em] text-[#2B1B14] hover:text-[#8F5C2D] hover:border-[#8F5C2D] transition-colors cursor-pointer"
            >
              Focus Scoop Angle
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 3: Focus on the waffle cone */}
      <section
        id="section-waffle"
        className="relative z-10 min-h-screen w-full pointer-events-none flex items-center px-5 sm:px-8 lg:px-12 py-24"
      >
        <div className="mx-auto flex w-full max-w-[1440px] justify-start">
          <div
            data-reveal="copy"
            className="pointer-events-auto max-w-md border border-[#2B1B14]/12 p-7 sm:p-9"
            style={{ backgroundColor: 'rgba(251, 247, 240, 0.90)' }}
          >
            <p className="text-xs font-medium tracking-[0.12em] text-[#8F5C2D]">
              Chapter 02 · Geometry &amp; Form
            </p>
            <h2
              className="font-display text-balance mt-3 font-normal text-[#2B1B14] leading-[1.04]"
              style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.4rem)' }}
            >
              Every Detail Matters.
            </h2>
            <p className="mt-4 text-[15px] leading-[1.7] text-[#5B4438]">
              From the crisp baked waffle lattice to the sculpted cone sleeve beneath, every
              surface is calibrated for balanced roughness, natural shadow falloff, and honest
              tactile warmth.
            </p>
            <div className="mt-6 flex items-center gap-4 text-xs text-[#6B5347]">
              <span>Waffle_Cone</span>
              <span aria-hidden="true">·</span>
              <span>Cone_Holder</span>
            </div>
            <button
              type="button"
              onClick={() => onFocusCamera('waffle')}
              className="mt-6 inline-flex items-center border-b border-[#2B1B14] pb-1 text-xs font-medium tracking-[0.06em] text-[#2B1B14] hover:text-[#8F5C2D] hover:border-[#8F5C2D] transition-colors cursor-pointer"
            >
              Inspect Waffle Angle
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 4: Complete ice cream from another angle */}
      <section
        id="section-profile"
        className="relative z-10 min-h-screen w-full pointer-events-none flex items-center px-5 sm:px-8 lg:px-12 py-24"
      >
        <div className="mx-auto flex w-full max-w-[1440px] justify-end">
          <div
            data-reveal="copy"
            className="pointer-events-auto max-w-md border border-[#2B1B14]/12 p-7 sm:p-9"
            style={{ backgroundColor: 'rgba(251, 247, 240, 0.90)' }}
          >
            <p className="text-xs font-medium tracking-[0.12em] text-[#8F5C2D]">
              Chapter 03 · Full Perspective
            </p>
            <h2
              className="font-display text-balance mt-3 font-normal text-[#2B1B14] leading-[1.04]"
              style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.4rem)' }}
            >
              Pure Happiness. One Scoop at a Time.
            </h2>
            <p className="mt-4 text-[15px] leading-[1.7] text-[#5B4438]">
              Orbit freely around the full silhouette from every vantage point. Warm rim lighting
              separates the form cleanly from the cream studio backdrop while grounded contact
              shadows anchor the pedestal.
            </p>
            <button
              type="button"
              onClick={() => onFocusCamera('orbit')}
              className="mt-6 inline-flex items-center border-b border-[#2B1B14] pb-1 text-xs font-medium tracking-[0.06em] text-[#2B1B14] hover:text-[#8F5C2D] hover:border-[#8F5C2D] transition-colors cursor-pointer"
            >
              View Rear Profile
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 5: Final 3D presentation with primary CTA */}
      <section
        id="section-finale"
        className="relative z-10 min-h-[90vh] w-full pointer-events-none flex items-end justify-center px-5 sm:px-8 lg:px-12 pb-24 sm:pb-28 pt-24"
      >
        <div
          data-reveal="copy"
          className="pointer-events-auto max-w-xl text-center border border-[#2B1B14]/12 px-7 py-9 sm:px-11 sm:py-10"
          style={{ backgroundColor: 'rgba(251, 247, 240, 0.92)' }}
        >
          <p className="text-xs font-medium tracking-[0.14em] text-[#8F5C2D]">
            The Studio Edition
          </p>
          <h2
            className="font-display text-balance mt-3 font-normal text-[#2B1B14] leading-[1.05]"
            style={{ fontSize: 'clamp(2.3rem, 4vw, 3.6rem)' }}
          >
            Crafted to Be Remembered.
          </h2>
          <p className="mt-4 text-[15px] leading-[1.68] text-[#5B4438]">
            Explore our seasonal small-batch palette or load your updated Blender export directly
            into the live lighting stage.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <a
              href="#section-flavours"
              className="inline-flex items-center justify-center bg-[#2B1B14] px-7 py-3.5 text-xs font-medium tracking-[0.08em] uppercase text-[#FBF7F0] hover:bg-[#432D22] transition-colors whitespace-nowrap shrink-0"
            >
              Explore Flavours
            </a>
            <button
              type="button"
              onClick={onPickModelFile}
              className="inline-flex items-center justify-center border border-[#2B1B14]/25 px-6 py-3.5 text-xs font-medium tracking-[0.06em] uppercase text-[#2B1B14] hover:border-[#2B1B14] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Load Custom GLB
            </button>
          </div>
        </div>
      </section>

      {/* Solid Cream Editorial Band: Flavours Collection */}
      <section
        id="section-flavours"
        className="relative z-10 w-full bg-[#FBF7F0] border-t border-[#2B1B14]/12 px-5 sm:px-8 lg:px-12 py-24 sm:py-32"
      >
        <div className="mx-auto max-w-[1200px]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#2B1B14]/12 pb-8">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] text-[#8F5C2D]">
                Tasting Collection
              </p>
              <h2
                className="font-display text-balance mt-3 font-normal text-[#2B1B14] leading-[1.06]"
                style={{ fontSize: 'clamp(2.2rem, 3.8vw, 3.3rem)' }}
              >
                Signature Flavours
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-[#6B5347]">
              Three foundational profiles churned slowly each morning using organic cream and
              single-estate aromatics.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12">
            {FLAVOURS.map((flavour) => (
              <article key={flavour.id} className="group flex flex-col">
                <FlavourImage item={flavour} />
                <div className="mt-5 flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-2xl font-medium text-[#2B1B14]">
                    {flavour.name}
                  </h3>
                  <span className="text-xs text-[#8F5C2D] tabular-nums shrink-0">
                    {flavour.chapter}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#6B5347]">{flavour.origin}</p>
                <p className="mt-3 text-sm leading-[1.68] text-[#5B4438]">
                  {flavour.notes}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Solid Cream Editorial Band: Contact & Footer */}
      <section
        id="section-contact"
        className="relative z-10 w-full bg-[#F6EFE4] border-t border-[#2B1B14]/12 px-5 sm:px-8 lg:px-12 py-24 sm:py-28"
      >
        <div className="mx-auto max-w-[1200px]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-[0.14em] text-[#8F5C2D]">
                Private Tastings &amp; Inquiries
              </p>
              <h2
                className="font-display text-balance mt-3 font-normal text-[#2B1B14] leading-[1.06]"
                style={{ fontSize: 'clamp(2.2rem, 3.6vw, 3.2rem)' }}
              >
                Visit the Studio
              </h2>
              <p className="mt-5 text-[15px] leading-[1.7] text-[#5B4438]">
                Whether you are curating a private event, commissioning a bespoke flavour, or
                simply sharing feedback on our craft, we would love to hear from you.
              </p>

              <dl className="mt-8 space-y-4 border-t border-[#2B1B14]/12 pt-6 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#6B5347]">Hours</dt>
                  <dd className="text-[#2B1B14] tabular-nums">Tue – Sun · 11:00 – 20:00</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#6B5347]">Email</dt>
                  <dd className="text-[#2B1B14]">hello@scoopstudio.example</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#6B5347]">Atelier</dt>
                  <dd className="text-[#2B1B14]">14 Mercer Lane, Portland</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-7">
              {submitted ? (
                <div
                  role="status"
                  className="border border-[#2B1B14]/15 bg-[#FBF7F0] p-8 sm:p-10"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center border border-[#B57A42] text-[#8F5C2D]">
                    <Check size={18} strokeWidth={1.8} />
                  </div>
                  <h3 className="font-display mt-5 text-3xl text-[#2B1B14]">
                    Thank you, {name.trim()}.
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#5B4438]">
                    Your message has been recorded for our studio team. We will reply to{' '}
                    <span className="font-medium text-[#2B1B14]">{email.trim()}</span> shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setName('');
                      setEmail('');
                      setMessage('');
                    }}
                    className="mt-6 border-b border-[#2B1B14] pb-1 text-xs font-medium tracking-[0.06em] text-[#2B1B14] hover:text-[#8F5C2D] hover:border-[#8F5C2D] transition-colors cursor-pointer"
                  >
                    Send Another Note
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="border border-[#2B1B14]/12 bg-[#FBF7F0] p-7 sm:p-10 space-y-6"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-medium tracking-[0.06em] text-[#432D22]"
                      >
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Clara Bennett"
                        className="mt-2 w-full border-b border-[#2B1B14]/25 bg-transparent py-2.5 text-sm text-[#2B1B14] placeholder:text-[#6B5347]/60 focus:border-[#B57A42] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-medium tracking-[0.06em] text-[#432D22]"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="clara@example.com"
                        className="mt-2 w-full border-b border-[#2B1B14]/25 bg-transparent py-2.5 text-sm text-[#2B1B14] placeholder:text-[#6B5347]/60 focus:border-[#B57A42] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-medium tracking-[0.06em] text-[#432D22]"
                    >
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your tasting request or collaboration."
                      className="mt-2 w-full resize-none border-b border-[#2B1B14]/25 bg-transparent py-2.5 text-sm text-[#2B1B14] placeholder:text-[#6B5347]/60 focus:border-[#B57A42] focus:outline-none"
                    />
                  </div>

                  {formError && (
                    <p role="alert" className="text-xs font-medium text-[#9A3412]">
                      {formError}
                    </p>
                  )}

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center bg-[#2B1B14] px-8 py-3.5 text-xs font-medium tracking-[0.08em] uppercase text-[#FBF7F0] hover:bg-[#432D22] transition-colors cursor-pointer"
                    >
                      Send Inquiry
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Quiet editorial footer */}
          <footer className="mt-20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-[#2B1B14]/12 pt-8 text-xs text-[#6B5347]">
            <p className="font-display text-lg text-[#2B1B14]">Scoop Studio</p>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={onScrollToTop}
                className="editorial-link text-[#432D22] hover:text-[#2B1B14] transition-colors cursor-pointer"
              >
                Back to Top
              </button>
              <span aria-hidden="true">·</span>
              <span>© 2026 Scoop Studio</span>
            </div>
          </footer>
        </div>
      </section>
    </>
  );
}
