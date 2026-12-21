// Pages that are not written yet. They say so honestly instead of showing fake content.
export default function SitePage({ title }: { title: string }) {
  return (
    <section className="sp">
      <h1>{title}</h1>
      <p>This page is being written and will be added in the next update.</p>
    </section>
  );
}
