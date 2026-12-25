// The Basic credential used by the project's Edge Functions: base64 of "username:password" in UTF-8.
export function basicToken(username, password) {
  let binary = '';
  for (const byte of new TextEncoder().encode(username + ':' + password)) binary += String.fromCharCode(byte);
  return btoa(binary);
}
