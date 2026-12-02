let _pending = null;

export function setVerificationPending(promise) {
  _pending = promise;
}

export function consumeVerificationPending() {
  const p = _pending;
  _pending = null;
  return p;
}
