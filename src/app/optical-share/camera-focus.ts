interface AutofocusTrack {
  getCapabilities?: () => MediaTrackCapabilities & { focusMode?: readonly string[] };
  applyConstraints: (constraints: MediaTrackConstraints) => Promise<void>;
}

type FocusConstraintSet = MediaTrackConstraintSet & {
  focusMode: ConstrainDOMString;
};

export async function requestContinuousAutofocus(track: AutofocusTrack): Promise<boolean> {
  const capabilities = track.getCapabilities?.();
  if (!capabilities?.focusMode?.includes('continuous')) {
    return false;
  }

  const advanced: FocusConstraintSet[] = [{ focusMode: 'continuous' }];
  await track.applyConstraints({ advanced });
  return true;
}
