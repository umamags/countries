// Suggested videos for a country or state.
// Items can be:
//   - a plain title string (no playback)
//   - { title, video_id }  -> plays in the in-app modal (country files)
//   - { title, link, channel? } -> opens the link in a new tab (state files,
//     or any item with a video_id that could not be parsed)
export default function VideoList({ items, onPlay }) {
  if (!items || items.length === 0) return null
  return (
    <section className="detail-section">
      <h3>Suggested Videos</h3>
      <ul className="plain-list">
        {items.map((item, i) => {
          const title = typeof item === 'string' ? item : item.title
          const videoId = typeof item === 'string' ? null : item.video_id
          const link = typeof item === 'string' ? null : item.link
          const channel = typeof item === 'string' ? null : item.channel
          return (
            <li key={i}>
              {videoId ? (
                <button type="button" className="video-link" onClick={() => onPlay({ title, videoId })}>
                  ▶ {title}
                </button>
              ) : link ? (
                <a className="video-link" href={link} target="_blank" rel="noopener noreferrer">
                  ▶ {title}
                </a>
              ) : (
                title
              )}
              {channel ? <span className="video-channel"> — {channel}</span> : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
