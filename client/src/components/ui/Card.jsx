function Card({ as: Tag = "div", className = "", children, ...otherProps }) {
  return (
    <Tag className={`rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6 ${className}`} {...otherProps}>
      {children}
    </Tag>
  );
}

export default Card;
