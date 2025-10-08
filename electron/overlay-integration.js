// OSD Overlay Integration for Keyboards
// Add this script to your configure page to enable OSD overlay functionality

class KeyboardsOSD {
    constructor() {
        this.isElectron = typeof window.electronAPI !== 'undefined';
        this.overlayVisible = false;
        this.init();
    }

    init() {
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
        // Create overlay toggle button
        const overlayBtn = document.createElement('button');
        overlayBtn.innerHTML = '📺 Show OSD';
        overlayBtn.style.cssText = `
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
        `;
        
        overlayBtn.onclick = () => this.toggleOverlay();
        document.body.appendChild(overlayBtn);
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
            await window.electronAPI.showKeyboardsOverlay();
            this.overlayVisible = true;
            console.log('Keyboards OSD overlay shown');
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
        const keyboardsDiv = document.querySelector('.keyboards');
        if (!keyboardsDiv) {
            console.warn('Keyboards div not found');
            return;
        }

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

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new KeyboardsOSD();
    });
} else {
    new KeyboardsOSD();
}

// Export for manual initialization if needed
window.KeyboardsOSD = KeyboardsOSD;
