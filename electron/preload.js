const { contextBridge, ipcRenderer } = require('electron');

// Expose HID API to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // HID functionality will be available through navigator.hid in the renderer
  // This is a secure way to enable HID without exposing Node.js APIs
  isHIDSupported: () => {
    return typeof navigator !== 'undefined' && 'hid' in navigator;
  },
  
  // Overlay functionality
  showOverlay: () => ipcRenderer.invoke('show-overlay'),
  closeOverlay: () => ipcRenderer.invoke('close-overlay'),
  updateOverlayContent: (content) => ipcRenderer.invoke('update-overlay-content', content),
  extractKeyboardsContent: () => ipcRenderer.invoke('extract-keyboards-content'),
  
  // Helper function to show keyboards overlay
  showKeyboardsOverlay: async () => {
    await ipcRenderer.invoke('show-overlay');
    const content = await ipcRenderer.invoke('extract-keyboards-content');
    await ipcRenderer.invoke('update-overlay-content', content);
  }
});
