const { app, BrowserWindow, session, ipcMain } = require("electron");
const path = require("path");

// Disable HID blocklist to allow access to all HID devices
app.commandLine.appendSwitch('disable-hid-blocklist');

let overlayWindow = null;

function createOverlayWindow() {
  if (overlayWindow) {
    overlayWindow.close();
  }
  
  overlayWindow = new BrowserWindow({
    width: 400,
    height: 300,
    frame: false,           // No window frame
    alwaysOnTop: true,      // Always on top
    transparent: true,      // Transparent background
    skipTaskbar: true,      // Don't show in taskbar
    resizable: false,       // Fixed size
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // Create overlay HTML content
  const overlayHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body {
          margin: 0;
          padding: 10px;
          background: rgba(0, 0, 0, 0.8);
          color: white;
          font-family: Arial, sans-serif;
          border-radius: 8px;
          backdrop-filter: blur(10px);
        }
        .overlay-content {
          max-height: 280px;
          overflow-y: auto;
        }
        .keyboard-item {
          margin: 5px 0;
          padding: 8px;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 4px;
          border: 1px solid rgba(255, 255, 255, 0.2);
        }
        .close-btn {
          position: absolute;
          top: 5px;
          right: 10px;
          background: rgba(255, 0, 0, 0.7);
          color: white;
          border: none;
          border-radius: 50%;
          width: 20px;
          height: 20px;
          cursor: pointer;
          font-size: 12px;
        }
        .title {
          font-weight: bold;
          margin-bottom: 10px;
          text-align: center;
        }
      </style>
    </head>
    <body>
      <button class="close-btn" onclick="window.electronAPI.closeOverlay()">×</button>
      <div class="title">Keyboards OSD</div>
      <div class="overlay-content" id="keyboardsContent">
        Loading keyboards...
      </div>
    </body>
    </html>
  `;

  overlayWindow.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(overlayHTML));
  
  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      webSecurity: false, // Disable web security for HID access
      experimentalFeatures: true,
      // Enable HID support
      enableBlinkFeatures: "WebHID",
      preload: path.join(__dirname, 'preload.js'),
      // Additional HID-related settings
      allowRunningInsecureContent: true,
      experimentalCanvasFeatures: true,
    },
  });

  // Handle HID device selection - this is the key part!
  win.webContents.session.on('select-hid-device', (event, details, callback) => {
    console.log('HID device selection requested:', details);
    event.preventDefault();
    
    if (details.deviceList && details.deviceList.length > 0) {
      // Show all available devices and let user choose
      console.log('Available HID devices:', details.deviceList);
      // For now, select the first device automatically
      // In a real app, you might want to show a custom device picker
      callback(details.deviceList[0].deviceId);
    } else {
      console.log('No HID devices found');
      callback(); // No device selected
    }
  });

  // Set device permission handler for HID devices
  win.webContents.session.setDevicePermissionHandler((details) => {
    console.log('Device permission requested:', details);
    if (details.deviceType === 'hid') {
      return true; // Grant permission for HID devices
    }
    return false; // Deny other device types
  });

  // Listen for HID device events
  win.webContents.session.on('hid-device-added', (event, device) => {
    console.log('HID device added:', device);
  });

  win.webContents.session.on('hid-device-removed', (event, device) => {
    console.log('HID device removed:', device);
  });

  // Load the HID example HTML file
  //win.loadFile("hid-example.html");
  
  // Load overlay test page
  // win.loadFile("overlay-test.html");
  
  // Load from your web server
   win.loadURL("http://localhost:3000");  

  // Inject overlay functionality when page loads
  win.webContents.on('did-finish-load', () => {
    const url = win.webContents.getURL();
    console.log('Page loaded:', url);
    
    // Inject overlay script on any page (we'll check for keyboards div inside)
    injectOverlayScript(win);
  });

  // Open devtools for debugging
  win.webContents.openDevTools();
  
  return win;
}

// Function to inject overlay script into the configure page
function injectOverlayScript(win) {
  const overlayScript = `
    (function() {
      // OSD Overlay Integration for Keyboards
      class KeyboardsOSD {
        constructor() {
          this.isElectron = typeof window.electronAPI !== 'undefined';
          this.overlayVisible = false;
          this.init();
        }

        init() {
          console.log('KeyboardsOSD initializing...');
          console.log('isElectron:', this.isElectron);
          
          if (!this.isElectron) {
            console.log('OSD overlay requires Electron environment');
            return;
          }

          // Add overlay toggle button to the page
          this.addOverlayButton();
          
          // Auto-refresh overlay content when keyboards div changes
          this.observeKeyboardsDiv();
        }

        addOverlayButton() {
          // Check if button already exists
          if (document.getElementById('osd-overlay-btn')) {
            console.log('Overlay button already exists');
            return;
          }
          
          console.log('Creating overlay button...');
          
          // Create overlay toggle button
          const overlayBtn = document.createElement('button');
          overlayBtn.id = 'osd-overlay-btn';
          overlayBtn.innerHTML = '📺 Show OSD';
          overlayBtn.style.cssText = \`
            position: fixed;
            top: 10px;
            right: 10px;
            z-index: 1000;
            background: #007bff;
            color: white;
            border: none;
            padding: 8px 12px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 12px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
          \`;
          
          overlayBtn.onclick = () => this.toggleOverlay();
          document.body.appendChild(overlayBtn);
          console.log('Overlay button created and added to page');
        }

        async toggleOverlay() {
          if (this.overlayVisible) {
            await this.hideOverlay();
          } else {
            await this.showOverlay();
          }
        }

        async showOverlay() {
          try {
            console.log('Showing overlay...');
            await window.electronAPI.showOverlay();
            
            // Wait a bit before extracting content to avoid HID interference
            setTimeout(async () => {
              try {
                const content = await window.electronAPI.extractKeyboardsContent();
                console.log('Extracted content length:', content.length);
                await window.electronAPI.updateOverlayContent(content);
                this.overlayVisible = true;
                console.log('Keyboards OSD overlay shown with content');
              } catch (error) {
                console.error('Error updating overlay content:', error);
                // Show a fallback message
                const fallbackContent = '<div class="keyboard-item"><p>Keyboards OSD is active</p><p>Navigate to the configure page to see keyboard information</p></div>';
                await window.electronAPI.updateOverlayContent(fallbackContent);
                this.overlayVisible = true;
              }
            }, 500);
            
          } catch (error) {
            console.error('Error showing overlay:', error);
          }
        }

        async hideOverlay() {
          try {
            await window.electronAPI.closeOverlay();
            this.overlayVisible = false;
            console.log('Keyboards OSD overlay hidden');
          } catch (error) {
            console.error('Error hiding overlay:', error);
          }
        }

        async refreshOverlay() {
          if (!this.overlayVisible) return;
          
          try {
            const content = await window.electronAPI.extractKeyboardsContent();
            await window.electronAPI.updateOverlayContent(content);
            console.log('Overlay content refreshed');
          } catch (error) {
            console.error('Error refreshing overlay:', error);
          }
        }

        observeKeyboardsDiv() {
          // Check for keyboards div with a delay to ensure page is fully loaded
          setTimeout(() => {
            const keyboardsDiv = document.querySelector('.keyboards');
            if (!keyboardsDiv) {
              console.warn('Keyboards div not found - will check again later');
              // Try again after a longer delay
              setTimeout(() => {
                const keyboardsDivRetry = document.querySelector('.keyboards');
                if (keyboardsDivRetry) {
                  this.setupObserver(keyboardsDivRetry);
                }
              }, 2000);
              return;
            }
            this.setupObserver(keyboardsDiv);
          }, 1000);
        }
        
        setupObserver(keyboardsDiv) {
          // Use MutationObserver to detect changes in keyboards div
          const observer = new MutationObserver(() => {
            if (this.overlayVisible) {
              this.refreshOverlay();
            }
          });

          observer.observe(keyboardsDiv, {
            childList: true,
            subtree: true,
            attributes: true,
            characterData: true
          });

          console.log('Watching keyboards div for changes');
        }
      }

      // Initialize the overlay functionality
      if (typeof window.KeyboardsOSD === 'undefined') {
        console.log('Injecting KeyboardsOSD...');
        window.KeyboardsOSD = new KeyboardsOSD();
        console.log('Keyboards OSD overlay functionality injected');
      } else {
        console.log('KeyboardsOSD already exists');
      }
    })();
  `;

  win.webContents.executeJavaScript(overlayScript);
}

// IPC handlers for overlay functionality
ipcMain.handle('show-overlay', async () => {
  createOverlayWindow();
  return true;
});

ipcMain.handle('close-overlay', async () => {
  if (overlayWindow) {
    overlayWindow.close();
    overlayWindow = null;
  }
  return true;
});

ipcMain.handle('update-overlay-content', async (event, content) => {
  if (overlayWindow) {
    await overlayWindow.webContents.executeJavaScript(`
      const contentDiv = document.getElementById('keyboardsContent');
      if (contentDiv) {
        contentDiv.innerHTML = \`${content.replace(/`/g, '\\`')}\`;
      }
    `);
  }
  return true;
});

ipcMain.handle('extract-keyboards-content', async (event) => {
  try {
    // Instead of creating a new window, extract from the current window
    const currentWindow = BrowserWindow.fromWebContents(event.sender);
    if (!currentWindow) {
      return '<p>No current window found</p>';
    }
    
    // Extract the keyboards div content from the current page with better error handling
    const content = await currentWindow.webContents.executeJavaScript(`
      (function() {
        try {
          console.log('Looking for keyboards div...');
          const keyboardsDiv = document.querySelector('.keyboards');
          console.log('Keyboards div found:', !!keyboardsDiv);
          
          if (keyboardsDiv) {
            console.log('Keyboards div content length:', keyboardsDiv.innerHTML.length);
            return keyboardsDiv.innerHTML;
          } else {
            console.log('No keyboards div found, checking for alternatives...');
            // Try to find any div that might contain keyboard info
            const allDivs = document.querySelectorAll('div');
            for (let div of allDivs) {
              if (div.className && div.className.includes('keyboard')) {
                console.log('Found keyboard-related div:', div.className);
                return div.innerHTML;
              }
            }
            return '<p>No keyboards div found on current page</p>';
          }
        } catch (error) {
          console.error('Error in script execution:', error);
          return '<p>Error in script: ' + error.message + '</p>';
        }
      })();
    `);
    
    return content;
  } catch (error) {
    console.error('Error extracting keyboards content:', error);
    return '<p>Error loading keyboards content: ' + error.message + '</p>';
  }
});

app.whenReady().then(() => {
  createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
