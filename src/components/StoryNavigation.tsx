type StoryNavigationProps = {
  current: number;
  total: number;
  onBack: () => void;
  onNext: () => void;
  nextLabel: string;
};

export function StoryNavigation({
  current,
  total,
  onBack,
  onNext,
  nextLabel,
}: StoryNavigationProps) {
  return (
    <nav className="story-navigation" aria-label={birthdayContent.ui.storyNavigationLabel}>
      <button className="text-button back-button" onClick={onBack} disabled={current === 0}>
        <span aria-hidden="true">←</span> {birthdayContent.ui.storyBack}
      </button>
      <div
        className="segmented-progress"
        role="progressbar"
        aria-label={birthdayContent.ui.storyNavigationLabel}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={current + 1}
        aria-valuetext={`${birthdayContent.ui.chapterProgressLabel} ${current + 1} of ${total}`}
      >
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={index <= current ? "segment is-active" : "segment"}
          />
        ))}
      </div>
      <button className="text-button next-button" onClick={onNext}>
        {nextLabel} <span aria-hidden="true">→</span>
      </button>
    </nav>
  );
}
import { birthdayContent } from "../content";

