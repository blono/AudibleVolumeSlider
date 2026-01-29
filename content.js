(() => {
  'use strict';

  const IDS = {
    row: 'pp-audible-volume-row',
    bar: 'pp-audible-volume-bar',
    progress: 'pp-audible-volume-progress',
    slider: 'pp-audible-volume-slider',
    label: 'pp-audible-volume-label',
  };

  const STORAGE_KEY = 'pp-audible-volume-percent';
  let lastPercent = 100;
  let saveTimerId = null;

  function t(key, substitutions) {
    try {
      if (
        typeof chrome !== 'undefined' &&
        chrome.i18n &&
        typeof chrome.i18n.getMessage === 'function'
      ) {
        const msg = chrome.i18n.getMessage(key, substitutions);
        if (msg) {
          return msg;
        }
      }
    } catch (ignore) {
    }

    // Fallback（万が一 i18n が使えないとき）
    if (key === 'volume_aria') {
      return 'Volume';
    }
    if (key === 'volume_label') {
      const s = Array.isArray(substitutions) ? substitutions[0] : substitutions;
      return `Volume ${String(s)}%`;
    }

    return key;
  }

  function clamp(n, min, max) {
    return Math.min(Math.max(n, min), max);
  }

  function getAudioEl() {
    /** @type {HTMLAudioElement | null} */
    const el = document.querySelector('audio');
    return el;
  }

  function loadSavedPercent() {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const n = Number(raw);
    if (!Number.isFinite(n)) {
      return null;
    }

    return clamp(Math.round(n), 0, 100);
  }

  function savePercentNow(percent) {
    const p = clamp(Math.round(percent), 0, 100);
    window.localStorage.setItem(STORAGE_KEY, String(p));
  }

  function scheduleSave(percent) {
    if (saveTimerId !== null) {
      window.clearTimeout(saveTimerId);
      saveTimerId = null;
    }

    const p = clamp(Math.round(percent), 0, 100);
    saveTimerId = window.setTimeout(() => {
      savePercentNow(p);
      saveTimerId = null;
    }, 150);
  }

  function setProgressWidth(percent) {
    const progress = document.getElementById(IDS.progress);
    if (!progress) {
      return;
    }

    lastPercent = clamp(percent, 0, 100);
    progress.style.width = `${lastPercent}%`;
  }

  function setLabel(percent) {
    const label = document.getElementById(IDS.label);
    if (!label) {
      return;
    }

    const p = clamp(percent, 0, 100);
    label.textContent = t('volume_label', String(p));
  }

  function setAudioVolumeFromPercent(percent) {
    const audio = getAudioEl();
    if (!audio) {
      return;
    }

    const p = clamp(percent, 0, 100);
    audio.volume = p / 100;
  }

  function syncUIFromAudio() {
    const audio = getAudioEl();
    if (!audio) {
      return;
    }

    const percent = Math.round(clamp(audio.volume * 100, 0, 100));
    const slider = /** @type {HTMLInputElement | null} */ (
      document.getElementById(IDS.slider)
    );
    if (slider) {
      slider.value = String(percent);
    }

    setProgressWidth(percent);
    setLabel(percent);
  }

  function copyComputedStyles(srcEl, dstEl, props) {
    const cs = window.getComputedStyle(srcEl);
    for (const prop of props) {
      const v = cs.getPropertyValue(prop);
      if (v) {
        dstEl.style.setProperty(prop, v);
      }
    }
  }

  // 再生バーの高さを拾って、--pp-bar-height を更新する
  function applyLookAndFeelFromPlaybackBar() {
    const dstBar = document.getElementById(IDS.bar);
    const dstProgress = document.getElementById(IDS.progress);
    if (!dstBar || !dstProgress) {
      return;
    }

    const srcBar = document.querySelector('#adbl-cp-progress-bar .bc-range');
    const srcProgress = document.querySelector(
      '#adbl-cp-progress-bar .bc-range-progress',
    );
    if (!srcBar || !srcProgress) {
      return;
    }

    // 幅を合わせる（レイアウト変更に追従）
    const rect = srcBar.getBoundingClientRect();
    if (rect.width > 0) {
      dstBar.style.width = `${Math.round(rect.width)}px`;
    }

    // 高さを合わせる（thumb の縦位置調整に必須）
    const srcBarStyle = window.getComputedStyle(srcBar);
    const h = srcBarStyle.getPropertyValue('height');
    if (h) {
      dstBar.style.setProperty('--pp-bar-height', h);
      dstBar.style.height = h;
    }

    // track / progress の見た目をそれっぽくコピー（class 巻き込みは避ける）
    copyComputedStyles(srcBar, dstBar, [
      'background-color',
      'background-image',
      'background-size',
      'background-repeat',
      'border-radius',
      'box-shadow',
      'opacity',
      'filter'
    ]);

    copyComputedStyles(srcProgress, dstProgress, [
      'background-color',
      'background-image',
      'background-size',
      'background-repeat',
      'border-radius',
      'box-shadow',
      'opacity',
      'filter'
    ]);

    // コピーで width が変わっても今の音量に戻す
    setProgressWidth(lastPercent);
  }

  function buildRow() {
    const row = document.createElement('div');
    row.id = IDS.row;
    row.className = 'bc-row';

    const aria = t('volume_aria');
    const initialLabel = t('volume_label', '100');

    row.innerHTML = `
      <div class="bc-col bc-col-1"></div>
      <div class="bc-col bc-text-center bc-col-10">
        <div id="${IDS.bar}">
          <div id="${IDS.progress}"></div>
          <input
            id="${IDS.slider}"
            type="range"
            min="0"
            max="100"
            step="1"
            value="100"
            aria-label="${aria}"
          />
        </div>
        <div id="${IDS.label}">${initialLabel}</div>
      </div>
      <div class="bc-col bc-col-1"></div>
    `;

    return row;
  }

  function wireEventsOnce() {
    const slider = /** @type {HTMLInputElement | null} */ (
      document.getElementById(IDS.slider)
    );
    if (!slider) {
      return;
    }

    slider.addEventListener('input', () => {
      const percent = Number(slider.value);

      setProgressWidth(percent);
      setLabel(percent);
      setAudioVolumeFromPercent(percent);
      scheduleSave(percent);
    });

    slider.addEventListener('change', () => {
      const percent = Number(slider.value);

      setProgressWidth(percent);
      setLabel(percent);
      setAudioVolumeFromPercent(percent);
      savePercentNow(percent);
    });
  }

  function applySavedVolumeToAudioIfAny() {
    const audio = getAudioEl();
    if (!audio) {
      return;
    }

    const saved = loadSavedPercent();
    if (saved == null) {
      return;
    }

    audio.volume = clamp(saved, 0, 100) / 100;

    const slider = /** @type {HTMLInputElement | null} */ (
      document.getElementById(IDS.slider)
    );
    if (slider) {
      slider.value = String(saved);
    }

    setProgressWidth(saved);
    setLabel(saved);
  }

  let lastAudio = null;

  function attachAudioListener() {
    const audio = getAudioEl();
    if (!audio) {
      return;
    }
    if (audio === lastAudio) {
      return;
    }

    lastAudio = audio;

    // audio が差し替わったタイミングでも保存値を復元
    applySavedVolumeToAudioIfAny();

    audio.addEventListener('volumechange', () => {
      // Audible 側や他要因で音量が変わっても UI を追従＆保存
      syncUIFromAudio();
      scheduleSave(lastPercent);
    });

    // 保存値がないときは audio の現在値を UI に反映
    if (loadSavedPercent() === null) {
      syncUIFromAudio();
    }
  }

  function ensureInjected() {
    if (document.getElementById(IDS.row)) {
      applyLookAndFeelFromPlaybackBar();
      attachAudioListener();
      return;
    }

    const anchorRow = document.getElementById('adbl-mediaBar-time-spent');
    const mediaBarArea = document.getElementById(
      'adbl-cloud-player-mediaBar-area',
    );
    const row = buildRow();

    if (anchorRow) {
      anchorRow.insertAdjacentElement('afterend', row);
    } else if (mediaBarArea) {
      mediaBarArea.appendChild(row);
    } else {
      return;
    }

    wireEventsOnce();

    window.requestAnimationFrame(() => {
      applyLookAndFeelFromPlaybackBar();
      attachAudioListener();

      const saved = loadSavedPercent();
      if (saved == null) {
        syncUIFromAudio();
      } else {
        setProgressWidth(saved);
        setLabel(saved);
      }
    });
  }

  ensureInjected();
  window.setInterval(() => { // audio や UI が遅延した場合の念押し
    ensureInjected();
  }, 1000);
})();
