 // Service worker - no DOM operations allowed here
// All theme application is handled in content.js

// Helper function to normalize domains
const normalizeDomain = (domain) => {
  // Remove http:// or https://
  domain = domain.replace(/^https?:\/\//, '');
  // Remove trailing slashes
  domain = domain.replace(/\/+$/, '');
  return domain;
};

// Migrate old domains to normalized format on extension load
chrome.runtime.onInstalled.addListener(() => {
  try {
    chrome.storage.sync.get(['customDomains'], (result) => {
      const domains = result.customDomains || [];
      
      if (domains.length === 0) return;

      // Check if any domains need normalization
      const normalizedDomains = domains.map(normalizeDomain);
      const needsMigration = domains.some((domain, idx) => domain !== normalizedDomains[idx]);

      if (needsMigration) {
        chrome.storage.sync.set({ customDomains: normalizedDomains }, () => {
          console.log('Domains migrated to normalized format');
        });
      }
    });
  } catch (e) {
    console.error('Domain migration error:', e);
  }
});
