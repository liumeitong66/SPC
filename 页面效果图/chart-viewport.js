(() => {
  const chartSelector = '[data-custom-chart]';
  const viewportSelector = '.quality-chart-body,.chart-body,.project-trend-chart,.comparison-chart,.export-chart-body,.runtime-chart-plot,.device-distribution-body,.device-yield-chart,.radar-preview';
  const fontSizeFor = size => Number(size) >= 10 && Number(size) <= 36 ? Number(size) : 12;

  function syncChartViewport(chart) {
    // Older device-analysis saves stored rendered markup before storing the size separately.
    const savedLabel = chart.querySelector('.quality-live-svg text[font-size]')?.getAttribute('font-size');
    const fontSize = `${fontSizeFor(chart.dataset.chartFontSize ?? savedLabel)}px`;
    if (chart.style.getPropertyValue('--spc-chart-font-size') !== fontSize) chart.style.setProperty('--spc-chart-font-size', fontSize);
    for (const viewport of chart.querySelectorAll(viewportSelector)) {
      const plots = [...viewport.querySelectorAll('svg[viewBox]')].filter(svg =>
        svg.closest(viewportSelector) === viewport && (svg.querySelector('text') || svg.getAttribute('role') === 'img'));
      viewport.classList.toggle('spc-chart-scroll-viewport', plots.length > 0);
      for (const svg of plots) {
        const { width, height } = svg.viewBox.baseVal;
        if (!(width > 0 && height > 0)) continue;
        // Use one CSS pixel per SVG coordinate unit so resizing never scales text.
        if (svg.style.getPropertyValue('--spc-plot-width') !== `${width}px`) svg.style.setProperty('--spc-plot-width', `${width}px`);
        if (svg.style.getPropertyValue('--spc-plot-height') !== `${height}px`) svg.style.setProperty('--spc-plot-height', `${height}px`);
        svg.classList.add('spc-fixed-chart-plot');
      }
    }
  }

  document.querySelectorAll(chartSelector).forEach(syncChartViewport);
  new MutationObserver(records => {
    const charts = new Set();
    for (const record of records) {
      const chart = record.target.closest?.(chartSelector);
      if (chart) charts.add(chart);
      for (const node of record.addedNodes) {
        if (node.matches?.(chartSelector)) charts.add(node);
        node.querySelectorAll?.(chartSelector).forEach(item => charts.add(item));
      }
    }
    charts.forEach(syncChartViewport);
  }).observe(document.documentElement, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ['viewBox', 'data-custom-chart', 'data-chart-font-size']
  });
})();
