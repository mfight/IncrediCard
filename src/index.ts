// NO "use client" in this file, deliberately. The namespace below is
// composed here rather than in IncrediCard.tsx because this module stays
// in the server graph; see the note above `export { IncrediCardBase }` in
// IncrediCard.tsx for why.
import { IncrediCardBase } from "./IncrediCard";
import { IncrediCardField } from "./IncrediCardField";
import { IncrediCardMaskedField } from "./IncrediCardMaskedField";

// Typed by name rather than inferred: an inferred type is written out into
// the published declarations prop by prop, without the props' doc comments,
// so editors would show apps neither the docs nor a `@deprecated` strike.
export const IncrediCard: typeof IncrediCardBase & {
  Field: typeof IncrediCardField;
  MaskedField: typeof IncrediCardMaskedField;
} = Object.assign(IncrediCardBase, {
  Field: IncrediCardField,
  MaskedField: IncrediCardMaskedField,
});

export { DEFAULT_INCREDICARD_LABELS } from "./IncrediCard";

// Public because the iOS permission specifics (feature-detect rather than
// sniff, call synchronously inside the gesture, bind the static method,
// distinguish a refusal from a call that was never made) are this
// library's job to get right, not every caller's. The component itself
// never calls it, and the call site belongs far from the card: ask once,
// early in your app (at first sign-in, say), because iOS's prompt is
// one-shot and remembered per origin. See the header of
// IncrediCardOrientation.ts.
export { requestIncrediCardMotionAccess } from "./IncrediCardOrientation";
export { extendIncrediCardTheme } from "./themes";
export type { IncrediCardMotionAccess } from "./IncrediCardOrientation";
export type { IncrediCardGlassBackdrop } from "./IncrediCardBackdropCopy";
export type {
  IncrediCardEmboss,
  IncrediCardEmbossEdge,
  IncrediCardFaceLayout,
  IncrediCardHologramBlend,
  IncrediCardThemeDefinition,
  IncrediCardThemeKnob,
  IncrediCardThemeOverrides,
} from "./themes";
export type { IncrediCardLineArt, IncrediCardLineArtFiles } from "./lineArt";
export type {
  IncrediCardProps,
  IncrediCardValue,
  IncrediCardErrors,
  IncrediCardLayout,
  IncrediCardSide,
  IncrediCardTheme,
  IncrediCardTextTone,
  IncrediCardLabels,
} from "./IncrediCard";

// IncrediCard.Field/IncrediCard.MaskedField are the compound-namespace
// components (see the comment on that pair in IncrediCard.tsx). These are
// their prop types, for typing your own wrapper around them in a custom
// layout.
export type { IncrediCardFieldProps, IncrediCardFieldSize } from "./IncrediCardField";
// The `hostedFields` prop's types: a payment processor's fields in place of
// the card number, expiration and security code.
export type {
  IncrediCardHostedField,
  IncrediCardHostedFieldContext,
  IncrediCardHostedFields,
  IncrediCardHostedFieldState,
  IncrediCardHostedFieldStyle,
} from "./IncrediCardHostedField";
export type { IncrediCardMaskedFieldProps } from "./IncrediCardMaskedField";
export type { MaskCharacterClass } from "./maskEngine";
// The `acceptanceMarks` prop's types, keyed by network. Detection itself
// (detectCardNetwork/getCardNetworkInfo/luhnCheck in cardNetworks.ts)
// stays internal.
export type {
  IncrediCardNetwork,
  IncrediCardAcceptanceMark,
  IncrediCardAcceptanceMarks,
} from "./acceptanceMarks";
