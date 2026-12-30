/*
 * Shows the auth page's supporting photo, headline and required credit.
 * The image is independent of the layout reference's branding and artwork.
 * It appears on wide screens beside the login or signup form card.
 */
import Image from "next/image";

export function AuthHero() {
  return (
    <aside className="relative hidden h-full overflow-hidden rounded-xl bg-foreground lg:block">
      <Image
        src="https://images.unsplash.com/photo-1767334850102-b37f04d4e2b0?auto=format&fit=crop&w=1600&q=80"
        alt="A hand holding a smartphone against a dark background"
        width={1200}
        height={1600}
        sizes="50vw"
        priority
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-foreground/35" aria-hidden="true" />
      <div className="absolute inset-x-0 top-0 p-8 text-primary-foreground xl:p-12">
        <p className="text-sm">Hookrelay</p>
        <h2 className="mt-12 max-w-md text-3xl font-semibold leading-tight xl:text-4xl">
          Keep every webhook in view.
        </h2>
      </div>
      <p className="absolute bottom-6 right-8 text-xs text-primary-foreground xl:right-12">
        Photo by Mahesh Ranaweera on Unsplash
      </p>
    </aside>
  );
}
