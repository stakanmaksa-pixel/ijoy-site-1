export function PageHero({ title }: { title: string; highlight?: string }) {
  return (
    <div className="shop-wrap pt-6 pb-5 sm:pt-9 sm:pb-7">
      <h1 className="shop-title wrap-anywhere">{title}</h1>
    </div>
  );
}
