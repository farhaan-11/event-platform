// The frame every section shares: a line on top, and the title in the theme color.

function SectionBlock({ title, children }) {
  return (
    <section className="border-t border-gray-200 py-10 dark:border-gray-700">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h2 className="mb-4 text-2xl font-bold text-(--page-primary)">{title}</h2>
        {children}
      </div>
    </section>
  );
}

export default SectionBlock;
