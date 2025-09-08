// EcoQR Main Application
class EcoQRApp {
    constructor() {
        this.selectedWasteType = '';
        this.currentQRData = '';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setCurrentDate();
        this.forceInputVisibility();
        console.log('🌱 EcoQR App initialized successfully!');
    }

    setupEventListeners() {
        // Waste type selection
        document.querySelectorAll('.waste-type-card').forEach(card => {
            card.addEventListener('click', (e) => {
                const wasteType = card.dataset.type;
                this.selectWasteType(wasteType);
            });
        });

        // Form submission
        const form = document.getElementById('dataForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.generateQR();
            });
        }

        // Accuracy slider
        const accuracySlider = document.getElementById('accuracy');
        if (accuracySlider) {
            accuracySlider.addEventListener('input', (e) => {
                document.getElementById('accuracyValue').textContent = e.target.value + '%';
            });
        }
    }

    selectWasteType(type) {
        this.selectedWasteType = type;

        // Add selection animation
        const selectedCard = document.querySelector(`[data-type="${type}"]`);
        selectedCard.style.transform = 'scale(0.95)';

        setTimeout(() => {
            selectedCard.style.transform = '';
            this.showSection('wasteForm');
            this.updateFormForWasteType(type);
        }, 150);
    }

    updateFormForWasteType(type) {
        const formTitle = document.getElementById('formTitle');
        const compostGroup = document.getElementById('compostGroup');

        formTitle.textContent = `${type.charAt(0).toUpperCase() + type.slice(1)} Waste Details`;

        // Show compost yield only for organic waste
        if (type === 'organic') {
            compostGroup.style.display = 'block';
            document.getElementById('compostYield').required = true;
        } else {
            compostGroup.style.display = 'none';
            document.getElementById('compostYield').required = false;
        }
    }

    async generateQR() {
        if (!this.validateForm()) {
            return;
        }

        // Show QR section and loading
        this.showSection('qrResult');
        document.getElementById('spinner').style.display = 'flex';
        document.getElementById('qrContainer').style.display = 'none';

        // Collect form data
        const formData = this.collectFormData();
        const dataString = this.createDataString(formData);
        this.currentQRData = dataString;

        try {
            // Generate QR code using QRCode library
            await this.generateQRCode(dataString);

            // Show result
            document.getElementById('spinner').style.display = 'none';
            document.getElementById('qrContainer').style.display = 'block';
            document.getElementById('dataString').textContent = dataString;

            console.log('✅ QR Code generated successfully!');
        } catch (error) {
            console.error('❌ QR Generation failed:', error);
            document.getElementById('spinner').style.display = 'none';
            alert('Failed to generate QR code. Please try again.');
        }
    }

    async generateQRCode(dataString) {
        return new Promise((resolve, reject) => {
            try {
                const qrContainer = document.getElementById('qrCode');
                qrContainer.innerHTML = ''; // Clear previous QR

                const qrDiv = document.createElement('div');
                qrDiv.id = 'qr-display';
                qrDiv.style.background = 'white';
                qrDiv.style.padding = '20px';
                qrDiv.style.borderRadius = '12px';
                qrDiv.style.display = 'inline-block';

                qrContainer.appendChild(qrDiv);

                // Generate QR code
                new QRCode(qrDiv, {
                    text: dataString,
                    width: 200,
                    height: 200,
                    colorDark: '#2c2c2c',
                    colorLight: '#ffffff',
                    correctLevel: QRCode.CorrectLevel.M
                });

                setTimeout(resolve, 500); // Small delay to ensure rendering
            } catch (error) {
                reject(error);
            }
        });
    }

    validateForm() {
        const requiredFields = ['userId', 'binId', 'weight', 'date'];

        if (this.selectedWasteType === 'organic') {
            requiredFields.push('compostYield');
        }

        for (const field of requiredFields) {
            const element = document.getElementById(field);
            if (!element.value.trim()) {
                alert(`Please fill in ${field.replace(/([A-Z])/g, ' $1').toLowerCase()}`);
                element.focus();
                return false;
            }
        }

        return true;
    }

    collectFormData() {
        const weight = document.getElementById('weight').value;
        const weightUnit = document.getElementById('weightUnit').value;
        const compostYield = document.getElementById('compostYield').value;
        const compostUnit = document.getElementById('compostUnit').value;

        return {
            userId: document.getElementById('userId').value,
            wasteType: this.selectedWasteType,
            weight: `${weight}${weightUnit}`,
            compostYield: this.selectedWasteType === 'organic' ?
                `${compostYield}${compostUnit}` : '--',
            accuracy: `${document.getElementById('accuracy').value}%`,
            date: document.getElementById('date').value,
            binId: document.getElementById('binId').value
        };
    }

    createDataString(formData) {
        const { userId, wasteType, weight, compostYield, accuracy, date, binId } = formData;
        return `${userId}|${wasteType.charAt(0).toUpperCase() + wasteType.slice(1)}|${weight}|${compostYield}|${accuracy}|${date}|${binId}`;
    }

    showSection(sectionId) {
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });

        document.getElementById(sectionId).classList.add('active');

        // Re-apply input fixes
        setTimeout(() => this.forceInputVisibility(), 100);
    }

    setCurrentDate() {
        const today = new Date().toISOString().split('T')[0];
        const dateInput = document.getElementById('date');
        if (dateInput) {
            dateInput.value = today;
        }
    }

    forceInputVisibility() {
        const inputs = document.querySelectorAll('input[type="number"], input[type="text"], input[type="date"], select');
        inputs.forEach(input => {
            input.style.color = '#000000';
            input.style.webkitTextFillColor = '#000000';
            input.style.background = '#ffffff';
        });
    }

    // QR Actions
    downloadQR() {
        try {
            const canvas = document.querySelector('#qr-display canvas');
            if (canvas) {
                const link = document.createElement('a');
                link.download = `eco-qr-${Date.now()}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
                console.log('✅ QR Code downloaded!');
            } else {
                alert('No QR code to download');
            }
        } catch (error) {
            console.error('Download error:', error);
            alert('Download failed');
        }
    }

    shareQR() {
        if (navigator.share) {
            navigator.share({
                title: 'EcoQR - Waste Management',
                text: `Waste disposal QR: ${this.currentQRData}`,
                url: window.location.href
            });
        } else if (navigator.clipboard) {
            navigator.clipboard.writeText(this.currentQRData);
            alert('📋 QR data copied to clipboard!');
        } else {
            alert('Sharing not supported on this device');
        }
    }

    printQR() {
        const canvas = document.querySelector('#qr-display canvas');
        if (canvas) {
            const dataUrl = canvas.toDataURL();
            const printWindow = window.open('', '_blank');
            printWindow.document.write(`
                <html>
                    <head><title>EcoQR - Waste Management</title></head>
                    <body style="text-align: center; font-family: Arial, sans-serif;">
                        <h2>🌱 EcoQR - Waste Management</h2>
                        <img src="${dataUrl}" style="margin: 20px;">
                        <p><strong>Data:</strong> ${this.currentQRData}</p>
                        <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
                    </body>
                </html>
            `);
            printWindow.document.close();
            printWindow.print();
        } else {
            alert('No QR code to print');
        }
    }
}

// Navigation functions (global for HTML onclick)
function goBack() {
    const currentSection = document.querySelector('.section.active').id;

    if (currentSection === 'wasteForm') {
        window.app.showSection('typeSelection');
    } else if (currentSection === 'qrResult') {
        window.app.showSection('wasteForm');
    }
}

function downloadQR() { window.app.downloadQR(); }
function shareQR() { window.app.shareQR(); }
function printQR() { window.app.printQR(); }

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new EcoQRApp();
});
// PWA Service Worker Registration and Install Prompt
class PWAManager {
    constructor() {
        this.deferredPrompt = null;
        this.init();
    }

    init() {
        this.registerServiceWorker();
        this.setupInstallPrompt();
        this.setupPWAStatus();
    }

    async registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            try {
                const registration = await navigator.serviceWorker.register('/service-worker.js');

                registration.addEventListener('updatefound', () => {
                    console.log('🔄 Service Worker update found');
                    this.showUpdateNotification();
                });

                console.log('✅ SW registered:', registration);

                // Show offline capability toast
                setTimeout(() => {
                    this.showOfflineToast();
                }, 2000);

            } catch (registrationError) {
                console.log('❌ SW registration failed:', registrationError);
            }
        }
    }

    setupInstallPrompt() {
        window.addEventListener('beforeinstallprompt', (e) => {
            console.log('💾 Install prompt available');

            // Prevent Chrome 67 and earlier from automatically showing the prompt
            e.preventDefault();

            // Stash the event so it can be triggered later
            this.deferredPrompt = e;

            // Show custom install button
            this.showInstallButton();
        });

        // Track successful installs
        window.addEventListener('appinstalled', () => {
            console.log('🎉 EcoQR installed successfully!');
            this.showInstallSuccessToast();
            this.deferredPrompt = null;
        });
    }

    setupPWAStatus() {
        // Check if running as PWA
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
        const isFullscreen = window.matchMedia('(display-mode: fullscreen)').matches;
        const isMinimalUI = window.matchMedia('(display-mode: minimal-ui)').matches;

        if (isStandalone || isFullscreen || isMinimalUI) {
            console.log('📱 Running as PWA');
            document.body.classList.add('pwa-mode');
        }

        // Track online/offline status
        window.addEventListener('online', () => {
            console.log('🌐 Back online');
            this.showOnlineToast();
        });

        window.addEventListener('offline', () => {
            console.log('📱 Gone offline');
            this.showOfflineToast();
        });
    }

    showInstallButton() {
        // Create floating install button
        const installBtn = document.createElement('button');
        installBtn.innerHTML = '📲 Install App';
        installBtn.className = 'install-btn clay-btn primary';
        installBtn.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 1000;
            padding: 12px 20px;
            border-radius: 25px;
            box-shadow: 0 4px 20px rgba(76, 175, 80, 0.3);
            animation: bounceIn 0.6s ease;
        `;

        installBtn.addEventListener('click', () => {
            this.promptInstall();
        });

        document.body.appendChild(installBtn);

        // Remove button after 10 seconds if not clicked
        setTimeout(() => {
            if (document.body.contains(installBtn)) {
                installBtn.style.animation = 'fadeOut 0.3s ease';
                setTimeout(() => installBtn.remove(), 300);
            }
        }, 10000);
    }

    async promptInstall() {
        if (this.deferredPrompt) {
            // Show the install prompt
            this.deferredPrompt.prompt();

            // Wait for the user to respond to the prompt
            const { outcome } = await this.deferredPrompt.userChoice;

            if (outcome === 'accepted') {
                console.log('✅ User accepted the install prompt');
            } else {
                console.log('❌ User dismissed the install prompt');
            }

            // Clear the prompt
            this.deferredPrompt = null;

            // Remove install button
            const installBtn = document.querySelector('.install-btn');
            if (installBtn) {
                installBtn.remove();
            }
        }
    }

    showUpdateNotification() {
        const updateToast = this.createToast('🔄 App update available! Refresh to get the latest version.', 'info', 8000);
        updateToast.style.cursor = 'pointer';
        updateToast.addEventListener('click', () => {
            window.location.reload();
        });
    }

    showInstallSuccessToast() {
        this.createToast('🎉 EcoQR installed successfully! You can now use it offline.', 'success', 5000);
    }

    showOnlineToast() {
        this.createToast('🌐 Back online! All features available.', 'success', 3000);
    }

    showOfflineToast() {
        this.createToast('📱 Offline mode active. Your QR codes will be saved locally.', 'info', 4000);
    }

    createToast(message, type = 'info', duration = 3000) {
        const toast = document.createElement('div');
        toast.className = `pwa-toast pwa-toast-${type}`;
        toast.innerHTML = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#4CAF50' : type === 'info' ? '#2196F3' : '#FF9800'};
            color: white;
            padding: 16px 20px;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.2);
            z-index: 10000;
            max-width: 300px;
            animation: slideInRight 0.3s ease;
            font-weight: 500;
            font-size: 14px;
            line-height: 1.4;
        `;

        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 300);
        }, duration);

        return toast;
    }
}

// Enhanced EcoQRApp with offline support
EcoQRApp.prototype.saveOfflineQR = function(qrData) {
    try {
        const offlineQRs = JSON.parse(localStorage.getItem('offlineQRData') || '[]');
        offlineQRs.push({
            data: qrData,
            timestamp: new Date().toISOString(),
            synced: false
        });
        localStorage.setItem('offlineQRData', JSON.stringify(offlineQRs));
        console.log('💾 QR data saved offline');
    } catch (error) {
        console.error('Failed to save offline data:', error);
    }
};

// Initialize PWA Manager
document.addEventListener('DOMContentLoaded', () => {
    window.pwaManager = new PWAManager();

    // Add PWA animations CSS
    const style = document.createElement('style');
    style.textContent = `
        @keyframes bounceIn {
            from { transform: scale(0); opacity: 0; }
            50% { transform: scale(1.1); }
            to { transform: scale(1); opacity: 1; }
        }

        @keyframes slideInRight {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }

        @keyframes slideOutRight {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }

        @keyframes fadeOut {
            from { opacity: 1; }
            to { opacity: 0; }
        }

        .pwa-mode {
            /* Styles for when running as installed PWA */
            --header-height: 0px; /* Hide browser chrome */
        }
    `;
    document.head.appendChild(style);
});
