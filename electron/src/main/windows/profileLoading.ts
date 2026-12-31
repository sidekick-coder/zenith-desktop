import { BrowserWindow } from 'electron';
import type { ProfileSchema } from 'core/schemas/profile.js';
import settings from '../facades/settings.ts';
import path from 'node:path';

export async function createProfileLoadingWindow(profile: ProfileSchema) {
    const darkMode = await settings.get('darkMode', false);
    const colors = darkMode
        ? {
            background: '#09090b',
            card: '#09090b',
            foreground: '#fafafa',
            muted: '#a1a1aa',
            border: '#27272a',
            accent: '#fafafa',
        }
        : {
            background: '#fafafa',
            card: '#ffffff',
            foreground: '#09090b',
            muted: '#71717a',
            border: '#e4e4e7',
            accent: '#18181b',
        };

    const window = new BrowserWindow({
        width: 420,
        height: 240,
        title: `Starting ${profile.name || profile.id}`,
        resizable: false,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        backgroundColor: colors.background,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
        },
    });

    window.setMenuBarVisibility(false);

    const title = escapeHtml(profile.name || profile.id);
    const html = `
        <!doctype html>
        <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    :root {
                        color-scheme: ${darkMode ? 'dark' : 'light'};
                        font-family: Inter, ui-sans-serif, system-ui, sans-serif;
                    }
                    body {
                        align-items: center;
                        background: ${colors.background};
                        color: ${colors.foreground};
                        display: flex;
                        height: 100vh;
                        justify-content: center;
                        margin: 0;
                    }
                    .content {
                        align-items: center;
                        background: ${colors.card};
                        border-radius: 10px;
                        box-shadow: 0 10px 25px rgba(0, 0, 0, ${darkMode ? '0.25' : '0.08'});
                        box-sizing: border-box;
                        display: flex;
                        flex-direction: column;
                        justify-content: center;
                        padding: 24px;
                        text-align: center;
                        width: calc(100% - 40px);
                    }
                    .header { align-items: center; display: flex; gap: 12px; justify-content: center; }
                    .spinner {
                        animation: spin 1s linear infinite;
                        border: 2px solid ${colors.border};
                        border-bottom-color: ${colors.accent};
                        border-radius: 50%;
                        flex: 0 0 auto;
                        height: 16px;
                        width: 16px;
                    }
                    h1 { font-size: 14px; font-weight: 600; letter-spacing: -0.01em; margin: 0; }
                    p { color: ${colors.muted}; font-size: 12px; line-height: 1.5; margin: 16px 0 0; }
                    pre {
                        background: ${colors.background};
                        border: 1px solid ${colors.border};
                        border-radius: 6px;
                        box-sizing: border-box;
                        color: ${colors.muted};
                        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
                        font-size: 10px;
                        margin: 16px 0 0;
                        max-height: 100px;
                        overflow: auto;
                        padding: 8px;
                        text-align: left;
                        white-space: pre-wrap;
                        width: 100%;
                    }
                    @keyframes spin { to { transform: rotate(360deg); } }
                </style>
            </head>
            <body>
                <div class="content">
                    <div class="header">
                        <div class="spinner"></div>
                        <h1>Starting ${title}</h1>
                    </div>
                    <p id="status">Waiting for the profile server to be ready...</p>
                    <pre id="logs"></pre>
                </div>
            </body>
            <script>
                window.platform.emitter.on('server:log', (event) => {
                    if (event.profileId !== ${JSON.stringify(profile.id)}) {
                        return;
                    }

                    document.getElementById('status').textContent = event.message;
                    const logs = document.getElementById('logs');
                    logs.textContent += (logs.textContent ? '\\n' : '') + event.message;
                    logs.scrollTop = logs.scrollHeight;
                });
            </script>
        </html>
    `;

    await window.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

    return window;
}

export function closeProfileLoadingWindow(window: BrowserWindow) {
    if (!window.isDestroyed()) {
        window.close();
    }
}

function escapeHtml(value: string) {
    return value.replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
    })[character] || character);
}
