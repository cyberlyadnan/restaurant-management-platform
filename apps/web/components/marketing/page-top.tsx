export function PageTop({ title, text }: { title: string; text: string }) {
  return (
    <section className="bg-[linear-gradient(180deg,var(--sidebar)_0%,var(--sidebar-deep)_100%)] text-sidebar-foreground">
      <div className="mx-auto max-w-6xl px-5 pt-14 pb-16 sm:px-8 lg:pt-20 lg:pb-20">
        <h1 className="max-w-3xl font-heading text-5xl leading-[1.02] font-semibold tracking-[-0.03em] text-white sm:text-6xl">{title}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed">{text}</p>
      </div>
    </section>
  );
}
