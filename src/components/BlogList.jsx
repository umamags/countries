// Living-in blogs for a country or state. Each item: { header, description, link, translated_link }.
export default function BlogList({ items }) {
  if (!items || items.length === 0) return null
  return (
    <section className="detail-section">
      <h3>Living-in Blogs</h3>
      <ul className="plain-list blog-list">
        {items.map((blog, i) => (
          <li key={i}>
            <a className="blog-link" href={blog.link} target="_blank" rel="noopener noreferrer">
              {blog.header}
            </a>
            {blog.translated_link ? (
              <>
                {' '}
                <a
                  className="blog-translated"
                  href={blog.translated_link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  (translated)
                </a>
              </>
            ) : null}
            <p className="blog-description">{blog.description}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
