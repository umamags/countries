import { useMemo, useState } from 'react'
import '../styles/LivingInCinema.css'

// Cinema-style "Living In" section: a large embedded player with a
// thumbnail rail (click a thumbnail to swap the video in place), and the
// living-in blogs below as a numbered reading list.
//
// Accepts the video shapes used across the data files:
//   - "a plain title string"            -> text-only rail entry
//   - { title, video_id }               -> country files
//   - { title, link, channel?, description? } -> state files (id parsed from link)
// Blogs: { header, description, link, language?, translated_link? }.

function parseVideoId(item) {
  if (!item || typeof item === 'string') return null
  if (item.video_id) return item.video_id
  if (item.link) {
    const match = item.link.match(
      /(?:youtube\.com\/watch\?[^#]*v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/,
    )
    if (match) return match[1]
  }
  return null
}

function normalizeVideo(item) {
  if (typeof item === 'string') {
    return { title: item, videoId: null, link: null, channel: null, description: null }
  }
  return {
    title: item.title || 'Untitled video',
    videoId: parseVideoId(item),
    link: item.link || null,
    channel: item.channel || null,
    description: item.description || null,
  }
}

function domainOf(link) {
  try {
    return new URL(link).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

export default function LivingInCinema({ blogs, videos }) {
  const vids = useMemo(() => (videos || []).map(normalizeVideo), [videos])
  const playable = vids.filter((v) => v.videoId)
  const [selectedId, setSelectedId] = useState(null)
  const [started, setStarted] = useState(false)
  const current = playable.find((v) => v.videoId === selectedId) || playable[0] || null
  const blogItems = blogs || []

  if (!current && vids.length === 0 && blogItems.length === 0) return null

  function pick(video) {
    setSelectedId(video.videoId)
    setStarted(true)
  }

  return (
    <section className="detail-section cinema">
      <h3>Living In</h3>

      {current && (
        <div className="cinema-stage">
          <div className="cinema-main">
            <div className="cinema-frame">
              <iframe
                key={current.videoId}
                src={`https://www.youtube.com/embed/${current.videoId}${started ? '?autoplay=1' : ''}`}
                title={current.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="cinema-now">
              <p className="cinema-now-title">{current.title}</p>
              {current.channel ? <p className="cinema-now-channel">{current.channel}</p> : null}
              {current.description ? <p className="cinema-now-desc">{current.description}</p> : null}
              <a
                className="cinema-yt-link"
                href={`https://www.youtube.com/watch?v=${current.videoId}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Watch on YouTube ↗
              </a>
            </div>
          </div>

          <ul className="cinema-rail">
            {vids.map((video, i) => {
              if (video.videoId) {
                const isActive = current && video.videoId === current.videoId
                return (
                  <li key={i}>
                    <button
                      type="button"
                      className={`cinema-thumb${isActive ? ' is-active' : ''}`}
                      onClick={() => pick(video)}
                      aria-label={`Play: ${video.title}`}
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`}
                        alt=""
                        loading="lazy"
                      />
                      <span className="cinema-thumb-meta">
                        <span className="cinema-thumb-title">{video.title}</span>
                        {video.channel ? (
                          <span className="cinema-thumb-channel">{video.channel}</span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                )
              }
              if (video.link) {
                return (
                  <li key={i}>
                    <a
                      className="cinema-thumb"
                      href={video.link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span className="cinema-thumb-placeholder">▶</span>
                      <span className="cinema-thumb-meta">
                        <span className="cinema-thumb-title">{video.title}</span>
                        {video.channel ? (
                          <span className="cinema-thumb-channel">{video.channel}</span>
                        ) : null}
                      </span>
                    </a>
                  </li>
                )
              }
              return (
                <li key={i} className="cinema-thumb-text">
                  {video.title}
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {blogItems.length > 0 && (
        <>
          <h4 className="cinema-blogs-heading">Living-in Blogs</h4>
          <ol className="cinema-blogs">
            {blogItems.map((blog, i) => {
              const domain = domainOf(blog.link)
              return (
                <li key={i} className="cinema-blog">
                  <span className="cinema-blog-num">{i + 1}</span>
                  <div className="cinema-blog-body">
                    <p className="cinema-blog-head">
                      <a href={blog.link} target="_blank" rel="noopener noreferrer">
                        {blog.header}
                      </a>
                      {domain ? <span className="cinema-blog-domain">{domain}</span> : null}
                      {blog.language && blog.language !== 'English' ? (
                        <span className="cinema-blog-lang">{blog.language}</span>
                      ) : null}
                    </p>
                    {blog.description ? <p className="cinema-blog-desc">{blog.description}</p> : null}
                    {blog.translated_link ? (
                      <a
                        className="cinema-blog-translated"
                        href={blog.translated_link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Read in English (translated) ↗
                      </a>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ol>
        </>
      )}
    </section>
  )
}
