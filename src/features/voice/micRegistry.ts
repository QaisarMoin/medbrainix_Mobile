interface MicOwner {
  id: symbol;
  onPreempt: () => void;
}

let currentOwner: MicOwner | null = null;

/**
 * Guarantees only one recognizer is active at a time. When a second field
 * starts listening, the previous owner is asked to stop instead of producing
 * two competing audio sessions.
 */
export const acquireMicrophone = (onPreempt: () => void): (() => void) => {
  const id = Symbol('mic-owner');
  if (currentOwner && currentOwner.id !== id) {
    try {
      currentOwner.onPreempt();
    } catch {
      // The previous listener may already be torn down.
    }
  }
  currentOwner = { id, onPreempt };

  return () => {
    if (currentOwner?.id === id) {
      currentOwner = null;
    }
  };
};

export const releaseMicrophone = (): void => {
  currentOwner = null;
};

export const isMicrophoneBusy = (): boolean => currentOwner !== null;