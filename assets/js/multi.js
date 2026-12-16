async function initMultiScriptPage() {
    const ui = {
        gameSelect: document.getElementById('multi-game-select'),
        scriptSelect: document.getElementById('multi-script-select'),
        input: document.getElementById('multi-output-area'),
        output: document.getElementById('multi-output-grid'),
        bgButton: document.getElementById('multi-toggle-bg-btn'),
        backspaceButton: document.getElementById('multi-backspace-btn')
    };
    if (!ui.gameSelect || !ui.scriptSelect || !ui.input || !ui.output) return;

    try {
        await i18nReady;
        const response = await fetch(`${siteRoot}data/games.json`);
        if (!response.ok) throw new Error(`Could not load games.json: ${response.status}`);
        const entries = await response.json();
        if (!Array.isArray(entries) || entries.some(entry =>
            !entry || typeof entry.name !== 'string' || typeof entry.game !== 'string' ||
            typeof entry.hasScript !== 'boolean' || typeof entry.missingGlyphs !== 'string'
        )) {
            throw new Error('Invalid games.json');
        }

        const scriptEntries = entries.filter(entry => entry.hasScript);
        scriptEntries.forEach(entry => {
            scripts[entry.name] = entry;
        });

        const games = [...new Set(scriptEntries.map(entry => entry.game))];
        ui.gameSelect.replaceChildren(...games.map(game => {
            const option = document.createElement('option');
            option.value = game;
            option.textContent = game;
            return option;
        }));
        ui.gameSelect.value = games[0] || '';

        function selectedScripts() {
            return [...ui.scriptSelect.querySelectorAll('input[type="checkbox"]:checked')]
                .map(checkbox => checkbox.value);
        }

        let backgroundClasses = [];

        async function renderPreviews() {
            const names = selectedScripts();
            await Promise.all(names.map(ensureScriptFont));
            const fragment = document.createDocumentFragment();

            names.forEach(name => {
                const panel = document.createElement('section');
                panel.className = 'script-output-panel';
                const heading = document.createElement('h2');
                heading.className = 'script-panel-title';
                heading.textContent = name;

                const grid = document.createElement('div');
                grid.className = 'output-grid';
                grid.classList.add(...backgroundClasses);
                for (const char of ui.input.value) {
                    if (char === ' ') {
                        const spacer = document.createElement('div');
                        spacer.style.cssText = 'display:inline-block;width:20px';
                        grid.appendChild(spacer);
                    } else if (char === '\n') {
                        const lineBreak = document.createElement('div');
                        lineBreak.className = 'line-break';
                        grid.appendChild(lineBreak);
                    } else if (/[A-Za-z0-9]/.test(char)) {
                        const glyph = document.createElement('span');
                        const missing = scripts[name].missingGlyphs.includes(char.toUpperCase());
                        glyph.className = `glyph${missing ? ' default-font-char' : ''}`;
                        if (!missing) glyph.style.fontFamily = `"${name}", sans-serif`;
                        glyph.textContent = char;
                        grid.appendChild(glyph);
                    } else {
                        grid.appendChild(createImg(unknownImg, char));
                    }
                }

                panel.append(heading, grid);
                fragment.appendChild(panel);
            });

            ui.output.replaceChildren(fragment);
        }

        function updateScriptOptions() {
            const available = scriptEntries.filter(entry => entry.game === ui.gameSelect.value);
            ui.scriptSelect.replaceChildren(...available.map((entry, index) => {
                const label = document.createElement('label');
                label.className = 'script-checkbox-option';
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.value = entry.name;
                checkbox.checked = index === 0;
                label.append(checkbox, document.createTextNode(entry.name));
                return label;
            }));
        }

        const backgrounds = [
            ['common.changeBg', []],
            ['common.bgBlack', ['bg-black']],
            ['common.bgWhite', ['bg-black', 'bg-invert']],
            ['common.bgGreen', ['bg-green', 'bg-invert']]
        ];
        let backgroundState = 0;

        ui.gameSelect.addEventListener('change', () => {
            updateScriptOptions();
            renderPreviews();
        });
        ui.scriptSelect.addEventListener('change', renderPreviews);
        ui.input.addEventListener('input', renderPreviews);
        ui.backspaceButton?.addEventListener('click', () => {
            ui.input.value = ui.input.value.slice(0, -1);
            renderPreviews();
        });
        ui.bgButton?.addEventListener('click', () => {
            backgroundState = (backgroundState + 1) % backgrounds.length;
            const [label, classes] = backgrounds[backgroundState];
            backgroundClasses = classes;
            ui.output.querySelectorAll('.output-grid').forEach(grid => {
                grid.classList.remove('bg-black', 'bg-invert', 'bg-green');
                grid.classList.add(...classes);
            });
            setTranslatedText(ui.bgButton, label);
        });

        document.addEventListener('app-language-change', () => {
            renderPreviews();
            if (ui.bgButton) setTranslatedText(ui.bgButton, backgrounds[backgroundState][0]);
        });

        updateScriptOptions();
        await renderPreviews();
    } catch (error) {
        console.error('Failed to initialize the multi-script page.', error);
        setTranslatedText(ui.output, 'multi.loadError');
    }
}

document.addEventListener('DOMContentLoaded', initMultiScriptPage);
