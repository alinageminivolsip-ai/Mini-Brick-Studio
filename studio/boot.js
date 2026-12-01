window.miglikStudioReady = (async () => {
  const sources = [
    './vendor/gsap.min.js',
    './gift-template-data.js?v=2',
    './gift-template.js?v=3',
    './engine.js?v=frame-backgrounds',
    './completion.js?v=frame-backgrounds',
    './guided-model.js?v=ca6d1eaa54',
    './guided.js?v=frame-backgrounds',
    './simple.js?v=frame-backgrounds',
    './immersive.js?v=desktop-hero'
  ];

  // Fetch in parallel while preserving the execution order of classic scripts.
  for (const src of sources) {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'script';
    link.href = src;
    document.head.append(link);
  }

  function load(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error(src));
      document.body.append(script);
    });
  }

  try {
    await window.miglikStorage.ready;
    window.miglikHadDraft = window.miglikStorage.getItem('miglick_current_started') === '1';
    for (const src of sources) await load(src);
  } catch (error) {
    document.getElementById('loaderStatus').textContent = 'Не удалось открыть конструктор. Обновите страницу или повторите попытку.';
    document.querySelector('.loader-retry').hidden = false;
    console.error('MIGLIK startup failed', error);
    return false;
  }
  import('./collage-import.js?v=first-touch').catch(error => console.error('MIGLIK collage bridge', error));
  return true;
})();
