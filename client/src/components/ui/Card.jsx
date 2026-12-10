// A white box with a border and a soft shadow. Most page content sits inside one.
// "as" lets us render a different tag, e.g. <Card as="section">.
function Card({ as: Tag = "div", className = "", children, ...otherProps }) {
  return (
    <Tag className={`rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6 ${className}`} {...otherProps}>
      {children}
    </Tag>
  );
}

export default Card;
