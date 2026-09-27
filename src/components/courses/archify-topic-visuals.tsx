import Image from "next/image";
import type { Course } from "@/lib/courses-data";
import type { CourseLessonContent } from "@/lib/course-lesson-content";

export function ArchifyTopicVisuals({
  course,
  content,
}: {
  course: Course;
  content: CourseLessonContent;
}) {
  if (course.slug !== "dsa-patterns") return null;

  const base = "/diagrams/dsa-patterns/" + content.slug;

  return (
    <section id="archify-visuals" className="lesson-section">
      <div className="lesson-section-header">
        <span className="lesson-kicker">ARCHIFY VISUALS</span>
        <h2>See the pattern from two angles</h2>
        <p>
          Reconstruct the same topic as a system map and as a data flow. The visuals are generated from the exact Archify diagram engine during the site build.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <figure className="overflow-hidden rounded-2xl border border-border bg-background/30">
          <div className="border-b border-border/70 px-4 py-3">
            <span className="lesson-kicker">01 · ARCHITECTURE</span>
            <h3 className="mt-1 text-sm font-bold">Pattern structure</h3>
          </div>
          <div className="p-2 sm:p-3">
            <Image
              src={base + "/architecture.svg"}
              alt={content.title + " pattern architecture diagram"}
              width={1080}
              height={620}
              unoptimized
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="h-auto w-full"
            />
          </div>
          <figcaption className="border-t border-border/70 px-4 py-3 text-[10px] leading-5 text-muted-foreground">
            Identify the problem signal, the pattern engine, the invariant and the resulting answer path.
          </figcaption>
        </figure>

        <figure className="overflow-hidden rounded-2xl border border-border bg-background/30">
          <div className="border-b border-border/70 px-4 py-3">
            <span className="lesson-kicker">02 · DATAFLOW</span>
            <h3 className="mt-1 text-sm font-bold">State through the algorithm</h3>
          </div>
          <div className="p-2 sm:p-3">
            <Image
              src={base + "/dataflow.svg"}
              alt={content.title + " algorithm dataflow diagram"}
              width={1050}
              height={700}
              unoptimized
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="h-auto w-full"
            />
          </div>
          <figcaption className="border-t border-border/70 px-4 py-3 text-[10px] leading-5 text-muted-foreground">
            Trace input → working state → decision rule → output, then redraw the flow without looking.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
