'use client';


export default function CtaSection() {
  return (
    <section className="w-full bg-[#f3f3f3] py-16 px-6 md:px-12 lg:px-20">
      <div className="max-w-7xl mx-auto">

        {/* Banner Conteneur Sombre */}
        <div className="relative overflow-hidden bg-black rounded-3xl p-10 md:p-16 lg:p-20 border border-neutral-800 shadow-xl">

          {/* Motif Quadrillé en arrière-plan (Grid Pattern CSS) */}
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage: `
                linear-gradient(to right, #ffffff 1px, transparent 1px),
                linear-gradient(to bottom, #ffffff 1px, transparent 1px)
              `,
              backgroundSize: '40px 40px',
            }}
          />

          {/* Contenu Centré */}
          <div className="relative z-10 flex flex-col items-center justify-center text-center max-w-3xl mx-auto gap-6 ">

            {/* Titre principal */}
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Your future in tech starts this cohort.
            </h2>

            {/* Description */}
            <p className="text-neutral-400 text-base md:text-lg font-normal leading-relaxed max-w-2xl">
              Ignite Your Future Tech Fair 2026 marks the fourth consecutive edition of QAVAA Innovate's flagship international technology event.
            </p>

            {/* Bouton d'Action */}
            <div className="mt-2">
              {/* Site externe (billetterie du Tech Fair) : nouvel onglet */}
              <a
                href="https://www.ready2ignite.com/#/buyTickets/selectTickets?lang=en"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-light btn-lg"
              >
                Sign Up Free
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
