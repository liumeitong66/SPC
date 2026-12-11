(() => {
  const columns = (group, entries) => entries.map(([key, label]) => ({ key, label, group }));
  const board = columns('板卡指标', [
    ['boardTotal', '板卡总数'],
    ['boardGood', '板卡良品数'],
    ['boardYield', '板卡良率（%）'],
    ['boardNg', '板卡不良总数'],
    ['boardNgRate', '板卡不良率（%）'],
    ['boardDppm', '板卡不良PPM'],
    ['boardFalse', '板卡误报总数'],
    ['boardFalseRate', '板卡误报率（%）'],
    ['boardFalseDppm', '板卡误报PPM']
  ]);
  const boardMiss = columns('板卡指标', [
    ['boardMiss', '板卡漏报总数'],
    ['boardMissRate', '板卡漏报率（%）'],
    ['boardMissDppm', '板卡漏报PPM']
  ]);
  const boardPass = columns('板卡指标', [
    ['boardPass', '板卡直通总数'],
    ['boardPassRate', '板卡直通率（%）']
  ]);
  const component = columns('器件指标', [
    ['componentTotal', '器件总数'],
    ['componentOk', '器件良品数'],
    ['componentOkRate', '器件良率（%）'],
    ['componentNg', '器件不良数'],
    ['componentNgRate', '器件不良率（%）'],
    ['componentDppm', '器件不良PPM'],
    ['componentFalse', '器件误报数'],
    ['componentFalseRate', '器件误报率'],
    ['componentFalseDppm', '器件误报PPM'],
    ['componentMiss', '器件漏报数'],
    ['componentMissRate', '器件漏报率（%）'],
    ['componentMissDppm', '器件漏报PPM'],
    ['componentPass', '器件直通数'],
    ['componentPassRate', '器件直通率（%）']
  ]);
  const special = columns('器件指标', [
    ['componentSpecialNg', '特殊缺陷不良数'],
    ['componentSpecialFalse', '特殊缺陷误报数'],
    ['componentSpecialMiss', '特殊缺陷漏报数']
  ]);
  const all = [...board, ...boardMiss, ...boardPass, ...component, ...special];
  const aliases = {
    检测PCB数:'boardTotal', PCB检测数:'boardTotal', PCB良率:'boardYield', PCB不良率:'boardNgRate',
    机器判定良率:'boardYield', 一次复判良率:'boardYield', 最终复判良率:'boardYield',
    板卡良品总数:'boardGood', 板卡不良数:'boardNg', 板卡DPPM:'boardDppm', 误报率:'boardFalseRate',
    器件检测数:'componentTotal', 器件OK总数:'componentOk', 器件OK率:'componentOkRate',
    器件NG总数:'componentNg', 器件不良总数:'componentNg', 器件NG率:'componentNgRate',
    器件DPPM:'componentDppm', 器件误报DPPM:'componentFalseDppm', 器件直通总数:'componentPass',
    特殊缺陷数:'componentSpecialNg', 特殊缺陷总数:'componentSpecialNg'
  };
  const clean = name => String(name ?? '').replace(/[\s（）()%]/g, '');
  const keys = new Map([...Object.entries(aliases), ...all.map(({key, label}) => [clean(label), key])]);
  const labels = new Map(all.map(({key, label}) => [key, label]));
  const keyFor = name => keys.get(clean(name));
  const normalize = name => labels.get(keyFor(name)) ?? name;
  const ratios = {
    boardYield:['boardGood','boardTotal',100], boardNgRate:['boardNg','boardTotal',100],
    boardFalseRate:['boardFalse','boardTotal',100], boardMissRate:['boardMiss','boardTotal',100],
    boardPassRate:['boardPass','boardTotal',100], boardDppm:['boardNg','boardTotal',1e6],
    boardFalseDppm:['boardFalse','boardTotal',1e6], boardMissDppm:['boardMiss','boardTotal',1e6],
    componentOkRate:['componentOk','componentTotal',100], componentNgRate:['componentNg','componentTotal',100],
    componentFalseRate:['componentFalse','componentMachineNg',100], componentMissRate:['componentMiss','componentNg',100],
    componentPassRate:['componentPass','componentTotal',100], componentDppm:['componentNg','componentTotal',1e6],
    componentFalseDppm:['componentFalse','componentTotal',1e6], componentMissDppm:['componentMiss','componentTotal',1e6]
  };
  const ratio = (key, count) => {
    const [numerator, denominator, scale] = ratios[key];
    const total = count(denominator);
    return total ? count(numerator) / total * scale : 0;
  };
  function format(counts) {
    const values = { ...counts, componentMachineNg:counts.componentNg + counts.componentFalse - counts.componentMiss };
    return Object.fromEntries(Object.keys(values).filter(key=>labels.has(key)).concat(Object.keys(ratios)).map(key => {
      const value = ratios[key] ? ratio(key, field => values[field]) : values[key];
      return [key, key.endsWith('Rate') || key === 'boardYield' ? value.toFixed(2) + '%' : Math.round(value).toLocaleString('zh-CN')];
    }));
  }
  window.spcQualityIndicators = { project:[...board,...boardPass,...component,...special], all, component:[...component,...special], keyFor, normalize, ratios, ratio, format };
})();
