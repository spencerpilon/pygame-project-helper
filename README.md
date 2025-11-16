# Pygame Project Helper

A VS Code extension that provides a simple sidebar panel to configure and run Pygame projects.

## Features

- **Sidebar Panel**: Configure Pygame window settings (width, height, fullscreen)
- **Persistent Settings**: Settings are saved to `game_settings.json` in your project root
- **Run Game**: One-click button to execute `python main.py`

## Usage

1. Open a workspace in VS Code
2. The "Pygame Project Assistant" panel will appear in the Explorer sidebar
3. Configure your window settings:
   - Set window width and height
   - Toggle fullscreen mode
4. Click "Run Game" to execute `python main.py`

## Settings File

The extension creates and manages `game_settings.json` in your workspace root:

```json
{
  "width": 800,
  "height": 600,
  "fullscreen": false
}
```

Your `main.py` should read this file to configure the Pygame window.

## Development

```bash
npm install
npm run compile
```

Press F5 to launch a new Extension Development Host window with the extension loaded.

## Requirements

- VS Code 1.74.0 or higher
- Python installed and available in PATH

