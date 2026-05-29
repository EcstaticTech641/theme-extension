/* chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'updateTheme') {
    const theme = message.theme;

    document.body.classList.remove('dark-theme', 'osu-theme', 'midnight-theme', 'image-theme');
    document.documentElement.classList.remove('dark-theme', 'osu-theme', 'midnight-theme', 'image-theme');

    const existingLink = document.getElementById('themeStylesheet');
    if (existingLink) {
      existingLink.remove();
    }

    document.body.style.background = '';
    document.documentElement.style.background = '';

    if (theme !== 'no-theme') {
      document.body.classList.add(theme);
      document.documentElement.classList.add(theme);

      const link = document.createElement('link');
      link.id = 'themeStylesheet';
      link.rel = 'stylesheet';
      link.type = 'text/css';
      link.href = chrome.runtime.getURL(`css/${theme}.css`);
      document.head.appendChild(link);

      if (theme === 'image-theme') {
        chrome.storage.sync.get(['backgroundURL', 'themeColor'], (result) => {
          const backgroundURL = result.backgroundURL || '';
          const themeColor = result.themeColor || '#ffffff';

          const backgroundStyle = backgroundURL
            ? ${themeColor} url(${backgroundURL}) repeat center center / cover
            : themeColor;

          // Apply combined background style to both body and html
          document.body.style.background = backgroundStyle;
          document.documentElement.style.background = backgroundStyle;

          const imageThemeLink = document.createElement('link');
          imageThemeLink.id = 'imageThemeStylesheet';
          imageThemeLink.rel = 'stylesheet';
          imageThemeLink.type = 'text/css';
          imageThemeLink.href = chrome.runtime.getURL('css/image-theme.css');
          document.head.appendChild(imageThemeLink);
        });
      }
    }
  }
});






// Apply the selected color and theme
const applyTheme = (themeColor, theme) => {
  // Apply the selected color to the text selection
  const applySelectionColor = (backgroundColor, textColor) => {
    const style = document.createElement('style');
    style.textContent = `
      ::selection {
        background-color: ${backgroundColor};
        color: ${textColor};
      }
    `;
    document.head.appendChild(style);
  };

  // Apply selection color first
  applySelectionColor(themeColor, "#ffffff");  // Customize the text color as needed

  // Apply background style based on theme
  if (theme === 'image-theme') {
    chrome.storage.sync.get(['backgroundURL'], (result) => {
      const backgroundURL = result.backgroundURL || '';
      const backgroundStyle = backgroundURL
        ? `${themeColor} url(${backgroundURL}) repeat center center / cover`
        : themeColor;

      // Apply background to the body and document element
      document.body.style.background = backgroundStyle;
      document.documentElement.style.background = backgroundStyle;

      // Add image-specific CSS for 'image-theme'
      const imageThemeLink = document.createElement('link');
      imageThemeLink.id = 'imageThemeStylesheet';
      imageThemeLink.rel = 'stylesheet';
      imageThemeLink.type = 'text/css';
      imageThemeLink.href = chrome.runtime.getURL('css/image-theme.css');
      document.head.appendChild(imageThemeLink);
    });
  } else {
    // If the theme is not 'image-theme', apply only the theme color to the background
    document.body.style.background = themeColor;
    document.documentElement.style.background = themeColor;
  }
};

*/

// content.js – NEW VERSION (no messaging, no scripting permission)
// content.js – Fixed version with consistent storage keys
(() => {
    'use strict';

    const themeMap = {
        'dark-theme': 'css/dark-theme.css',
        'osu-theme': 'css/orange-justice.css',
        'midnight-theme': 'css/midnight-theme.css',
        'image-theme': 'css/image-theme.css'
    };

    // Check if current domain is whitelisted
    const isDomainWhitelisted = (customDomains) => {
        const currentDomain = window.location.hostname;
        
        // If no domains are configured, extension is disabled
        if (!customDomains || customDomains.length === 0) {
            return false;
        }
        
        // Check if current domain matches any whitelisted domain
        return customDomains.some(domain => {
            // Exact match
            if (currentDomain === domain) return true;
            // Subdomain match (e.g., help.example.com matches example.com)
            if (currentDomain.endsWith('.' + domain)) return true;
            return false;
        });
    };

    // Remove old theme elements
    const cleanup = () => {
        document.body.classList.remove('dark-theme', 'osu-theme', 'midnight-theme', 'image-theme');
        document.documentElement.classList.remove('dark-theme', 'osu-theme', 'midnight-theme', 'image-theme');
        ['themeStylesheet', 'imageThemeStylesheet', 'selectionStyle'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.remove();
        });
        document.body.style.background = '';
        document.documentElement.style.background = '';
    };

    // Main apply function
    const applyTheme = () => {
        chrome.storage.sync.get(['theme', 'themeColor', 'backgroundURL', 'customDomains'], (data) => {
            const customDomains = data.customDomains || [];
            
            // Check if domain is whitelisted
            if (!isDomainWhitelisted(customDomains)) {
                cleanup();
                return;
            }
            
            const theme = data.theme || 'osu-theme';   // default (changed from selectedTheme to theme)
            const color = data.themeColor || '#ffffff';
            const bgUrl = data.backgroundURL || '';

            cleanup();

            if (theme === 'no-theme') return;

            // Add class for CSS targeting
            document.body.classList.add(theme);
            document.documentElement.classList.add(theme);

            // Inject main theme CSS
            if (themeMap[theme]) {
                const link = document.createElement('link');
                link.id = 'themeStylesheet';
                link.rel = 'stylesheet';
                link.href = chrome.runtime.getURL(themeMap[theme]);
                document.head.appendChild(link);
            }

            // Selection color - only apply for non-image themes to avoid conflicts
            if (theme !== 'image-theme') {
                const selStyle = document.createElement('style');
                selStyle.id = 'selectionStyle';
                selStyle.textContent = `::selection { background: ${color}; color: #fff; }`;
                document.head.appendChild(selStyle);
            }

            // Special handling for image-theme
            if (theme === 'image-theme') {
                const backgroundStyle = bgUrl
                    ? `${color} url(${bgUrl}) center/cover repeat`
                    : color;
                document.body.style.background = backgroundStyle;
                document.documentElement.style.background = backgroundStyle;

                // Add selection style for image theme
                const selStyle = document.createElement('style');
                selStyle.id = 'selectionStyle';
                selStyle.textContent = `::selection { background: ${color}; color: #000; }`;
                document.head.appendChild(selStyle);
            }
            // For non-image themes, don't override the background color from CSS
            // The CSS files already set the correct background colors
        });
    };

    // Initial apply on page load
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyTheme);
    } else {
        applyTheme();
    }

    // Re-apply when storage changes (user picks new theme/color in popup)
    chrome.storage.onChanged.addListener((changes) => {
        if (changes.theme || changes.themeColor || changes.backgroundURL || changes.customDomains) {
            applyTheme();
        }
    });

    // Monitor for CSS link removal and re-inject if lost
    // This is lighter than re-applying the entire theme
    new MutationObserver(() => {
        const themeLink = document.getElementById('themeStylesheet');
        const selectionLink = document.getElementById('selectionStyle');
        
        // If theme CSS was removed, re-apply just the theme
        if (!themeLink || !selectionLink) {
            applyTheme();
        }
    }).observe(document.head, {
        childList: true
    });
})();