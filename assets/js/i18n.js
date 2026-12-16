const languages = { en: 'en', jp: 'jp' };
const translations = {};
const languageDirectory = new URL('../../data/lang/', document.currentScript.src);
let currentLanguage = 'en';

try {
    const savedLanguage = localStorage.getItem('site-language');
    if (savedLanguage && languages[savedLanguage]) currentLanguage = savedLanguage;
} catch (error) {
    console.warn('Could not read the saved language preference.', error);
}

const i18nReady = Promise.all(Object.keys(languages).map(async language => {
    const response = await fetch(new URL(`${language}.json`, languageDirectory));
    if (!response.ok) throw new Error(`Could not load ${language}.json: ${response.status}`);
    const dictionary = await response.json();
    if (!dictionary || typeof dictionary !== 'object' || Array.isArray(dictionary) ||
        Object.values(dictionary).some(value => typeof value !== 'string')) {
        throw new Error(`Invalid ${language}.json`);
    }
    translations[language] = dictionary;
}));

function t(key, values = {}) {
    const template = translations[currentLanguage]?.[key] || translations.en?.[key] || key;
    return template.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? `{${name}}`);
}

function applyTranslations() {
    document.documentElement.lang = currentLanguage;
    document.querySelectorAll('[data-i18n]').forEach(element => {
        element.textContent = t(element.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
        element.placeholder = t(element.dataset.i18nPlaceholder);
    });
    document.querySelectorAll('[data-i18n-title]').forEach(element => {
        element.title = t(element.dataset.i18nTitle);
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach(element => {
        element.setAttribute('aria-label', t(element.dataset.i18nAriaLabel));
    });

    const selector = document.getElementById('language-select');
    if (selector) {
        selector.value = currentLanguage;
        if (!selector.dataset.languageBound) {
            selector.addEventListener('change', () => {
                if (!languages[selector.value]) return;
                currentLanguage = selector.value;
                try {
                    localStorage.setItem('site-language', currentLanguage);
                } catch (error) {
                    console.warn('Could not save the language preference.', error);
                }
                applyTranslations();
                document.dispatchEvent(new Event('app-language-change'));
            });
            selector.dataset.languageBound = 'true';
        }
    }
}

window.t = t;
window.setTranslatedText = (element, key) => {
    element.dataset.i18n = key;
    element.textContent = t(key);
};

document.addEventListener('DOMContentLoaded', () => {
    i18nReady.then(applyTranslations).catch(error => {
        console.error('Failed to load language translations.', error);
    });
});
