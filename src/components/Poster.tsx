export default function Poster() {
  return (
    <div id="hq-poster" className="poster-layer" aria-hidden="true">
      <picture>
        <source srcSet="/poster/landing-night.avif" type="image/avif" />
        <source
          srcSet="/poster/landing-night-800.webp 800w, /poster/landing-night.webp 1600w"
          sizes="100vw"
          type="image/webp"
        />
        <img
          src="/poster/landing-night.webp"
          alt=""
          width={1600}
          height={900}
          className="poster-img poster-img--night"
          decoding="async"
        />
      </picture>
      <picture>
        <source srcSet="/poster/walk-day.avif" type="image/avif" />
        <source
          srcSet="/poster/walk-day-800.webp 800w, /poster/walk-day.webp 1600w"
          sizes="100vw"
          type="image/webp"
        />
        <img
          src="/poster/walk-day.webp"
          alt=""
          width={1600}
          height={900}
          className="poster-img poster-img--day"
          decoding="async"
        />
      </picture>
    </div>
  );
}
