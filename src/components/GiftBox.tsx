import { useState } from "react";
import { birthdayContent } from "../content";

type GiftBoxProps = {
  title: string;
  message: string;
  color: string;
  ribbon: string;
  index: number;
};

export function GiftBox({ title, message, color, ribbon, index }: GiftBoxProps) {
  const [opened, setOpened] = useState(false);
  const [burst, setBurst] = useState(false);

  function openGift() {
    if (opened) return;
    setOpened(true);
    setBurst(true);
    window.setTimeout(() => setBurst(false), 700);
  }

  return (
    <article className={`gift-item ${opened ? "is-opened" : ""}`}>
      <button
        className={`gift-object gift-${color}`}
        aria-label={`${opened ? birthdayContent.ui.opened : birthdayContent.ui.giftTap} gift ${index + 1}: ${title}`}
        aria-expanded={opened}
        onClick={openGift}
      >
        <span className="gift-burst" aria-hidden="true">{burst ? "✳ · ✦ · ✧" : ""}</span>
        <span className={`gift-lid ribbon-${ribbon}`} aria-hidden="true">
          <span className="bow-loop bow-left" />
          <span className="bow-loop bow-right" />
          <span className="bow-knot" />
        </span>
        <span className={`gift-box ribbon-${ribbon}`} aria-hidden="true">
          <span className="gift-band" />
        </span>
      </button>
      <div className="gift-copy">
        <span className="gift-index">0{index + 1} {opened && <span>· {birthdayContent.ui.opened}</span>}</span>
        <h3>{title}</h3>
        {opened ? <p className="gift-message">{message}</p> : <p className="gift-prompt">{birthdayContent.ui.giftTap}</p>}
      </div>
    </article>
  );
}
