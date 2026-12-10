import SectionBlock from "./SectionBlock.jsx";

// FAQs: each question opens and closes on click.
// <details> does this in the browser itself, so we need no state and no JavaScript.
function FaqsSection({ section }) {
  const { items } = section.data;

  return (
    <SectionBlock title={section.title}>
      <div className="space-y-3">
        {items.map((faq, index) => (
          <details key={index} className="rounded-xl border border-gray-200 px-4 py-3 open:bg-(--page-primary)/5 dark:border-gray-700">
            <summary className="cursor-pointer font-semibold">{faq.question}</summary>
            <p className="mt-2 whitespace-pre-line text-gray-600 dark:text-gray-300">{faq.answer}</p>
          </details>
        ))}
      </div>
    </SectionBlock>
  );
}

export default FaqsSection;
