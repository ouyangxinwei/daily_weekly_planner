// Host-owned sign-in state. The session stays in memory only.
// Planner decides when to announce sign-in and sign-out.
// Known security limit, unchanged here: getAuth() hands the plain password to callers; replacing it
// with tokens needs backend changes.
let session = null;
let configProvider = null;

// Callers validate the credentials before signing in.
function signIn(next) {
  if (!next || typeof next !== 'object') throw new Error('PlannerAuth.signIn: credentials object required');
  session = Object.freeze({ username: next.username, password: next.password });
}

function signOut() {
  session = null;
}

const getSession = () => session;
const isSignedIn = () => Boolean(session?.username);

function setConfigProvider(provider) {
  if (typeof provider !== 'function') throw new Error('PlannerAuth.setConfigProvider: function required');
  configProvider = provider;
}

// { ...config, username, password }, or null when signed out. Throws when the provider rejects
// an invalid configuration.
function getAuth() {
  if (!session) return null;
  const config = configProvider ? configProvider() : {};
  return { ...config, username: session.username, password: session.password };
}

const announceSignedIn = () => window.dispatchEvent(new CustomEvent('planner-cloud-authenticated'));
const announceSignedOut = () => window.dispatchEvent(new CustomEvent('planner-auth-change'));

if (!window.PlannerAuth) {
  window.PlannerAuth = Object.freeze({
    signIn, signOut, getSession, isSignedIn, setConfigProvider, getAuth, announceSignedIn, announceSignedOut
  });
  // Compatibility alias. It stays a plain, overwritable global because the E2E tests replace it.
  window.PlannerCompanyContext = Object.freeze({ getAuth: () => window.PlannerAuth.getAuth() });
}
