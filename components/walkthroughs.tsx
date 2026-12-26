import Link from "next/link";

const recordings = [
  {
    id: "walkthrough",
    file: "approve-and-decline",
    poster: "approve-and-decline.jpg",
    name: "What changed in the chart?",
    description: "Follow two decisions in the scripted demo. An independent read of the local HAPI server shows which measurement was saved.",
    transcript: "/docs/quickstart#recorded-approval-and-cancellation",
    uploadDate: "2026-11-06",
    duration: "PT1M30S",
    length: "1:30",
  },
  {
    id: "grok-walkthrough",
    file: "grok-work",
    poster: "grok-work.png",
    name: "A follow-up drafted in Grok Bot",
    description: "Edited screenshots from the private Work pilot show Grok drafting a task and retrieving the receipt after human approval. No patient was contacted.",
    transcript: "/docs/grok-bot#recorded-grok-walkthrough",
    uploadDate: "2026-10-25",
    duration: "PT43S",
    length: "0:43",
  },
];

export function Walkthroughs() {
  return (
    <section className="border-b">
      <div className="container py-14 sm:py-18">
        <h2 className="section-heading">Watch the demos</h2>
        <div className="mt-8 grid gap-10 md:grid-cols-2">
          {recordings.map(({ id, file, poster, transcript, length, ...details }) => {
            const video = {
              "@context": "https://schema.org",
              "@type": "VideoObject",
              ...details,
              inLanguage: "en",
              thumbnailUrl: `https://www.lastehr.com/demo/${poster}`,
              contentUrl: `https://www.lastehr.com/demo/${file}.mp4`,
            };
            return (
              <figure key={id} id={id} className="min-w-0">
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(video).replace(/</g, "\\u003c") }} />
                <video
                  className="aspect-video w-full rounded-lg border bg-black"
                  controls playsInline preload="none" width={1920} height={1080}
                  poster={`/demo/${poster}`} aria-label={details.name}
                >
                  <source src={`/demo/${file}.mp4`} type="video/mp4" />
                  <track kind="captions" src={`/demo/${file}.vtt`} srcLang="en" label="English" />
                  <a href={`/demo/${file}.mp4`}>Download video</a>
                </video>
                <figcaption className="mt-5">
                  <h3 className="text-xl font-semibold tracking-tight">{details.name}</h3>
                  <p className="mt-2 leading-7 text-muted-foreground">{details.description}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <span className="font-mono text-xs text-muted-foreground">{length} · Synthetic</span>
                    <Link href={transcript} className="text-link">Transcript</Link>
                    <a href={`/demo/${file}.proof.json`} className="text-link">Evidence (JSON)</a>
                  </div>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
