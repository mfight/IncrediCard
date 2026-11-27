import { useState } from "react";
import { applyMask } from "./maskEngine";
import {
  IncrediCardChip,
  useIncrediCardChipLight,
} from "./IncrediCardChip";
import { IncrediCardBackdropCopy, type IncrediCardGlassBackdrop } from "./IncrediCardBackdropCopy";
import { IncrediCardGloss } from "./IncrediCardGloss";
import { IncrediCardHologram } from "./IncrediCardHologram";
import { IncrediCardSpinner } from "./IncrediCardSpinner";
import { useIncrediCardTilt } from "./IncrediCardTilt";
import type { IncrediCardNetworkMark } from "./acceptanceMarks";
import type { IncrediCardFaceLayout } from "./themes";
import styles from "./IncrediCardFace.module.scss";

function classNames(...values: Array<string | false | undefined>) {
  return values.filter(Boolean).join(" ");
}

// Same helper IncrediCardMaskedField.tsx defines for the identical need
// (two hooks, each returning their own ref, both targeting the same DOM
// element). Not imported from there since nothing else here depends on
// that file.
function mergeRefs<T>(
  ...refs: Array<React.Ref<T> | undefined>
): React.RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") ref(node);
      else (ref as React.MutableRefObject<T | null>).current = node;
    }
  };
}

export type IncrediCardFaceProps = {
  /** Whether the back is currently showing. Both faces are always
   * present in the DOM (see the comment above `IncrediCardFace`); this
   * only drives the 3D rotation. */
  flipped: boolean;
  /** Total half-turns the card has made, times 180. Applied as
   * `--incredicard-flip-angle` so the rotation ACCUMULATES rather than toggling
   * between two values -- see `flipTurns` in IncrediCard.tsx for why a
   * toggling angle makes the two directions disagree. */
  flipAngleDeg: number;
  /** How the theme arranges the printed text (see themes.ts). Its colors,
   * artwork and fonts arrive as custom properties inherited from the
   * component root, so this face never needs the theme itself. */
  faceLayout?: IncrediCardFaceLayout;
  /** Default true. The card's light: the chip's reflection, and the face's
   * gloss on a theme with one. See `lightingEffects` on IncrediCard. */
  lightingEffects?: boolean;
  /** What's behind the card, on a refracting theme, for browsers that can't
   * bend the live page. See IncrediCardBackdropCopy. */
  glassBackdrop?: IncrediCardGlassBackdrop;
  /** Default false. Renders `IncrediCardGloss` on both faces, for a theme
   * with a glass surface. */
  gloss?: boolean;
  /** Default false. An optional enhancement that renders
   * `IncrediCardHologram` on the front face's background only, behind
   * the real content. See that component's header comment. */
  holofoil?: boolean;
  /** Default false. An optional visual-depth interaction: a subtle 3D
   * tilt following the pointer, composed with the flip. See
   * `useIncrediCardTilt`'s header comment (IncrediCardTilt.ts). */
  tilt?: boolean;
  /** Whether the card should currently read as "zoomed": a real field
   * anywhere in IncrediCard has focus, OR the card was manually toggled
   * by clicking its background (see `onCardClick` below). Tracked once
   * at the top level, since this component's `.faceWrapper` has no real
   * fields inside it at all (see the comment above `IncrediCardFace`).
   * Freezes `tilt` at flat while true; see `useIncrediCardTilt`'s
   * `suppressed` parameter. This component has no `scale` rule of its
   * own to apply this to: the "stacked" layout's scale target
   * (`.faceContainer`) lives in IncrediCard.tsx, one level up. */
  cardZoomed?: boolean;
  /** Fires when the card's background is clicked: anywhere but a row
   * `onFieldClick` handles. The flip control is a sibling in
   * IncrediCard.tsx's markup rather than a descendant of this component,
   * so it needs no filtering here (unlike on IncrediCardEmbeddedFace). */
  onCardClick?: () => void;
  /** Fires when a row standing for a field is clicked, on the side facing
   * up: the number, expiration or name, or the security code's panel. The
   * caller focuses that field in the list, so the card works the way the
   * floating card's own fields do. Pointer only: the card stays
   * `aria-hidden` with nothing focusable in it, since keyboard and
   * screen-reader users reach the fields themselves. Omitted (a disabled or
   * processing card), the rows are inert. A row not yet revealed is an
   * invisible placeholder, never a target. */
  onFieldClick?: (field: IncrediCardFaceField) => void;
  /** The detected network's acceptance mark, or its name where the app
   * supplied no mark (see acceptanceMarks.ts); `undefined` until a
   * network is confidently detected. Anchored to the card's bottom-right
   * corner (see `.acceptanceMark` in IncrediCardFace.module.scss), and
   * the only network branding this card shows. */
  networkMark?: IncrediCardNetworkMark;
  /** Already resolved to whatever should actually render: the live
   * value (uppercased) once non-empty, this face's placeholder copy
   * otherwise. IncrediCard owns that resolution; this component only
   * ever renders exactly what it's given. */
  cardholderNameDisplay: string;
  /** Raw digits only (no grouping). Grouped here via the same
   * `applyMask` engine IncrediCardMaskedField uses, so the card face's
   * grouping can never drift from the real number field's. */
  cardNumberDigits: string;
  numberPattern: string;
  /** More than 16 digits. Rendered as `data-long-number`, which a face
   * layout whose number row can't hold 19 digits ("embossed") uses to
   * set the number smaller. */
  longNumber?: boolean;
  numberPlaceholder: string;
  expirationDisplay: string;
  expirationPlaceholder: string;
  /** How many CVC digits have been entered so far, never the digits
   * themselves. The back face renders this many masked dots, nothing
   * more: CVC is the one value this component never mirrors in the
   * clear anywhere, matching the real CVC field's permanent obscuring
   * (see IncrediCard.tsx's header comment). */
  cvcDigitCount: number;
  /** How many digits the card's security code has (3, or 4 for Amex). The
   * panel is sized for a full code, not for what's been typed; see
   * cvc-panel.scss. */
  cvcLength: number;
  cvcPlaceholder: string;
  nameInvalid?: boolean;
  numberInvalid?: boolean;
  expirationInvalid?: boolean;
  cvcInvalid?: boolean;
  /** Visual-only busy indication; see IncrediCard.tsx's `processing`
   * prop. This component has no submission logic of its own to pause. */
  processing?: boolean;
  /** Rendered on the card whenever `processing` is set, at any motion
   * preference (see `.processingLabel`). It matters most under reduced
   * motion, where the spinner is hidden and the flip loop skipped, but a
   * card signaling "busy" through movement alone says nothing in a still
   * frame either. */
  processingLabel: string;
  /** Whether enough of a valid number has been entered to know which
   * card-network layout applies. See IncrediCard.tsx's header comment on
   * why the rest of the card stays blank (just the number and chip)
   * until this is true. */
  revealed: boolean;
  /** Amex's security code prints on the FRONT (top-right, above the
   * number), not the back, and this card never flips at all in that
   * case (nothing on the back to reveal). Ignored while `revealed` is
   * false (there's no network-specific layout to pick yet). */
  cvcOnFront?: boolean;
};

/** The field a row on the card stands for. */
export type IncrediCardFaceField = "number" | "name" | "expiration" | "cvc";

// The synchronized visual half of IncrediCard: a presentation layer
// only, entirely `aria-hidden`. Every value mirrored here is already the
// accessible, interactive content of a real field elsewhere in
// IncrediCard.tsx (a IncrediCardField or IncrediCardMaskedField), so a
// screen-reader user loses nothing; this is chrome, not a second source
// of truth.
//
// `flipped` swaps which side is visible via a real 3D transform
// (perspective/rotateY/backface-visibility), and the animation is
// removed under prefers-reduced-motion (see IncrediCardFace.module.scss):
// the state still changes, only the animated transition is dropped.
// Both faces always render, never conditionally. Without animation both
// sides remain fully usable, since operating either side happens
// through the real fields in IncrediCard.tsx, never through this
// component.
export function IncrediCardFace({
  flipped,
  flipAngleDeg,
  faceLayout = "printed",
  lightingEffects = true,
  holofoil = false,
  gloss = false,
  glassBackdrop,
  tilt = false,
  cardZoomed = false,
  onCardClick,
  onFieldClick,
  networkMark,
  cardholderNameDisplay,
  cardNumberDigits,
  numberPattern,
  longNumber = false,
  numberPlaceholder,
  expirationDisplay,
  expirationPlaceholder,
  cvcDigitCount,
  cvcLength,
  cvcPlaceholder,
  nameInvalid,
  numberInvalid,
  expirationInvalid,
  cvcInvalid,
  processing,
  processingLabel,
  revealed,
  cvcOnFront,
}: IncrediCardFaceProps) {
  const groupedNumber = applyMask(cardNumberDigits, numberPattern);
  const numberDisplay = groupedNumber || numberPlaceholder;
  // The panel's contents: the floating card's field, drawn the same way.
  // Typed digits show as the browser's password mask (`.cvcMask`), the
  // placeholder as plain text, and the sizers hold the panel at the width
  // of a full code; see cvc-panel.scss.
  const cvcContents = (
    <>
      <span className={styles.cvcMaskSizer}>{"0".repeat(cvcLength)}</span>
      <span className={styles.cvcPlaceholderSizer}>{cvcPlaceholder}</span>
      {cvcDigitCount > 0 ? (
        <span className={classNames(styles.cvcText, styles.cvcMask)}>{"•".repeat(cvcDigitCount)}</span>
      ) : (
        <span className={styles.cvcText}>{cvcPlaceholder}</span>
      )}
    </>
  );
  const showCvcOnFront = revealed && cvcOnFront;
  const showCvcOnBack = revealed && !cvcOnFront;
  // `.faceWrapper` itself (the whole card, not just the chip's tiny box)
  // is the pointer-tracking surface for the chip reflection and the
  // hologram's pointer response; see useIncrediCardChipLight's header
  // comment in IncrediCardChip.tsx.
  const chipLightRef = useIncrediCardChipLight(
    lightingEffects || holofoil,
  );
  // Same `.faceWrapper` root, a separate hook/listener; see
  // useIncrediCardTilt's header comment for why this isn't folded into
  // chipLightRef's hook.

  // The acceptance mark tracks the DETECTED NETWORK, not the monotonic
  // reveal latch, so clearing the card number genuinely takes it away
  // again, and it should fade out like everything else rather than
  // vanish. CSS cannot animate an element that is being removed from the
  // DOM, so the mark has to outlive its own network: this keeps the last
  // mark it was ever given, and the element stays mounted from then on,
  // hidden by a class rather than unmounted (see `.acceptanceMarkHidden`
  // and reveal-motion.scss).
  //
  // Adjusted during render rather than in an effect, which is what
  // `react-hooks/set-state-in-effect` wants. Safe here because this only
  // ever moves forward to a new mark, so there is no reset transition for
  // a render to miss.
  const [latchedMark, setLatchedMark] = useState(networkMark);
  if (
    networkMark &&
    (networkMark.src !== latchedMark?.src || networkMark.name !== latchedMark?.name)
  ) {
    setLatchedMark(networkMark);
  }

  const tiltRef = useIncrediCardTilt(tilt, cardZoomed);

  // The row a pointer event landed on, if it stands for a field and is on
  // the side facing up. The side is checked here rather than trusted to the
  // browser's hit testing of a turned-away face.
  function fieldRowAt(target: EventTarget) {
    if (!onFieldClick || !(target instanceof Element)) return null;
    const row = target.closest<HTMLElement>("[data-field]");
    const side = flipped ? "back" : "front";
    return row?.closest(`[data-side="${side}"]`) ? row : null;
  }

  function handleClick(event: React.MouseEvent<HTMLDivElement>) {
    const row = fieldRowAt(event.target);
    if (row) onFieldClick?.(row.dataset.field as IncrediCardFaceField);
    else onCardClick?.();
  }

  // Keeps whatever field has focus focused until the click moves it, so the
  // card doesn't zoom out and back in on the way.
  function handleMouseDown(event: React.MouseEvent<HTMLDivElement>) {
    if (fieldRowAt(event.target)) event.preventDefault();
  }

  return (
    <div
      className={classNames(
        styles.faceWrapper,
        processing && styles.processing,
      )}
      aria-hidden="true"
      data-flipped={flipped || undefined}
      data-face-layout={faceLayout}
      data-long-number={longNumber || undefined}
      data-field-clicks={onFieldClick ? "" : undefined}
      ref={mergeRefs(chipLightRef, tiltRef)}
      onClick={onCardClick || onFieldClick ? handleClick : undefined}
      onMouseDown={onFieldClick ? handleMouseDown : undefined}
    >
      <div className={styles.tiltContainer}>
        <div
          className={styles.flipContainer}
          // On this element rather than `.faceWrapper`: the tilt hook
          // writes --incredicard-tilt-x/-y onto the wrapper imperatively, and
          // keeping React's own style object off that element avoids any
          // question of the two clobbering each other.
          style={{ "--incredicard-flip-angle": `${flipAngleDeg}deg` } as React.CSSProperties}
        >
          <div className={classNames(styles.face, styles.front)} data-side="front">
            {glassBackdrop ? <IncrediCardBackdropCopy backdrop={glassBackdrop} /> : null}
            {processing ? <IncrediCardSpinner /> : null}
            {/* Front only, unlike the spinner, which is on both. Two
                reasons, and the first is NOT that the back is mirrored --
                it is not; `.back`'s own rotateY(180deg) cancels the flip
                container's, so the back reads normally when facing you.
                Rather: a second label would be redundant with the one the
                viewer just saw, and under reduced motion -- where a still
                card most needs the words -- the flip loop is skipped
                entirely, so the front is the only side ever shown. */}
            {processing ? (
              <span className={styles.processingLabel} aria-hidden="true">
                {processingLabel}
              </span>
            ) : null}
            {holofoil ? <IncrediCardHologram /> : null}
            <div className={styles.topRow}>
              <span className={styles.chipOffset}>
                <IncrediCardChip reflection={lightingEffects} />
              </span>
              {/* The top-right corner is intentionally empty: the
                  mark or name in the bottom-right corner already
                  identifies the network. The chip is all this row
                  carries. */}
            </div>
            {/* Grouped with the number (a shared small gap, not .face's
                space-between rhythm) so the CVC sits snugly right above the
                number, Amex's real front-of-card printed position, rather
                than evenly spaced across the whole card height as a 4th
                space-between row would.

                Rendered UNCONDITIONALLY, with an invisible placeholder
                standing in for the CVC row when there is no front-printed
                one, exactly as the floating layout does. Only Amex prints
                its code on the front; if every other network skipped this
                row, the number would sit higher up the card and this
                decorative face would disagree with the floating face about
                where the number, expiration and name belong. Reserving the
                row always is what makes one set of positions serve both
                layouts. */}
            <div className={styles.numberGroup}>
              <div className={styles.frontCvcRow}>
                {showCvcOnFront ? (
                  <span
                    className={classNames(
                      styles.cvc,
                      cvcInvalid && styles.invalidRegion,
                    )}
                    data-field="cvc"
                  >
                    {cvcContents}
                  </span>
                ) : (
                  // The SAME element and the SAME content as the real one
                  // above, merely invisible. A derived equivalent height
                  // would come out 2px short, because this box's height
                  // comes from its own glyphs' line box;
                  // `visibility: hidden` makes the match exact by
                  // construction rather than by arithmetic.
                  <span
                    className={classNames(styles.cvc, styles.cvcPlaceholder)}
                    aria-hidden="true"
                  >
                    {cvcContents}
                  </span>
                )}
              </div>
              <div
                className={classNames(
                  styles.number,
                  numberInvalid && styles.invalidRegion,
                )}
                data-field="number"
              >
                {numberDisplay}
              </div>
            </div>
            {revealed ? (
              // Its own row, between the number and the name below,
              // matching a real physical card's "Valid Thru" placement.
              <span
                className={classNames(
                  styles.expiration,
                  expirationInvalid && styles.invalidRegion,
                )}
                data-field="expiration"
              >
                {expirationDisplay || expirationPlaceholder}
              </span>
            ) : (
              // An invisible stand-in before reveal, for the same reason
              // as the floating layout's placeholder rows. Without it this
              // row would be absent, leaving the decorative face with two
              // flex items instead of four and dropping the number to the
              // bottom of the card.
              <span className={classNames(styles.expiration, styles.rowPlaceholder)} aria-hidden="true">
                {expirationPlaceholder}
              </span>
            )}
            {revealed ? (
              <span
                className={classNames(
                  styles.name,
                  nameInvalid && styles.invalidRegion,
                )}
                data-field="name"
              >
                {cardholderNameDisplay}
              </span>
            ) : (
              <span className={classNames(styles.name, styles.rowPlaceholder)} aria-hidden="true">
                &nbsp;
              </span>
            )}
            {latchedMark?.src ? (
              // Plain `<img src>`, not a `background-image`. Vite inlines
              // an app's small images (under its 4KB threshold) as raw,
              // non-base64 `data:image/svg+xml,...` URIs that keep the
              // source SVG's literal single quotes (`width='70'`, etc.)
              // unescaped. Assigning that string to
              // `element.style.backgroundImage` (the mechanism React uses
              // for a `style` object) then silently fails: the browser's
              // CSS `url()` tokenizer chokes on the embedded quotes and the
              // property setter no-ops rather than throwing, so the image
              // never renders and nothing is logged. `src` has no such
              // parsing step. next/image would pull a Next.js dependency
              // into this otherwise framework-portable component.
              <img
                className={classNames(
                  styles.acceptanceMark,
                  // Kept mounted with its last mark so it can fade out; see
                  // the latch above.
                  !networkMark && styles.acceptanceMarkHidden,
                )}
                src={latchedMark.src}
                alt=""
              />
            ) : latchedMark ? (
              <span
                className={classNames(
                  styles.acceptanceMark,
                  styles.networkName,
                  !networkMark && styles.acceptanceMarkHidden,
                )}
              >
                {latchedMark.name}
              </span>
            ) : null}
            {gloss ? <IncrediCardGloss /> : null}
          </div>
          <div className={classNames(styles.face, styles.back)} data-side="back">
            {glassBackdrop ? <IncrediCardBackdropCopy backdrop={glassBackdrop} /> : null}
            {processing ? <IncrediCardSpinner /> : null}
            <div className={styles.magstripe} />
            {showCvcOnBack ? (
              <div className={styles.signatureRow}>
                <span
                  className={classNames(
                    styles.cvc,
                    cvcInvalid && styles.invalidRegion,
                  )}
                  data-field="cvc"
                >
                  {cvcContents}
                </span>
              </div>
            ) : null}
            {gloss ? <IncrediCardGloss /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
