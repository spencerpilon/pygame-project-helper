import * as vscode from "vscode";
import * as path from "path";
import * as fs from "fs";
import { execSync } from "child_process";

const SETTINGS_FILE = "game_settings.json";
const DEFAULT_SETTINGS = {
  width: 800,
  height: 600,
  fullscreen: false,
};

const PYTHON_MODULE_FILE = "pygame_settings.py";

export function activate(context: vscode.ExtensionContext) {
  const provider = new PygameProjectProvider(context.extensionUri, context);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider("pygameProjectHelper", provider)
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("pygameProjectHelper.refresh", () => {
      provider.refresh();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(
      "pygameProjectHelper.installSettingsModule",
      () => {
        installSettingsModule(context);
      }
    )
  );

  // Auto-install on activation if not present
  provider.installSettingsModuleIfNeeded(context);
}

function installSettingsModule(context: vscode.ExtensionContext) {
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  if (!workspaceFolder) {
    vscode.window.showErrorMessage("No workspace folder found");
    return;
  }

  const sourcePath = path.join(
    context.extensionPath,
    "resources",
    PYTHON_MODULE_FILE
  );
  const targetPath = path.join(workspaceFolder.uri.fsPath, PYTHON_MODULE_FILE);

  if (!fs.existsSync(sourcePath)) {
    vscode.window.showErrorMessage(
      `Source file not found: ${sourcePath}. Please reinstall the extension.`
    );
    return;
  }

  try {
    fs.copyFileSync(sourcePath, targetPath);
    vscode.window.showInformationMessage(
      `Installed ${PYTHON_MODULE_FILE} to workspace root.`
    );
  } catch (error) {
    vscode.window.showErrorMessage(
      `Failed to install ${PYTHON_MODULE_FILE}: ${error}`
    );
  }
}

class PygameProjectProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = "pygameProjectHelper";

  private _view?: vscode.WebviewView;

  constructor(
    private readonly _extensionUri: vscode.Uri,
    private readonly _context: vscode.ExtensionContext
  ) {}

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ) {
    this._view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri],
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    webviewView.webview.onDidReceiveMessage(
      (message: any) => {
        switch (message.command) {
          case "loadSettings":
            this.loadSettings();
            return;
          case "saveSettings":
            this.saveSettings(
              message.width,
              message.height,
              message.fullscreen
            );
            return;
          case "runGame":
            this.runGame();
            return;
        }
      },
      null,
      []
    );

    // Load initial settings
    this.loadSettings();
  }

  public refresh() {
    if (this._view) {
      this._view.webview.html = this._getHtmlForWebview(this._view.webview);
      this.loadSettings();
    }
  }

  private loadSettings() {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      return;
    }

    const settingsPath = path.join(workspaceFolder.uri.fsPath, SETTINGS_FILE);

    let settings = DEFAULT_SETTINGS;

    if (fs.existsSync(settingsPath)) {
      try {
        const content = fs.readFileSync(settingsPath, "utf8");
        settings = JSON.parse(content);
        // Ensure all required fields exist
        settings = {
          width: settings.width ?? DEFAULT_SETTINGS.width,
          height: settings.height ?? DEFAULT_SETTINGS.height,
          fullscreen: settings.fullscreen ?? DEFAULT_SETTINGS.fullscreen,
        };
      } catch (error) {
        // Silently fall back to defaults if file is corrupted
      }
    } else {
      // Create default settings file
      this.saveSettings(
        DEFAULT_SETTINGS.width,
        DEFAULT_SETTINGS.height,
        DEFAULT_SETTINGS.fullscreen
      );
    }

    if (this._view) {
      this._view.webview.postMessage({
        command: "updateSettings",
        width: settings.width,
        height: settings.height,
        fullscreen: settings.fullscreen,
      });
    }
  }

  private saveSettings(width: number, height: number, fullscreen: boolean) {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      vscode.window.showErrorMessage("No workspace folder found");
      return;
    }

    const settingsPath = path.join(workspaceFolder.uri.fsPath, SETTINGS_FILE);
    const settings = {
      width: width,
      height: height,
      fullscreen: fullscreen,
    };

    try {
      fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
    } catch (error) {
      vscode.window.showErrorMessage(`Failed to save settings: ${error}`);
    }
  }

  private runGame() {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      vscode.window.showErrorMessage("No workspace folder found");
      return;
    }

    const mainPyPath = path.join(workspaceFolder.uri.fsPath, "main.py");

    if (!fs.existsSync(mainPyPath)) {
      vscode.window.showErrorMessage("main.py not found in workspace root");
      return;
    }

    // Save settings before running
    if (this._view) {
      this._view.webview.postMessage({
        command: "saveBeforeRun",
      });
    }

    // Determine which command to use (uv or python)
    const useUv = this.checkUvAvailable();
    const command = useUv ? "uv run main.py" : "python main.py";

    // Execute the game
    const terminal = vscode.window.createTerminal("Pygame Game");
    terminal.show();
    terminal.sendText(`cd "${workspaceFolder.uri.fsPath}" && ${command}`);
  }

  public installSettingsModuleIfNeeded(context: vscode.ExtensionContext) {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      return;
    }

    const targetPath = path.join(
      workspaceFolder.uri.fsPath,
      PYTHON_MODULE_FILE
    );

    // Only install if it doesn't exist
    if (!fs.existsSync(targetPath)) {
      const sourcePath = path.join(
        context.extensionPath,
        "resources",
        PYTHON_MODULE_FILE
      );

      if (fs.existsSync(sourcePath)) {
        try {
          fs.copyFileSync(sourcePath, targetPath);
        } catch (error) {
          // Silently fail - user can install manually if needed
        }
      }
    }
  }

  private checkUvAvailable(): boolean {
    try {
      execSync("uv --version", { stdio: "ignore" });
      return true;
    } catch {
      return false;
    }
  }

  private _getHtmlForWebview(webview: vscode.Webview) {
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, "media", "sidebar.js")
    );
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, "media", "style.css")
    );

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link href="${styleUri}" rel="stylesheet">
    <title>Pygame Project Helper</title>
</head>
<body>
    <div class="container">
        <h2>Pygame Settings</h2>
        
        <div class="form-group">
            <label for="width">Window Width:</label>
            <input type="number" id="width" min="1" value="800">
        </div>
        
        <div class="form-group">
            <label for="height">Window Height:</label>
            <input type="number" id="height" min="1" value="600">
        </div>
        
        <div class="form-group">
            <label for="fullscreen">
                <input type="checkbox" id="fullscreen">
                Fullscreen
            </label>
        </div>
        
        <button id="runGame">Run Game</button>
    </div>
    
    <script src="${scriptUri}"></script>
</body>
</html>`;
  }
}
