import type { PointerEventHandler } from "react";
import { birthdayContent } from "../content";
import { StoryNavigation } from "./StoryNavigation";

type StoryChapterProps = {
  chapter: (typeof birthdayContent.stories)[number];
  current: number;
  total: number;
  dragX: number;
  onBack: () => void;
  onNext: () => void;
  nextLabel: string;
  onPointerDown: PointerEventHandler<HTMLDivElement>;
  onPointerMove: PointerEventHandler<HTMLDivElement>;
  onPointerUp: PointerEventHandler<HTMLDivElement>;
  onPointerCancel: () => void;
};

export function StoryChapter({
  chapter,
  current,
  total,
  dragX,
  onBack,
  onNext,
  nextLabel,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: StoryChapterProps) {
  return (
    <section
      className={`story-page scene-page story-${chapter.className}`}
      aria-label={`${chapter.title} chapter`}
    >
      <StoryNavigation
        current={current}
        total={total}
        onBack={onBack}
        onNext={onNext}
        nextLabel={nextLabel}
      />
      <div
        className="story-art"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        {current === 0 && <div className="paper-heart" aria-hidden="true"><span /><span /></div>}
        {current === 1 && <div className="ascending-ribbon" aria-hidden="true"><span /><span /><span /></div>}
        {current === 2 && <div className="frame-stack" aria-hidden="true"><span /><span /><span /></div>}
        <div className="story-copy" style={{ transform: `translateX(${dragX * 0.25}px)` }}>
          <p className="eyebrow">{chapter.eyebrow}</p>
          <h1 key={current}>{chapter.title}</h1>
          <p className="story-message">{chapter.message}</p>
          <span className="story-cue">{chapter.cue}</span>
        </div>
        <span className="story-side-index">
          0{current + 1}<i>—</i>0{total}
        </span>
      </div>
      <p className="gesture-hint">{birthdayContent.ui.storyGestureHint}</p>
    </section>
  );
}
