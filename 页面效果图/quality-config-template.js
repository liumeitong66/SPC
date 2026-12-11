(()=>{
  const fieldAliases={'检测日期':'检测开始时间','所在位置（一级）':'设备位置（一级）','所在位置（二级）':'设备位置（二级）','设备所在位置':'设备位置（一级）'};
  window.spcNormalizeScopeField=value=>fieldAliases[value]||value;
  // Migrate stored chart dimensions and scope fields before editors read them.
  try{for(const key of Object.keys(localStorage)){if(!/^spc-(page-chart|chart-scope|combo-layout):/.test(key))continue;const value=JSON.parse(localStorage.getItem(key));const migrate=item=>typeof item==='string'?window.spcNormalizeScopeField(item):Array.isArray(item)?item.map(migrate):item&&typeof item==='object'?Object.fromEntries(Object.entries(item).map(([name,child])=>[window.spcNormalizeScopeField(name),migrate(child)])):item;localStorage.setItem(key,JSON.stringify(migrate(value)))}}catch{}

  function qualityEditorDrawerMarkup() {
    return `<aside class="quality-config-drawer" data-quality-config-drawer><header class="quality-config-drawer-head"><h3>柱状图</h3><button class="quality-config-drawer-close" type="button" data-quality-editor-exit aria-label="关闭">×</button></header><div class="quality-config-drawer-body"><div class="quality-metric-tabs" role="tablist"><button type="button" class="quality-metric-tab is-active" data-chart-tab="base">基础配置</button><button type="button" class="quality-metric-tab" data-chart-tab="custom">样式配置</button></div>
      <div class="quality-metric-panel" data-chart-panel="base"><section class="quality-config-section"><div class="quality-config-grid"><div class="quality-config-field full" data-quality-title-field><label>标题</label><input data-quality-config="name" value="设备检测负载分布"></div><div class="quality-config-field full"><label>图表类型</label><select data-quality-config="type" hidden><option value="bar">基础柱状图</option><option value="barStacked">堆积柱状图</option><option value="barPercent">百分比堆积柱状图</option><option value="line">基础折线图</option><option value="lineSmooth">平滑折线图</option><option value="pie">饼状图</option><option value="donut">环状图</option><option value="horizontalBar">基础条形图</option><option value="horizontalBarStacked">堆积条形图</option><option value="horizontalBarPercent">百分比堆积条形图</option><option value="area">基础面积图</option><option value="areaStacked">堆积面积图</option><option value="areaPercent">百分比堆积面积图</option><option value="scatter">基础散点图</option><option value="radar">基础雷达图</option><option value="radarFilled">填充雷达图</option><option value="heatmap">热力图</option></select><div class="quality-chart-type-picker" data-chart-type-picker></div><div class="quality-config-field full"><label>图表选项</label><div class="quality-chart-check-grid"><label class="quality-config-check"><input type="checkbox" data-quality-config="legend" checked>图例</label><label class="quality-config-check"><input type="checkbox" data-quality-config="label" checked>数据标签</label><label class="quality-config-check"><input type="checkbox" checked>坐标轴</label><label class="quality-config-check"><input type="checkbox" checked>网格线</label></div></div><div class="quality-chart-switch-row"><span>切换行/列</span><label class="quality-switch"><input type="checkbox"><span></span></label></div></div></div></section>
      <section class="quality-config-section"><h4 data-quality-dimension-heading>横轴（类别）</h4><div class="quality-config-grid"><div class="quality-config-field full"><select data-quality-config="dimension"><option>检测开始时间</option><option>设备名称</option><option>设备SN</option><option>设备位置（一级）</option><option>设备位置（二级）</option><option>模板名称</option><option>模板ID</option><option>机器判定结果</option><option>一次复判结果</option><option>最终复判结果</option><option>运行状态</option><option>启用状态</option></select></div><div class="quality-exclusive-checks"><label class="quality-config-check"><input type="checkbox" data-quality-summary-category checked>汇总相同的类别</label></div><div class="quality-chart-option-box" data-quality-axis-sort><div class="quality-config-field full"><label>排序依据</label><div class="quality-segment-control quality-segment-three"><button type="button" class="is-active">横轴值</button><button type="button" data-quality-vertical-sort hidden>纵轴值</button><button type="button">记录顺序</button></div></div><div class="quality-config-field full"><label>排序规则</label><div class="quality-segment-control"><button type="button">正序</button><button type="button" class="is-active">倒序</button></div></div></div></div></section>
      <section class="quality-config-section"><h4 data-quality-measure-heading>纵轴（字段）</h4><div class="quality-config-grid"><div class="quality-config-field full"><select data-quality-config="measure"><option>检测PCB数</option><option>PCB良率</option><option>PCB不良率</option><option>器件DPPM</option><option>平均检测耗时</option><option>误报率</option></select></div><label class="quality-config-check full" data-quality-group-toggle><input type="checkbox" data-quality-group checked>分组聚合</label><div class="quality-chart-option-box" data-quality-group-fields><div class="quality-config-field full"><label>分组依据</label><select><option>模板ID</option><option>机器判定结果</option><option>设备位置（一级）</option><option>设备位置（二级）</option></select></div><div class="quality-config-field full"><label>排序依据</label><div class="quality-segment-control"><button type="button" class="is-active">字段值</button><button type="button">记录顺序</button></div></div><div class="quality-config-field full"><label>排序规则</label><div class="quality-segment-control"><button type="button">正序</button><button type="button" class="is-active">倒序</button></div></div></div></div></section>
      <section class="quality-config-section"><div class="quality-config-grid"><div class="quality-config-field full"><label>空单元格显示为</label><select><option>空</option><option>零</option></select></div></div></section></div>
      <div class="quality-metric-panel" data-chart-panel="custom" hidden>${qualityChartCustomMarkup()}</div>
    </div><footer class="quality-config-drawer-foot"><button type="button" class="primary" data-quality-chart-save>保存</button></footer></aside>`;
  }

  function qualityTextFormatMarkup() {
    return `<div class="quality-text-format"><button type="button">12⌄</button><button type="button"><u>A</u>⌄</button><button type="button"><b>B</b></button><button type="button"><s>S</s></button><button type="button"><i>I</i></button><button type="button"><u>U</u></button></div>`;
  }

  function qualityChartCustomMarkup() {
    return `<div class="quality-chart-accordions">
      <details class="quality-chart-accordion"><summary>背景颜色</summary><div class="quality-chart-accordion-body"><div class="quality-config-field"><label>背景颜色</label><select><option>默认</option><option>白色</option><option>透明</option></select></div></div></details>
      <details class="quality-chart-accordion" data-theme-accordion><summary>主题颜色</summary><div class="quality-chart-accordion-body"><div class="quality-config-field full"><label>主题色</label><div class="quality-source-trigger"><span class="quality-theme-preview"><i></i><i></i><i></i><i></i><i></i></span><span>默认</span></div></div><label class="quality-config-check full"><input type="checkbox" data-quality-gradient>渐变填充</label></div></details>

      <details class="quality-chart-accordion"><summary>组件字体样式</summary><div class="quality-chart-accordion-body"><div class="quality-config-field"><label>字体颜色</label><select><option>默认</option><option>深色</option><option>浅色</option></select></div><div class="quality-config-field"><label>字号</label><select>${Array.from({length:27},(_,i)=>`<option${i===2?' selected':''}>${i+10}</option>`).join('')}</select></div></div></details>
      <details class="quality-chart-accordion"><summary>轴标题</summary><div class="quality-chart-accordion-body"><div class="quality-config-field"><label>选择轴</label><select><option>横轴</option><option>纵轴</option></select></div><div class="quality-config-field"><label>标题内容</label><input placeholder="请输入标题"></div><div class="quality-config-field"><label>文本格式</label>${qualityTextFormatMarkup()}</div></div></details>
      <details class="quality-chart-accordion"><summary>系列</summary><div class="quality-chart-accordion-body"><div class="quality-config-field"><label>选择系列</label><select data-quality-series-select><option>检测PCB数</option><option>PCB良率</option><option>PCB不良率</option><option>器件DPPM</option></select></div><label class="quality-config-check"><input type="checkbox" data-quality-custom-series-name>自定义显示名称</label><div class="quality-config-field" data-quality-series-name hidden><input value="检测PCB数" placeholder="请输入显示名称"></div><div class="quality-chart-subtitle"><span>系列样式</span></div><div class="quality-chart-option-box"><div class="quality-config-grid"><div class="quality-config-field"><label>填充色</label><select><option>默认</option></select></div><div class="quality-config-field"><label>填充色不透明度</label><select><option>100%</option><option>80%</option><option>60%</option></select></div><div class="quality-config-field"><label>边框色</label><select><option>默认</option></select></div><div class="quality-config-field"><label>边框不透明度</label><select><option>100%</option><option>80%</option></select></div><div class="quality-config-field"><label>边框线</label><select><option>实线</option><option>虚线</option></select></div><div class="quality-config-field"><label>边框粗细</label><select><option>默认</option><option>1</option><option>2</option></select></div><div class="quality-config-field full"><label>绘制轴</label><select><option>左轴</option><option>右轴</option></select></div></div></div><label class="quality-config-check"><input type="checkbox" data-quality-data-label checked>显示数据标签</label><div class="quality-chart-option-box" data-quality-data-label-fields><div class="quality-config-field"><label>标签位置</label><select><option>默认</option><option>顶部</option><option>内部</option></select></div><div class="quality-config-field"><label>标签内容</label><select><option>值</option><option>系列名</option><option>占比</option></select></div><div class="quality-config-field"><label>文本格式</label>${qualityTextFormatMarkup()}</div></div></div></details>
      <details class="quality-chart-accordion"><summary>图例</summary><div class="quality-chart-accordion-body"><div class="quality-config-field"><label>图例位置</label><select><option>顶部</option><option>左侧</option><option>右侧</option><option>底部</option><option>隐藏</option></select></div><div class="quality-config-field"><label>文本格式</label>${qualityTextFormatMarkup()}</div></div></details>
      <details class="quality-chart-accordion"><summary>横轴</summary><div class="quality-chart-accordion-body"><label class="quality-config-check"><input type="checkbox" checked>显示标签</label><div class="quality-chart-option-box"><div class="quality-config-field"><label>标签角度</label><select><option>默认</option><option>垂直向上</option><option>左起斜上</option><option>横排</option><option>左起斜下</option><option>垂直向下</option></select></div><div class="quality-config-field"><label>文本格式</label>${qualityTextFormatMarkup()}</div></div><label class="quality-config-check"><input type="checkbox">显示轴线</label></div></details>
      <details class="quality-chart-accordion"><summary>纵轴</summary><div class="quality-chart-accordion-body"><label class="quality-config-check"><input type="checkbox" checked>显示标签</label><div class="quality-chart-option-box"><div class="quality-config-field"><label>标签角度</label><select><option>默认</option><option>垂直向上</option><option>左起斜上</option><option>横排</option><option>左起斜下</option><option>垂直向下</option></select></div><div class="quality-config-field"><label>文本格式</label>${qualityTextFormatMarkup()}</div></div><label class="quality-config-check"><input type="checkbox">显示轴线</label><div class="quality-config-field"><label>轴范围</label><div class="quality-config-grid"><input type="number" placeholder="最小值：默认"><input type="number" placeholder="最大值：默认"></div></div></div></details>
      <details class="quality-chart-accordion"><summary>网格线与刻度标记</summary><div class="quality-chart-accordion-body"><div class="quality-config-field"><label>设置对象</label><select><option>横轴</option><option>纵轴</option></select></div><label class="quality-config-check"><input type="checkbox" data-quality-main-grid>主网格</label><div class="quality-chart-option-box" data-quality-grid-fields hidden><div class="quality-config-field"><label>网格颜色</label><select><option>默认</option></select></div><div class="quality-config-field"><label>网格粗细</label><select><option>0.5px</option><option selected>1px</option><option>2px</option><option>3px</option></select></div></div></div></details>
    </div>`;
  }


  const qualityChartTypes = [
    ['柱状图',[['bar','基础柱状图'],['barStacked','堆积柱状图'],['barPercent','百分比堆积柱状图']]],
    ['折线图',[['line','基础折线图'],['lineSmooth','平滑折线图']]],
    ['饼图',[['pie','饼状图'],['donut','环状图']]],
    ['条形图',[['horizontalBar','基础条形图'],['horizontalBarStacked','堆积条形图'],['horizontalBarPercent','百分比堆积条形图']]],
    ['面积图',[['area','基础面积图'],['areaStacked','堆积面积图'],['areaPercent','百分比堆积面积图']]],
    ['散点图',[['scatter','基础散点图']]],
    ['雷达图',[['radar','基础雷达图'],['radarFilled','填充雷达图']]],
    ['热力图',[['heatmap','基础热力图']]]
  ];
  function renderQualityChartTypePicker(drawer,kind) {
    const picker=drawer.querySelector('[data-chart-type-picker]');
    if (!picker) return;
    const selectedGroup=qualityChartTypes.find(([,variants])=>variants.some(([value])=>value===kind));
    const group=selectedGroup || qualityChartTypes[0];
    const icon=(value)=>{const family=value.replace(/Stacked|Percent|Smooth|Filled/g,'');if(family==='pie'||family==='donut')return `<svg viewBox="0 0 56 48"><circle cx="28" cy="24" r="17" fill="#e8efff" stroke="#cbd6eb"/><path d="M28 24V7A17 17 0 0 1 45 24Z" fill="#4d80fa"/>${family==='donut'?'<circle cx="28" cy="24" r="9" fill="white"/>':''}</svg>`;if(family==='line'||family==='area')return `<svg viewBox="0 0 56 48"><path d="M5 35 17 26 27 31 37 12 51 20" fill="none" stroke="#4d80fa" stroke-width="3"/>${family==='area'?'<path d="M5 35 17 26 27 31 37 12 51 20V40H5Z" fill="#c6d8ff" opacity=".7"/>':''}</svg>`;if(family==='radar')return `<svg viewBox="0 0 56 48"><path d="M28 4 51 19 42 43H14L5 19Z" fill="none" stroke="#d5dff1"/><path d="M28 10 44 21 38 36 16 37 11 20Z" fill="${value==='radarFilled'?'#b9ceff':'none'}" stroke="#4d80fa" stroke-width="2"/></svg>`;if(family==='scatter')return `<svg viewBox="0 0 56 48"><g fill="#4d80fa"><circle cx="9" cy="35" r="3"/><circle cx="19" cy="23" r="3"/><circle cx="31" cy="29" r="3"/><circle cx="39" cy="13" r="3"/><circle cx="48" cy="21" r="3"/></g></svg>`;if(family==='horizontalBar')return `<svg viewBox="0 0 56 48"><path d="M7 8h29v7H7zm0 13h43v7H7zm0 13h35v7H7z" fill="#4d80fa"/></svg>`;return `<svg viewBox="0 0 56 48"><path d="M8 17h9v26H8zm15-10h9v36h-9zm15 15h9v21h-9z" fill="#4d80fa"/></svg>`};
    const label=selectedGroup?.[1].find(([value])=>value===kind)?.[1]||'选择图表类型';
    picker.innerHTML=`<button type="button" class="quality-chart-type-trigger" aria-expanded="false">${label}<span>⌄</span></button><div class="quality-chart-type-menu" hidden>${qualityChartTypes.map(([name,variants])=>`<div class="quality-chart-type-group"><div class="quality-chart-type-group-title">${name}</div><div class="quality-chart-type-tiles">${variants.map(([value,title])=>`<button type="button" class="quality-chart-type-tile${value===kind?' is-active':''}" data-chart-type-variant="${value}" title="${title}" aria-label="${title}">${icon(value)}<span>${title}</span></button>`).join('')}</div></div>`).join('')}</div>`;
    const trigger=picker.querySelector('.quality-chart-type-trigger'),menu=picker.querySelector('.quality-chart-type-menu');
    trigger.onclick=()=>{menu.hidden=!menu.hidden;trigger.setAttribute('aria-expanded',String(!menu.hidden))};
    picker.querySelectorAll('[data-chart-type-variant]').forEach(button=>button.onclick=()=>{const select=drawer.querySelector('[data-quality-config="type"]');select.value=button.dataset.chartTypeVariant;select.dispatchEvent(new Event('change',{bubbles:true}));});
  }


  function metricCardConfigMarkup(config, metric, deviceIndicatorOptions = []) {
    const selectedIndicator = metric.dataset.metricIndicator || metric.dataset.customMetric;
    const usedIndicators = new Set([...document.querySelectorAll('[data-custom-metric]')].filter(item => item !== metric).map(item => item.dataset.metricIndicator || item.dataset.customMetric));
    const indicatorOptions = `${deviceIndicatorOptions.some(([key]) => key === selectedIndicator) ? '' : '<option value="" selected>请选择统计指标</option>'}${deviceIndicatorOptions.map(([key,label]) => `<option value="${key}"${key === selectedIndicator ? ' selected' : ''}${usedIndicators.has(key) ? ' disabled' : ''}>${label}</option>`).join('')}`;
    return `<div class="quality-metric-tabs" role="tablist"><button type="button" class="quality-metric-tab is-active" data-metric-tab="base">基础配置</button><button type="button" class="quality-metric-tab" data-metric-tab="custom">样式配置</button></div>
      <div class="quality-metric-panel" data-metric-panel="base"><div class="quality-config-grid"><div class="quality-config-field full"><label>标题</label><input data-metric-description value="${config.description}"></div><div class="quality-config-field full"><label>统计指标</label><select data-metric-indicator>${indicatorOptions}</select></div></div></div>

      <div class="quality-metric-panel" data-metric-panel="custom" hidden><div class="quality-config-grid"><div class="quality-config-field full"><label>背景颜色</label><select><option>默认</option><option>浅蓝</option><option>白色</option></select></div><div class="quality-config-field full"><label>文字颜色</label><select><option>默认</option><option>深色</option><option>蓝色</option></select></div><div class="quality-config-field full"><label>字体字号</label><div class="quality-segment-control" data-font-mode><button type="button" class="is-active" data-font-mode-value="adaptive">自适应</button><button type="button" data-font-mode-value="custom">自定义</button></div></div><div class="quality-color-row quality-font-custom-fields" style="grid-column:1/-1" hidden><div class="quality-config-field"><label>数据说明字号</label><select><option>12</option><option>14</option><option>16</option></select></div><div class="quality-config-field"><label>数字字号</label><select><option>22</option><option>24</option><option>28</option><option>36</option></select></div></div><div class="quality-config-field full"><label>小数精度</label><select><option>${config.precision}</option><option>1位小数</option><option>2位小数</option></select></div><div class="quality-config-field full"><label>数字格式</label><select><option>${config.format}</option><option>普通数字</option><option>百分比</option></select></div></div></div>`;
  }


const isSectorChart=type=>type==='pie'||type==='donut';
const sectorSortOptions=[
  ['扇区字段值','按照扇区字段类别进行排序，如数值大小、文本字母顺序、选项顺序等'],
  ['扇区数值','按照扇区的数值大小进行排序'],
  ['记录顺序','按照所选视图中记录的顺序进行排序']
];

function normalizeSort(order,type){
  if(isSectorChart(type))return ({横轴值:'扇区字段值',纵轴值:'扇区数值',字段值:'扇区数值'})[order]||order;
  return ({扇区字段值:'横轴值',扇区数值:'纵轴值'})[order]||order;
}

function sortSectorRows(rows,order,direction,dimension){
  const basis=normalizeSort(order,'pie');
  if(basis==='记录顺序')return rows;
  const optionOrder=window.spcChartScopeOptionOrder?.(dimension)||[];
  const rank=new Map(optionOrder.map((label,index)=>[label,index]));
  const orderedOptions=rows.every(row=>rank.has(row.label));
  const numericLabels=rows.every(row=>String(row.label).trim()!==''&&Number.isFinite(Number(row.label)));
  const sign=direction==='倒序'?-1:1;
  return rows.sort((a,b)=>{
    if(basis==='扇区数值')return sign*(Number(a.value)-Number(b.value));
    if(orderedOptions)return sign*(rank.get(a.label)-rank.get(b.label));
    if(numericLabels)return sign*(Number(a.label)-Number(b.label));
    return sign*String(a.label).localeCompare(String(b.label),'zh-CN',{numeric:true});
  });
}

function syncAxisSort(drawer,type){
  const group=drawer.querySelector('[data-quality-group]'),axis=drawer.querySelector('[data-quality-axis-sort] .quality-segment-three'),vertical=axis?.querySelector('[data-quality-vertical-sort]');
  if(!axis||!vertical)return {changed:false};
  const sector=isSectorChart(type);
  const options=sector?sectorSortOptions:[['横轴值'],['纵轴值'],['记录顺序']];
  if(axis.classList.contains('quality-sector-sort-options')!==sector){
    axis.classList.toggle('quality-sector-sort-options',sector);
    [...axis.querySelectorAll('button')].forEach((button,index)=>{
      const [label,description]=options[index];
      button.textContent=label;
      if(!description){button.removeAttribute('aria-description');return;}
      const icon=document.createElement('span');
      icon.className='quality-sector-sort-hint';
      icon.dataset.sortHelp=description;
      icon.setAttribute('aria-hidden','true');
      button.append(icon);
      button.setAttribute('aria-description',description);
    });
  }
  if(!sector&&!/^(line|bar|horizontalBar|area|scatter)/.test(type||''))return {changed:false};
  vertical.hidden=!sector&&group?.checked!==false;vertical.style.display=vertical.hidden?'none':'';
  axis.style.gridTemplateColumns=vertical.hidden?'repeat(2,minmax(0,1fr))':'repeat(3,minmax(0,1fr))';
  const changed=vertical.hidden&&vertical.classList.contains('is-active');
  if(changed){vertical.classList.remove('is-active');axis.querySelector('button:not([data-quality-vertical-sort])')?.classList.add('is-active')}
  return {changed,sortBy:axis.querySelector('button.is-active')?.textContent.trim()};
}
window.spcQualityConfigTemplate={syncAxisSort,normalizeSort,sortSectorRows,metricMarkup:metricCardConfigMarkup,drawerMarkup:qualityEditorDrawerMarkup,chartCustomMarkup:qualityChartCustomMarkup,renderTypePicker:renderQualityChartTypePicker,chartTypes:qualityChartTypes};
})();
