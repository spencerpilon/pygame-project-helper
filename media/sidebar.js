(function() {
    const vscode = acquireVsCodeApi();

    const widthInput = document.getElementById('width');
    const heightInput = document.getElementById('height');
    const fullscreenCheckbox = document.getElementById('fullscreen');
    const runGameButton = document.getElementById('runGame');

    // Load settings when page loads
    vscode.postMessage({
        command: 'loadSettings'
    });

    // Listen for settings updates from extension
    window.addEventListener('message', event => {
        const message = event.data;
        
        switch (message.command) {
            case 'updateSettings':
                widthInput.value = message.width;
                heightInput.value = message.height;
                fullscreenCheckbox.checked = message.fullscreen;
                break;
            case 'saveBeforeRun':
                // Save current values before running
                saveSettings();
                break;
        }
    });

    // Save settings when inputs change
    function saveSettings() {
        const width = parseInt(widthInput.value, 10);
        const height = parseInt(heightInput.value, 10);
        const fullscreen = fullscreenCheckbox.checked;

        vscode.postMessage({
            command: 'saveSettings',
            width: width,
            height: height,
            fullscreen: fullscreen
        });
    }

    // Debounce save to avoid too many writes
    let saveTimeout;
    function debouncedSave() {
        clearTimeout(saveTimeout);
        saveTimeout = setTimeout(saveSettings, 500);
    }

    widthInput.addEventListener('input', debouncedSave);
    heightInput.addEventListener('input', debouncedSave);
    fullscreenCheckbox.addEventListener('change', saveSettings);

    // Run game button
    runGameButton.addEventListener('click', () => {
        // Save settings first
        saveSettings();
        
        // Then run the game
        vscode.postMessage({
            command: 'runGame'
        });
    });
})();

