// The frame every section shares: a white card with a small bar in the theme color before the title.
// The page puts it inside a column, so the page decides the width.

function SectionBlock({ title, children }) {
  return (
    <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8 dark:border-gray-700 dark:bg-gray-800/60">
      <h2 className="mb-5 flex items-center gap-3 text-xl font-bold sm:text-2xl">
        <span className="h-6 w-1.5 rounded-full bg-(--page-primary)" aria-hidden="true" />
        {title}
      </h2>
      {children}
    </section>
  );
}

export default SectionBlock;
