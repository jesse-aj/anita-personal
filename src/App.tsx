import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { birthdayContent } from "./content";
import { GiftBox } from "./components/GiftBox";
import { StoryChapter } from "./components/StoryChapter";

type Scene = "opening" | "photos" | "stories" | "gifts" | "chicken" | "letter";

function App() {
  const [scene, setScene] = useState<Scene>("opening");
  const [storyIndex, setStoryIndex] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [missingPhotos, setMissingPhotos] = useState<number[]>([]);
  const [musicAvailable, setMusicAvailable] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [musicError, setMusicError] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [chickenRevealed, setChickenRevealed] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [dragX, setDragX] = useState(0);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    birthdayContent.photos.forEach(({ src }, index) => {
      if (index === (photoIndex + 1) % birthdayContent.photos.length) {
        const image = new Image();
        image.src = src;
      }
    });
  }, [photoIndex]);

  useEffect(() => {
    if (scene !== "stories") return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        nextStory();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        previousStory();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [scene, storyIndex]);

  function nextStory() {
    if (storyIndex < birthdayContent.stories.length - 1) {
      setStoryIndex((index) => index + 1);
    } else {
      setScene("gifts");
    }
  }

  function previousStory() {
    if (storyIndex > 0) {
      setStoryIndex((index) => index - 1);
    } else {
      setScene("photos");
    }
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    pointerStart.current = { x: event.clientX, y: event.clientY };
    setDragX(0);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    if (!pointerStart.current) return;
    const distanceX = event.clientX - pointerStart.current.x;
    const distanceY = event.clientY - pointerStart.current.y;
    if (Math.abs(distanceX) > Math.abs(distanceY)) setDragX(distanceX * 0.18);
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const start = pointerStart.current;
    if (!start) return;
    const distanceX = event.clientX - start.x;
    const distanceY = event.clientY - start.y;
    pointerStart.current = null;
    setDragX(0);
    if (Math.abs(distanceX) > 50 && Math.abs(distanceX) > Math.abs(distanceY)) {
      if (scene === "stories") distanceX < 0 ? nextStory() : previousStory();
      if (scene === "photos") changePhoto(distanceX < 0 ? 1 : -1);
    }
  }

  function changePhoto(amount: number) {
    setPhotoIndex((index) => (index + amount + birthdayContent.photos.length) % birthdayContent.photos.length);
  }

  function markPhotoMissing(index: number) {
    setMissingPhotos((current) => current.includes(index) ? current : [...current, index]);
  }

  async function toggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;
    setMusicError(false);
    if (musicOn) {
      audio.pause();
      setMusicOn(false);
      return;
    }
    try {
      await audio.play();
      setMusicOn(true);
    } catch {
      setMusicError(true);
    }
  }

  function startCelebration() {
    setLetterOpen(true);
    setCelebrating(true);
    window.setTimeout(() => setCelebrating(false), 1400);
  }

  function replay() {
    setScene("opening");
    setStoryIndex(0);
    setPhotoIndex(0);
    setLetterOpen(false);
    setChickenRevealed(false);
    setCelebrating(false);
  }

  return (
    <main className={`experience scene-${scene}`}>
      <div className="grain" aria-hidden="true" />
      {musicAvailable && (
        <div className="music-control">
          <button className="music-toggle" onClick={toggleMusic} aria-pressed={musicOn}>
            <span className={musicOn ? "sound-bars is-playing" : "sound-bars"} aria-hidden="true">
              <i /><i /><i />
            </span>
            {musicOn ? birthdayContent.ui.musicOn : birthdayContent.ui.musicOff}
          </button>
          {musicError && <span className="music-error" role="status">{birthdayContent.ui.musicError}</span>}
        </div>
      )}
      <audio
        ref={audioRef}
        className="audio-probe"
        src={birthdayContent.musicPath}
        preload="metadata"
        loop
        onCanPlay={() => setMusicAvailable(true)}
        onError={() => setMusicAvailable(false)}
      />

      <div className="story-stage">
          {scene === "opening" && (
            <section className="opening-page scene-page" aria-labelledby="opening-title">
              <span className="opening-sun" aria-hidden="true" />
              <span className="sun-ray ray-one" aria-hidden="true" />
              <span className="sun-ray ray-two" aria-hidden="true" />
              <p className="opening-kicker">{birthdayContent.ui.openingEyebrow}</p>
              <h1 id="opening-title" className="opening-title">
                <span>Anita</span>
                <span>Wrapped<span className="title-period">.</span></span>
              </h1>
              <div className="opening-bottom">
                <p>{birthdayContent.opening.greeting}</p>
                <p className="opening-note">{birthdayContent.opening.note}</p>
                <button className="pill-button pill-cream" onClick={() => setScene("photos")}>
                  {birthdayContent.opening.action} <span aria-hidden="true">↗</span>
                </button>
              </div>
              <span className="opening-side-note" aria-hidden="true">{birthdayContent.ui.openingSideNote}</span>
            </section>
          )}

          {scene === "photos" && (
            <section className="photo-page scene-page" aria-labelledby="photo-heading">
              <header className="page-heading">
                <p className="eyebrow">{birthdayContent.ui.photoEyebrow}</p>
                <h1 id="photo-heading">{birthdayContent.photoReveal.title}</h1>
                <p>{birthdayContent.photoReveal.note}</p>
              </header>
              <div
                className="photo-interaction"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={() => { pointerStart.current = null; setDragX(0); }}
              >
                <div className={`photo-print ${photoIndex === 0 ? "photo-print-hero" : "photo-print-selfie"}`} style={{ transform: `translateX(${dragX}px) rotate(${photoIndex === 0 ? "-3deg" : "2deg"})` }}>
                  {!missingPhotos.includes(photoIndex) && (
                    <img
                      src={birthdayContent.photos[photoIndex].src}
                      alt={birthdayContent.photos[photoIndex].alt}
                      onError={() => markPhotoMissing(photoIndex)}
                      draggable={false}
                    />
                  )}
                  {missingPhotos.includes(photoIndex) && (
                    <div className="photo-placeholder">
                      <span className="placeholder-mark">A</span>
                      <span>{birthdayContent.ui.photoAltPrefix} {photoIndex + 1}</span>
                      <small>{birthdayContent.ui.addPhoto}<br />{birthdayContent.photos[photoIndex].src}</small>
                    </div>
                  )}
                  <span className="print-edge" aria-hidden="true" />
                </div>
                <span className="photo-sticker" aria-hidden="true">{birthdayContent.ui.photoStickers[photoIndex === 0 ? 0 : 1]}</span>
                <span className="photo-index">0{photoIndex + 1} <i>/</i> 0{birthdayContent.photos.length}</span>
              </div>
              <div className="photo-controls">
                <button className="round-arrow" aria-label={birthdayContent.ui.previousPhoto} onClick={() => changePhoto(-1)}>←</button>
                <span>{birthdayContent.ui.photoHint}</span>
                <button className="round-arrow" aria-label={birthdayContent.ui.nextPhoto} onClick={() => changePhoto(1)}>→</button>
              </div>
              <div className="page-footer">
                <button className="text-button" onClick={() => setScene("opening")}>← {birthdayContent.ui.back}</button>
                <button className="pill-button pill-blue" onClick={() => setScene("stories")}>{birthdayContent.ui.keepGoing} <span aria-hidden="true">→</span></button>
              </div>
            </section>
          )}

          {scene === "stories" && (
            <StoryChapter
              chapter={birthdayContent.stories[storyIndex]}
              current={storyIndex}
              total={birthdayContent.stories.length}
              dragX={dragX}
              onBack={previousStory}
              onNext={nextStory}
              nextLabel={storyIndex === birthdayContent.stories.length - 1 ? birthdayContent.ui.storyGiftNext : birthdayContent.ui.storyNext}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => { pointerStart.current = null; setDragX(0); }}
            />
          )}

          {scene === "gifts" && (
            <section className="gifts-page scene-page" aria-labelledby="gifts-heading">
              <div className="gifts-heading">
                <p className="eyebrow">{birthdayContent.ui.giftsEyebrow}</p>
                <h1 id="gifts-heading">{birthdayContent.ui.giftsTitle}</h1>
                <span className="gifts-star" aria-hidden="true">✳</span>
              </div>
              <div className="gifts-row">
                {birthdayContent.gifts.map((gift, index) => (
                  <GiftBox key={gift.title} {...gift} index={index} />
                ))}
              </div>
              <div className="page-footer">
                <button className="text-button" onClick={() => { setStoryIndex(2); setScene("stories"); }}>← {birthdayContent.ui.back}</button>
                <button className="pill-button pill-cream" onClick={() => { setChickenRevealed(false); setScene("chicken"); }}>{birthdayContent.ui.chickenAction} <span aria-hidden="true">→</span></button>
              </div>
            </section>
          )}

          {scene === "chicken" && (
            <section className="chicken-page scene-page" aria-labelledby="chicken-heading">
              <p className="eyebrow">{birthdayContent.ui.chickenEyebrow}</p>
              <div className="chicken-doodle" aria-hidden="true">
                <span className="chicken-comb" />
                <span className="chicken-body"><i className="chicken-eye" /><i className="chicken-beak" /><i className="chicken-wing" /></span>
                <span className="chicken-pants"><i /><i /></span>
              </div>
              <h1 id="chicken-heading">{birthdayContent.ui.chickenTitle}</h1>
              {chickenRevealed ? <p className="chicken-copy">{birthdayContent.chicken}</p> : <button className="pill-button pill-ink" onClick={() => setChickenRevealed(true)}>{birthdayContent.ui.chickenAction}</button>}
              <div className="page-footer">
                <button className="text-button" onClick={() => setScene("gifts")}>← {birthdayContent.ui.back}</button>
                {chickenRevealed && <button className="pill-button pill-ink" onClick={() => setScene("letter")}>{birthdayContent.ui.chickenContinue} <span aria-hidden="true">→</span></button>}
              </div>
            </section>
          )}

          {scene === "letter" && (
            <section className={`letter-page scene-page ${letterOpen ? "letter-is-open" : ""} ${celebrating ? "is-celebrating" : ""}`} aria-labelledby="letter-heading">
              <span className="letter-sun" aria-hidden="true" />
              {!letterOpen ? (
                <div className="letter-invite">
                  <p className="eyebrow">{birthdayContent.ui.letterEyebrow}</p>
                  <h1 id="letter-heading">{birthdayContent.ui.letterInviteTitle}</h1>
                  <button className="pill-button pill-blue" onClick={startCelebration}>{birthdayContent.ui.birthdayAction} <span aria-hidden="true">✳</span></button>
                </div>
              ) : (
                <article className="letter-content">
                  <p className="eyebrow">{birthdayContent.ui.letterSignoffEyebrow}</p>
                  <h1 id="letter-heading">{birthdayContent.letter[0]}</h1>
                  {birthdayContent.letter.slice(1, 4).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  <p className="letter-signoff">{birthdayContent.letter[4]}</p>
                  <button className="text-button replay-button" onClick={replay}>↺ {birthdayContent.ui.replay}</button>
                </article>
              )}
              {celebrating && <div className="celebration-burst" aria-hidden="true"><span>✳</span><span>✦</span><span>✳</span><span>✧</span><span>✦</span></div>}
              {letterOpen && (
                <button className="letter-back text-button" onClick={() => { setLetterOpen(false); setChickenRevealed(false); setScene("chicken"); }}>← {birthdayContent.ui.letterBack}</button>
              )}
            </section>
          )}
        </div>
    </main>
  );
}

export default App;
