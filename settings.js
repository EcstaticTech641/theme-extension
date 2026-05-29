 document.addEventListener('DOMContentLoaded', () => {
  // Initialize the current URL
  chrome.storage.sync.get(['backgroundURL', 'customDomains'], (result) => {
    const backgroundURL = result.backgroundURL || 'None';
    document.getElementById('background-input').value = backgroundURL;
    document.getElementById('currentURL').textContent = backgroundURL;
    
    // Load custom domains
    const customDomains = result.customDomains || [];
    loadDomainsList(customDomains);
  });

  // Add example URLs to the list (Lorem Ipsum style placeholders)
  const exampleURLs = [
    'https://picsum.photos/1200/600',
    'https://picsum.photos/1600/900',
    'https://picsum.photos/1400/800',
    'https://picsum.photos/800'
  ];

  const exampleURLList = document.getElementById('exampleURLList');
  exampleURLs.forEach(url => {
    const listItem = document.createElement('li');
    listItem.style.display = 'flex';
    listItem.style.alignItems = 'center';
    listItem.style.marginBottom = '10px';

    const urlText = document.createElement('span');
    urlText.textContent = url;
    urlText.style.flex = '1';
    urlText.style.wordBreak = 'break-all';

    const copyButton = document.createElement('button');
    copyButton.className = 'copy-button';
    copyButton.innerHTML = '<i class="fas fa-clipboard"></i>';
    copyButton.addEventListener('click', () => {
      navigator.clipboard.writeText(url).then(() => {
        showAlert('URL copied to clipboard!');
      }).catch(err => {
        console.error('Failed to copy URL: ', err);
      });
    });

    listItem.appendChild(urlText);
    listItem.appendChild(copyButton);
    exampleURLList.appendChild(listItem);
  });

  // Handle the Apply button click (for URL input)
  document.getElementById('applybutton').addEventListener('click', () => {
    const newURL = document.getElementById('background-input').value;
    chrome.storage.sync.set({ backgroundURL: newURL }, () => {
      document.getElementById('currentURL').textContent = newURL;
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'updateTheme' });
      });
    });
  });

  // Toggle between URL and file input
  const urlToggle = document.getElementById('background-url-toggle');
  const fileToggle = document.getElementById('background-file-toggle');
  const urlInputSection = document.getElementById('url-input-section');
  const fileInputSection = document.getElementById('file-input-section');
  const fileInput = document.getElementById('background-file');
  const applyFileButton = document.getElementById('applyFileButton');

  urlToggle.addEventListener('change', () => {
    if (urlToggle.checked) {
      urlInputSection.style.display = 'block';
      fileInputSection.style.display = 'none';
    }
  });

  fileToggle.addEventListener('change', () => {
    if (fileToggle.checked) {
      urlInputSection.style.display = 'none';
      fileInputSection.style.display = 'block';
    }
  });

  // Handle file input
  applyFileButton.addEventListener('click', () => {
    const file = fileInput.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const imageDataUrl = event.target.result;
        chrome.storage.sync.set({ backgroundURL: imageDataUrl }, () => {
          document.getElementById('currentURL').textContent = 'Local file applied';

          // Update the current image display
          const currentImage = document.getElementById('currentImage');
          currentImage.src = imageDataUrl; // Set the image source
          currentImage.style.display = 'block'; // Show the image

          chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'updateTheme' });
          });
        });
      };
      reader.readAsDataURL(file);
    }
  });

  // Show alert with custom message
  function showAlert(message) {
    const alertBox = document.getElementById('alert-box');
    const alertMessage = document.getElementById('alert-message');
    alertMessage.textContent = message;
    alertBox.style.display = 'block';

    document.getElementById('alert-close').addEventListener('click', () => {
      alertBox.style.display = 'none';
    });

    // Auto close after 3 seconds
    setTimeout(() => {
      alertBox.style.display = 'none';
    }, 3000);
  }

  // Apply the max width to all title boxes
  window.addEventListener('load', () => {
    const boxes = document.querySelectorAll('.title-box, .theme-selector-box, .example-urls-box');
    let maxWidth = 0;

    // Determine the maximum width
    boxes.forEach(box => {
      const width = box.offsetWidth;
      if (width > maxWidth) {
        maxWidth = width;
      }
    });

    // Apply the maximum width to all boxes
    boxes.forEach(box => {
      box.style.width = `${maxWidth}px`;
    });
  });

  // Handle the Paste button click
  document.getElementById('pastebutton').addEventListener('click', () => {
    navigator.clipboard.readText().then(text => {
      document.getElementById('background-input').value = text; // Paste text into the input box
    }).catch(err => {
      console.error('Failed to read clipboard contents: ', err);
      showAlert('Failed to read clipboard!'); // Optional: Show alert if clipboard access fails
    });
  });

  // Handle the Clear button click to empty the background input
  document.getElementById('clearbutton').addEventListener('click', () => {
    document.getElementById('background-input').value = '';  // Clear the background-input value
  });

  // Color picker logic
  const colorPicker = document.getElementById('theme-color-picker');
  const selectedColor = document.getElementById('selectedColor');
  const applyColorButton = document.getElementById('applyColorButton');

  // Load the saved color from Chrome storage
  chrome.storage.sync.get(['themeColor'], (result) => {
    const savedColor = result.themeColor || '#ffffff'; // Default to white if no color is stored
    colorPicker.value = savedColor; // Set the color picker to the saved value
    selectedColor.textContent = `Selected Color: ${savedColor}`; // Display the saved color
    selectedColor.style.color = savedColor; // Update the preview color
  });

  // Update the displayed color when a new color is selected
  colorPicker.addEventListener('input', (event) => {
    const color = event.target.value;

    // Call the Color API to get the color name
    fetch(`https://www.thecolorapi.com/id?hex=${color.replace('#', '')}`)
      .then(response => response.json())
      .then(data => {
        const colorName = data.name.value || 'Unknown'; // Get the color name or fallback to 'Unknown'
        selectedColor.textContent = `Selected Color: ${color} (${colorName})`;
        selectedColor.style.color = color;
      })
      .catch(error => {
        console.error('Error fetching color name:', error);
        selectedColor.textContent = `Selected Color: ${color} (Error fetching name)`;
      });
  });




  // Apply the selected color
  applyColorButton.addEventListener('click', () => {
    const color = colorPicker.value;
    chrome.storage.sync.set({ themeColor: color }, () => {
      console.log(`Color ${color} applied and stored!`);
    });

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      chrome.tabs.sendMessage(tabs[0].id, { action: 'updateThemeColor', color });
    });
  });

  // Domain management functionality
  const domainInput = document.getElementById('domain-input');
  const addDomainButton = document.getElementById('add-domain-button');

  // Load and display domains list
  function loadDomainsList(domains) {
    const domainsList = document.getElementById('domainsList');
    domainsList.innerHTML = '';

    if (domains.length === 0) {
      domainsList.innerHTML = '<li style="color: #999;">No custom domains added yet. Add domains to enable the extension.</li>';
      return;
    }

    domains.forEach((domain) => {
      const listItem = document.createElement('li');
      listItem.style.display = 'flex';
      listItem.style.justifyContent = 'space-between';
      listItem.style.alignItems = 'center';

      const domainText = document.createElement('span');
      domainText.textContent = domain;

      const removeBtn = document.createElement('button');
      removeBtn.className = 'remove-domain-btn';
      removeBtn.textContent = '✕';
      removeBtn.addEventListener('click', () => {
        removeDomain(domain);
      });

      listItem.appendChild(domainText);
      listItem.appendChild(removeBtn);
      domainsList.appendChild(listItem);
    });
  }

  // Add a new domain
  addDomainButton.addEventListener('click', () => {
    let domain = domainInput.value.trim();

    if (!domain) {
      showAlert('Please enter a domain name');
      return;
    }

    // Normalize domain: remove http/https and trailing slashes
    domain = normalizeDomain(domain);

    // Validate domain format (basic validation)
    if (!isValidDomain(domain)) {
      showAlert('Invalid domain format. Use: example.com or subdomain.example.com');
      return;
    }

    chrome.storage.sync.get(['customDomains'], (result) => {
      let domains = result.customDomains || [];

      if (domains.includes(domain)) {
        showAlert('Domain already added');
        return;
      }

      domains.push(domain);
      chrome.storage.sync.set({ customDomains: domains }, () => {
        showAlert('Domain added successfully!');
        domainInput.value = '';
        loadDomainsList(domains);
      });
    });
  });

  // Remove a domain
  function removeDomain(domain) {
    chrome.storage.sync.get(['customDomains'], (result) => {
      let domains = result.customDomains || [];
      domains = domains.filter(d => d !== domain);
      chrome.storage.sync.set({ customDomains: domains }, () => {
        showAlert('Domain removed');
        loadDomainsList(domains);
      });
    });
  }

  // Normalize domain by removing http/https protocols and trailing slashes
  function normalizeDomain(domain) {
    // Remove http:// or https://
    domain = domain.replace(/^https?:\/\//, '');
    // Remove trailing slashes
    domain = domain.replace(/\/+$/, '');
    return domain;
  }

  // Validate domain format
  function isValidDomain(domain) {
    const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
    return domainRegex.test(domain);
  }
});
