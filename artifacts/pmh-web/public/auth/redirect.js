/* Standalone MSAL v5 response bridge. Never load Angular, render tokens or log response URLs. */
'use strict';
if (window.location.search.includes('code=') || window.location.hash || window.location.search.includes('error=')) {
  window.msalRedirectBridge.broadcastResponseToMainFrame().catch(() => {
    document.getElementById('status').textContent = 'Sign-in response could not be completed. Close this window and try again from PMH.';
  });
}
