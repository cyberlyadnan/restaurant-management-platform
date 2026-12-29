import { Photo } from "@/components/kit/photo";

export function PageTop({ title, text, photo }: { title: string; text: string; photo: string }) {
  return (
    <section className="relative isolate overflow-hidden bg-sidebar text-sidebar-foreground">
      <Photo name={photo} eager className="absolute inset-0 -z-20 size-full" />
      <div className="absolute inset-0 -z-10 bg-sidebar/75 lg:bg-transparent lg:bg-linear-to-r lg:from-sidebar lg:from-30% lg:via-sidebar/80 lg:to-sidebar/15" />
      <div className="mx-auto max-w-6xl px-5 pt-14 pb-16 sm:px-8 lg:pt-24 lg:pb-24">
        <h1 className="max-w-3xl font-heading text-5xl leading-[1.02] font-semibold tracking-[-0.03em] text-white sm:text-6xl">{title}</h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/90">{text}</p>
      </div>
    </section>
  );
}
