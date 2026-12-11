(() => {
  const dimensions = ['缺陷类型', '检测结果', '时间', '模板名称', '设备位置（一级）'];
  const countLabel = '缺陷总数';
  const esc = value => String(value).replace(/[&<>"']/g, char =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const results = ['良好', '不良', '误报', '直通', '漏报'];
  let samples, areas, context;

  function demoBoards() {
    const { factor, templates } = context();
    // The prototype supplies category totals. Allocate those totals to deterministic demo PCB records.
    return areas.flatMap((area, areaIndex) => Array.from({length: 14}, (_, index) => {
      const date = new Date(Date.UTC(2026, 6, 29 + (index % 7))).toISOString().slice(0, 10);
      const board = {
        '时间': date,
        '模板名称': templates[index % templates.length],
        '设备位置（一级）': area,
        '检测结果': results[(index + areaIndex) % results.length]
      };
      for (const [typeIndex, sample] of samples.entries()) {
        const total = Math.round(sample.r[areaIndex] * factor);
        const slot = (index * 3 + typeIndex + areaIndex) % 14;
        board[sample.n] = Math.floor(total / 14) + Number(slot < total % 14);
      }
      board[countLabel] = samples.reduce((sum, sample) => sum + board[sample.n], 0);
      return board;
    }));
  }

  function recordsFor(chart, dimension) {
    const boards = demoBoards();
    const filter = records => window.spcFilterQualityChartRows?.(chart, records, '', '') ?? records;
    const onDefect = dimension === '缺陷类型';
    const filtersByDefect = window.spcReadChartScope?.(chart)?.rules.some(rule => rule.field === '缺陷类型');
    if (!onDefect && !filtersByDefect) return filter(boards);
    const occurrences = [];
    for (const board of boards) {
      for (const {n} of samples) {
        if (!board[n]) continue;
        const record = {...board, '缺陷类型': n, [countLabel]: 1};
        for (const sample of samples) record[sample.n] = Number(sample.n === n);
        occurrences.push({board, record, count: board[n]});
      }
    }
    const allowed = new Set(filter(occurrences.map(item => item.record)));
    const included = occurrences.filter(item => allowed.has(item.record));
    if (onDefect) return included.flatMap(({record, count}) => Array(count).fill(record));
    const filteredBoards = new Map();
    for (const {board, record, count} of included) {
      if (!filteredBoards.has(board)) {
        filteredBoards.set(board, {...board, ...Object.fromEntries(samples.map(({n}) => [n, 0])), [countLabel]: 0});
      }
      const result = filteredBoards.get(board);
      result[record['缺陷类型']] += count;
      result[countLabel] += count;
    }
    return [...filteredBoards.values()];
  }

  function chartData(chart, state, selection, grain) {
    const count = selection?.mode !== 'value' || !selection.fields.length;
    const fields = count ? [{name: state.dimension === '缺陷类型' ? countLabel : '板卡数', calc: 'sum'}] : selection.fields;
    const records = recordsFor(chart, state.dimension);
    const buckets = new Map();
    const grouped = state.summarized !== false;
    const labelFor = record => state.dimension === '时间' && grain === 'month'
      ? record['时间'].slice(0, 7) : record[state.dimension];
    records.forEach((record, index) => {
      const label = labelFor(record);
      const key = grouped ? label : index;
      if (!buckets.has(key)) buckets.set(key, {label, records: []});
      buckets.get(key).records.push(record);
    });
    const rows = [...buckets.values()].map(({label, records}) => {
      const values = Object.fromEntries(fields.map(({name, calc}) => {
        if (count) return [name, records.length];
        const numbers = records.map(record => record[name] ?? 0);
        const sum = numbers.reduce((total, value) => total + value, 0);
        const value = calc === 'max' ? Math.max(...numbers) : calc === 'min' ? Math.min(...numbers)
          : calc === 'avg' ? sum / numbers.length : sum;
        return [name, value];
      }));
      return {label, values, value: Object.values(values).reduce((sum, value) => sum + value, 0)};
    });
    const order = state.sortBy || '字段值';
    if (['pie','donut'].includes(state.type)) {
      window.spcQualityConfigTemplate.sortSectorRows(rows, order, state.sortOrder || '倒序', state.dimension);
    } else if (order !== '记录顺序') {
      const reversed = (state.sortOrder || '倒序') === '倒序' ? -1 : 1;
      const horizontal = state.type.startsWith('horizontalBar') !== !!state.switched;
      const numeric = order === '字段值' || (horizontal ? order === '横轴值' : order === '纵轴值');
      rows.sort((a, b) => reversed * (numeric ? a.value - b.value : a.label.localeCompare(b.label, 'zh-CN', {numeric:true})));
    }
    return {rows, fields: fields.map(field => field.name)};
  }

  function bars({rows, fields}, state, colors) {
    if (!rows.length) return '<div class="quality-live-empty">暂无所选范围的数据</div>';
    const horizontal = state.type.startsWith('horizontalBar') !== !!state.switched;
    const percent = state.type.endsWith('Percent'), stacked = percent || state.type.endsWith('Stacked');
    const left = horizontal ? 110 : 47, top = state.legend ? 35 + 18 * (Math.ceil(fields.length / 5) - 1) : 16;
    const width = horizontal ? 700 : Math.max(700, left + 20 + rows.length * Math.max(45, fields.length * 22));
    const height = horizontal ? Math.max(240, top + 35 + rows.length * Math.max(25, fields.length * 12)) : 245;
    const plotWidth = width - left - 24, plotHeight = height - top - 39;
    const max = percent ? 100 : Math.max(1, ...rows.map(row => stacked ? row.value : Math.max(...Object.values(row.values))));
    const step = (horizontal ? plotHeight : plotWidth) / rows.length;
    const groupSize = Math.min(step * .72, (stacked ? 48 : fields.length * 34));
    const barSize = groupSize / (stacked ? 1 : fields.length);
    const number = value => Number(value.toFixed(2)).toLocaleString('zh-CN');
    const font = esc(state.colors?.['字体颜色']?.hex || (state.custom?.[1] === '浅色' ? '#fff' : '#526176'));
    const fontSize = Number(state.custom?.[2]) || 12;
    const swatch = index => colors[index % colors.length];
    const plotBottom = top + plotHeight;
    const text = (x, y, label, anchor = 'middle') => `<text x="${x}" y="${y}" fill="${font}" font-size="${fontSize}" text-anchor="${anchor}">${esc(label)}</text>`;
    let content = '';
    if (state.legend) {
      fields.forEach((field, index) => {
        const x = left + index % 5 * 120, y = 16 + Math.floor(index / 5) * 18;
        content += `<rect x="${x}" y="${y - 9}" width="10" height="10" fill="${swatch(index)}"/>${text(x + 14, y, field, 'start')}`;
      });
    }
    for (let index = 0; index <= 4; index++) {
      const fraction = index / 4;
      const x = left + plotWidth * fraction, y = plotBottom - plotHeight * fraction;
      if (state.grid) content += horizontal
        ? `<path d="M${x} ${top}V${plotBottom}" stroke="#dce5f0"/>`
        : `<path d="M${left} ${y}H${width - 24}" stroke="#dce5f0"/>`;
      if (state.axes) content += horizontal ? text(x, plotBottom + 17, number(max * fraction) + (percent ? '%' : '')) :
        text(left - 6, y + 4, number(max * fraction) + (percent ? '%' : ''), 'end');
    }
    rows.forEach((row, rowIndex) => {
      const middle = (rowIndex + .5) * step;
      const label = /^\d{4}-\d{2}-\d{2}$/.test(row.label)?row.label.slice(5):row.label;
      let offset = 0;
      if (state.axes) content += horizontal ? text(left - 7, top + middle + 4, label.slice(0, 12), 'end') :
        text(left + middle, plotBottom + 17, label.slice(0, 8));
      content += '<g data-defect-category>';
      fields.forEach((field, fieldIndex) => {
        const raw = row.values[field];
        if(!Number.isFinite(raw))return;
        const value = percent ? (row.value ? raw / row.value * 100 : 0) : raw;
        const length = value / max * (horizontal ? plotWidth : plotHeight);
        const lane = middle - groupSize / 2 + (stacked ? 0 : fieldIndex * barSize);
        const x = horizontal ? left + offset : left + lane;
        const y = horizontal ? top + lane : plotBottom - offset - length;
        const w = horizontal ? length : Math.max(1, barSize - 1);
        const h = horizontal ? Math.max(1, barSize - 1) : length;
        const caption = number(value) + (percent ? '%' : '');
        content += `<rect data-defect-bar x="${x}" y="${y}" width="${w}" height="${h}" fill="${swatch(fieldIndex)}"><title>${esc(row.label)} · ${esc(field)}：${number(raw)}${percent ? '（' + caption + '）' : ''}</title></rect>`;
        if (state.labels && value && (rows.length * fields.length <= 40) && (!stacked || length >= 20)) {
          content += horizontal ? text(x + w - (stacked ? 4 : -4), y + h / 2 + 4, caption, stacked ? 'end' : 'start') :
            text(x + w / 2, y + (stacked ? h / 2 + 4 : -5), caption);
        }
        if (stacked) offset += length;
      });
      content += '</g>';
    });
    const scroll = rows.length > 12 || width > 850;
    const minSize = scroll ? horizontal ? ` style="min-height:${height}px"` : ` style="min-width:${width}px"` : '';
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(state.title)}"${minSize}>${content}</svg>`;
  }

  function sectors({rows, fields}, state, palette) {
    const values = rows.map(row => ({label: row.label, value: row.values[fields[0]]})).filter(row => row.value > 0);
    const total = values.reduce((sum, row) => sum + row.value, 0);
    if (!total) return '<div class="quality-live-empty">暂无所选范围的数据</div>';
    const outside = state.labels && state.sectorLabels === 'outside' && values.length <= 16;
    const donut = state.type === 'donut';
    const colors = [...palette, '#cc6f52', '#556c85'];
    const legendRows = state.legend && values.length <= 16 ? Math.ceil(values.length / 4) : 0;
    const width = outside ? 540 : 390, height = 220 + legendRows * 20;
    const centerX = width / 2, centerY = 110, radius = outside ? 81 : 88;
    const number = new Intl.NumberFormat('zh-CN', {maximumFractionDigits:2});
    const formatCount = value => number.format(value);
    const font = esc(state.colors?.['字体颜色']?.hex || '#526176');
    const fontSize = Number(state.custom?.[2]) || 12;
    let angle = -Math.PI / 2;
    const labels = {left: [], right: []};
    const point = (r, theta) => [centerX + r * Math.cos(theta), centerY + r * Math.sin(theta)];
    let content = '';
    values.forEach(({label, value}, index) => {
      const color = colors[index % colors.length];
      const ratio = value / total, sweep = ratio * Math.PI * 2;
      const middle = angle + sweep / 2;
      const [x1,y1] = point(radius, angle), [x2,y2] = point(radius, angle + sweep);
      const percent = Math.round(ratio * 100) + '%';
      const tip = `<title>${esc(label)}：${formatCount(value)}（${percent}）</title>`;
      content += values.length === 1 ? `<circle cx="${centerX}" cy="${centerY}" r="${radius}" fill="${color}">${tip}</circle>` :
        `<path d="M${centerX},${centerY} L${x1},${y1} A${radius},${radius} 0 ${sweep > Math.PI ? 1 : 0} 1 ${x2},${y2} Z" fill="${color}" stroke="#fff" stroke-width="1">${tip}</path>`;
      if (outside) {
        const side = Math.cos(middle) >= 0 ? 'right' : 'left';
        labels[side].push({label, value, percent, color, from: point(radius, middle), guide: point(radius + 12, middle)});
      } else if (state.labels && ratio >= .035) {
        const [x,y] = point(radius * .73, middle);
        content += `<text x="${x}" y="${y}" dominant-baseline="central" text-anchor="middle" fill="#fff" font-size="${fontSize}">${percent}</text>`;
      }
      angle += sweep;
      if (legendRows) {
        const x = 10 + index % 4 * 96, y = 224 + Math.floor(index / 4) * 20;
        content += `<rect x="${x}" y="${y}" width="9" height="9" fill="${color}"/><text x="${x + 14}" y="${y + 9}" fill="${font}" font-size="${fontSize}">${esc(label)}</text>`;
      }
    });
    if (donut) {
      content += `<circle cx="${centerX}" cy="${centerY}" r="${radius * .5}" fill="${esc(state.colors?.['背景颜色']?.hex || '#fff')}"/>`;
      if (state.total) content += `<text x="${centerX}" y="${centerY - 6}" text-anchor="middle" fill="${font}" font-size="${fontSize}">总数</text><text x="${centerX}" y="${centerY + 15}" text-anchor="middle" fill="${font}" font-size="19" font-weight="650">${formatCount(total)}</text>`;
    }
    for (const [side, entries] of Object.entries(labels)) {
      entries.sort((a,b)=>a.guide[1] - b.guide[1]);
      const first = 18, last = 202;
      const gap = Math.min(22, (last - first) / Math.max(1, entries.length - 1));
      entries.forEach((entry, index) => {
        const min = index === 0 ? first : entries[index - 1].y + gap;
        entry.y = Math.max(min, Math.min(entry.guide[1], last - (entries.length - 1 - index) * gap));
      });
      const direction = side === 'right' ? 1 : -1;
      const end = centerX + direction * (radius + 33);
      for (const {label,value,percent,color,from,guide,y} of entries) {
        content += `<path d="M${from.join(',')} L${guide.join(',')} L${end},${y}" stroke="${color}" opacity=".7" fill="none"/>`;
        content += `<text x="${end + direction * 5}" y="${y}" dominant-baseline="central" text-anchor="${side === 'right' ? 'start' : 'end'}" fill="${font}" font-size="${fontSize}">${esc(label)} · ${formatCount(value)} · ${percent}</text>`;
      }
    }
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(state.title)}">${content}</svg>`;
  }

  window.spcDefectDistribution = {
    dimensions, countLabel, chartData, bars, sectors,
    setup(categories, regions, getContext) { samples = categories; areas = regions; context = getContext; },
    get measures() { return [...samples.map(sample => sample.n), countLabel]; }
  };
})();
