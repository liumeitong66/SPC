(() => {
  const page=document.body.dataset.page||(document.title.includes('项目统计')?'project-stats':'');
  const selectors={
    'project-stats':'[data-project-trend],[data-comparison-panel]',
    'project-detail':'.device-analysis-card',
    'defect-analysis':'.charts .panel.chart',
    'false-analysis':'.export-chart',
    'defect-analysis-machine':'.export-chart',
    'device-runtime-monitor':'[data-runtime-chart]',
    'alert-analysis':'.charts .panel.chart'
  };
  if(!selectors[page]||!window.spcQualityConfigTemplate)return;
  const q=(root,selector)=>root?.querySelector(selector);
  const copyKey=`spc-chart-copies:${decodeURIComponent(location.pathname.split('/').pop())}`;
  let copied=[];try{copied=JSON.parse(localStorage.getItem(copyKey)||'[]')}catch{}
  const initialCharts=[...document.querySelectorAll(selectors[page])];
  if(!initialCharts.length)return;
  const copyHost=initialCharts.at(-1).parentElement;
  copied.forEach((item,index)=>{
    if(!item||typeof item!=='object'||typeof item.body!=='string')return;
    const chart=document.createElement('section');
    chart.className=`${initialCharts[0].className} shared-copied-chart`;
    chart.dataset.customChart='';chart.dataset.chartType=item.type||'bar';
    chart.dataset.copyIndex=String(index);
    chart.dataset.copyConfig=JSON.stringify(item);
    chart.innerHTML=`<div class="phead"><div class="phead-title"><b></b></div></div><div class="quality-chart-body shared-copy-body"></div>`;
    q(chart,'.phead-title b').textContent=item.title||'图表';
    q(chart,'.shared-copy-body').innerHTML=item.body;
    copyHost.append(chart);
  });
  try{const extras=JSON.parse(localStorage.getItem('spc-page-extra-metrics:'+location.pathname)||'[]');for(const html of extras){const box=document.createElement('div');box.innerHTML=html;const metric=box.firstElementChild;if(metric)copyHost.append(metric)}}catch{}
  try{const incoming=JSON.parse(localStorage.getItem('spc-metric-copies:'+decodeURIComponent(location.pathname.split('/').pop()))||'[]');incoming.forEach((item,i)=>{const box=document.createElement('div');box.innerHTML=item.html;const metric=box.firstElementChild;if(metric){metric.dataset.metricCopyIndex=String(i);metric.dataset.metricCopyState=JSON.stringify(item.state||{});copyHost.append(metric)}})}catch{}
  const charts=[...initialCharts,...copyHost.querySelectorAll('.shared-copied-chart')];
  const metrics=[...document.querySelectorAll('.metrics .metric,[data-custom-metric]')];
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const palettes=[['默认',['#3478f6','#6c9cf8','#74c6b5','#efbb78','#9586df','#43b8ed']],['清新',['#4d8bff','#00c7bd','#58ce67','#b9db30','#ffd456','#ff995a']],['明快',['#2f70f5','#ff8c35','#1cbbec','#ffc000','#3fcc55','#818c9b']],['对比',['#477fff','#f36a64','#a9b0bc','#6266dd','#ec4dbb','#863af5']],['柔和',['#b7ccff','#acdfff','#9ee6df','#b9eabe','#e8ee9a','#ffebba']],['玫瑰',['#16a7d6','#4e70d4','#304fae','#f48ccb','#e968aa','#bf4e98']]];
  const typeNames={bar:'柱状图',horizontalBar:'条形图',line:'折线图',area:'面积图',pie:'饼状图',donut:'环状图',scatter:'散点图',radar:'雷达图'};
  const pageTypes={
    'project-stats':['line','horizontalBar'],
    'project-detail':['donut','horizontalBar'],
    'defect-analysis':['donut','bar'],
    'false-analysis':['pie'],
    'defect-analysis-machine':['pie'],
    'device-runtime-monitor':['barStacked'],
    'alert-analysis':['barStacked','line','donut']
  };
  const titleOf=el=>q(el,'.phead-title b,.phead b,.panel-title')||q(el,'.phead-title,.phead .title');
  function rowsOf(el,index){
    const text=el.innerText,lines=text.split(/\n/).map(x=>x.trim()).filter(Boolean),result=[];
    if(el.dataset.copyConfig){const item=JSON.parse(el.dataset.copyConfig);return Array.isArray(item.rows)?item.rows:[]}
    if(page==='project-stats'&&index===0){const series=new Map();for(const node of el.querySelectorAll('svg circle')){const match=(node.dataset.chartTooltip||node.querySelector('title')?.textContent||'').trim().match(/^(.+?)\s+(机器判定|一次复判|二次复判|最终复判)：([\d.]+)%$/);if(!match)continue;const label=match[1],field=(match[2]==='二次复判'?'最终复判':match[2])+'良率';if(!series.has(label))series.set(label,{label,value:0,values:{}});series.get(label).values[field]=Number(match[3])}return [...series.values()].map(row=>({...row,value:row.values['机器判定良率']||0}))}
    const add=(label,value)=>{const number=Number(String(value).replace(/,/g,''));if(label&&Number.isFinite(number)&&number>0)result.push({label,value:number})};
    const legendRows=[...el.querySelectorAll('.legend-item')].map(node=>({label:node.querySelector('.legend-name')?.textContent.trim(),value:parseFloat(node.querySelector('.legend-value')?.textContent.replace(/,/g,''))})).filter(r=>r.label&&Number.isFinite(r.value));if(legendRows.length)return legendRows;
    const titles=[...el.querySelectorAll('svg title,svg [data-chart-tooltip]')].map(node=>(node.dataset.chartTooltip||node.textContent).trim());
    if(titles.length){
      const grouped=new Map();
      for(const title of titles){
        let match=title.match(/^(.+?)：([\d,.]+)(?:%|次)?(?:，|$)/);
        if(page==='device-runtime-monitor')match=title.match(/^(.+?)，连接及传输正常\s+(\d+)\s*台$/);
        if(!match)continue;
        let label=match[1].replace(/^模板\s*/,'').replace(/\s+(?:一般|紧急|机器判定|一次复判|最终复判)$/,'');
        if(page==='project-stats'&&index===0&&!title.includes('机器判定'))continue;
        if((page==='alert-analysis'&&index<2)){grouped.set(label,(grouped.get(label)||0)+Number(match[2].replace(/,/g,'')));continue}
        if(!grouped.has(label))grouped.set(label,Number(match[2].replace(/,/g,'')));
      }
      if(grouped.size)return [...grouped].map(([label,value])=>({label,value}));
    }
    if(page==='project-stats'&&index===1){for(let i=0;i<lines.length-1;i++)if(/^\d+(?:\.\d+)?%$/.test(lines[i+1])&&!/^\d/.test(lines[i]))add(lines[i],lines[i+1].slice(0,-1))}
    if(page==='project-detail'&&index===0){for(let i=0;i<lines.length-1;i++){const match=lines[i+1].match(/^([\d,]+)\s*块/);if(/^AOI-/.test(lines[i])&&match)add(lines[i],match[1])}}
    if(page==='project-detail'&&index===1){for(let i=0;i<lines.length-1;i++)if(/^AOI-/.test(lines[i])&&/^\d+(?:\.\d+)?%$/.test(lines[i+1]))add(lines[i],lines[i+1].slice(0,-1))}
    if(page==='defect-analysis'&&index===0)for(const line of lines){const match=line.match(/^(器件 NG|误报|直通)\s*·\s*([\d,]+)/);if(match)add(match[1],match[2])}
    if(page==='false-analysis'||page==='defect-analysis-machine')for(let i=0;i<lines.length;i++){const match=lines[i].match(/^(.+?)\s+(\d+(?:\.\d+)?)%$/);if(match)add(match[1],match[2]);else if(i<lines.length-1&&/^\d+(?:\.\d+)?%$/.test(lines[i+1])&&!/^\d/.test(lines[i]))add(lines[i],lines[i+1].slice(0,-1))}
    if(page==='alert-analysis'&&index===2)for(const line of lines){const match=line.match(/^(.+?)\s+\d+%\s*·\s*(\d+)次$/);if(match)add(match[1],match[2])}
    return result.slice(0,10);
  }
  const tableCatalog={
    'project-stats':{dimensions:['时间','设备名称','模板名称'],measures:[]},
    'project-detail':{dimensions:['检测时间','设备名称','设备SN','设备所属区域','机器判定','一判结果','终判结果'],measures:['检测PCB数']},
    'defect-analysis':{dimensions:['时间','模板名称'],measures:[]},
    'false-analysis':{dimensions:['检测开始时间','模板名称','封装类型','不良类型','料号','位号','设备 SN','机器判定','一次复判','最终复判'],measures:['缺陷数']},
    'defect-analysis-machine':{dimensions:['检测开始时间','模板名称','封装类型','不良类型','料号','位号','设备 SN','机器判定','一次复判','最终复判'],measures:['不良数']},
    'device-runtime-monitor':{dimensions:['设备名称','设备SN','设备位置','启用状态','连接状态','传输状态','最后心跳时间','最后接收数据时间'],measures:['设备数']},
    'alert-analysis':{dimensions:['时间','模板名称','设备名称','设备SN','设备位置（一级）'],measures:['告警次数','告警设备(台)','告警项目数']}
  };
  const catalog=tableCatalog[page];
  const projectStats=page==='project-stats';
  const projectMeasure=window.spcQualityIndicators.normalize;
  const projectGroupOptions=['模板ID','检测结果','设备位置（一级）','设备位置（二级）'];
  const componentTrend=page==='defect-analysis-machine'&&!!window.spcComponentTrendRecords;
  const componentGroupOptions=['设备名称','设备位置（一级）','设备位置（二级）','模板名称','检测结果','封装类型','不良类型','料号','位号','模板ID'];
  if(componentTrend){
    catalog.dimensions.unshift('统计时间','日期','设备名称','设备SN','设备位置（一级）','设备位置（二级）','检测结果');
    catalog.measures.push(
      '器件误报数','板卡误报数','缺陷数','去重设备数','去重模板数','检测PCB数','器件总数','器件良品数','器件不良数','特殊缺陷不良数',
      ...window.spcComponentDefectFields,
      '器件误报率（%）','板卡良率（%）','板卡不良率（%）','板卡直通率（%）','板卡误报率（%）','板卡不良PPM',
      '器件良品率（%）','器件不良率（%）','器件不良PPM','器件误报PPM','检测时长（s）'
    );
  }
  const distribution=page==='defect-analysis'?window.spcDefectDistribution:null;
  const isDefectDistribution=chart=>distribution&&chart?.matches('[data-defect-distribution]');
  const catalogFor=chart=>isDefectDistribution(chart)?distribution:catalog;
  const usesDefectRecords=(chart,dimension)=>distribution&&(isDefectDistribution(chart)||dimension==='缺陷类型');
  const measureOptions=(chart,dimension)=>usesDefectRecords(chart,dimension)?distribution.measures:catalog.measures;
  function applyDefectMeasureSource(chart,state){
    const measures=measureOptions(chart,state.dimension);
    chart.dataset.measureOptions=JSON.stringify(measures);
    if(measures.includes(state.measure))return;
    state.measure=usesDefectRecords(chart,state.dimension)?distribution.countLabel:measures[0];
    state.measureSettings=usesDefectRecords(chart,state.dimension)?{mode:'count',fields:[{name:'偏移',calc:'sum'}]}:null;
    if(state.measureSettings)chart.dataset.measureSettings=JSON.stringify(state.measureSettings);
    else delete chart.dataset.measureSettings;
  }
  const cleanFieldLabel=label=>label.replace(/[⇅↑↓]\s*$/,'').trim();
  const table=document.querySelector(page==='project-stats'?'[data-project-table]':page==='project-detail'?'.pcb-table':page==='defect-analysis'?'.defect-stat-table':page==='device-runtime-monitor'?'[data-runtime-table]':page==='alert-analysis'?'.stats-table':'.component-table');
  if(table){const cells=[...table.querySelectorAll('thead th')].map(cell=>cleanFieldLabel(cell.textContent)).filter(Boolean);const categorical=/名称|SN|区域|位置|类型|料号|位号|判定|结果|人员|时间|日期|状态|条码|PCB ID|拼板ID/,numeric=/总数|比率|良率|DPPM|次数|时长|数量|率（|数$/,excluded=/^(序号|操作|RGB图|白图)$/;for(const name of cells){if(excluded.test(name))continue;if(numeric.test(name)){if(!catalog.measures.includes(name))catalog.measures.push(name)}else if(categorical.test(name)){if(!catalog.dimensions.includes(name))catalog.dimensions.push(name)}}}
  if(projectStats || page==='project-detail'){
    const fields=window.spcQualityIndicators.all.map(column=>column.label);
    catalog.measures=projectStats?fields:[...new Set([...fields,...catalog.measures.map(projectMeasure)])];
  }
  catalog.dimensions=[...new Set(catalog.dimensions.map(value=>window.spcNormalizeScopeField?.(value)||value))];if(catalog.dimensions.includes('设备位置（一级）')&&!catalog.dimensions.includes('设备位置（二级）'))catalog.dimensions.push('设备位置（二级）');
  const chartDefaults={
    'project-stats':[{dimension:'时间',measure:'板卡良率（%）'},{dimension:'模板名称',measure:'板卡良率（%）'}],
    'project-detail':[{dimension:'设备名称',measure:'板卡总数'},{dimension:'设备名称',measure:'板卡良率（%）'}],
    'defect-analysis':[{dimension:'判定结果',measure:'板卡总数'},{dimension:'缺陷类型',measure:'缺陷总数'}],
    'false-analysis':[{dimension:'不良类型',measure:'缺陷数'}],
    'defect-analysis-machine':[{dimension:'不良类型',measure:'不良数'}],
    'device-runtime-monitor':[{dimension:'设备名称',measure:'设备数'}],
    'alert-analysis':[{dimension:'设备名称',measure:'告警次数'},{dimension:'时间',measure:'告警次数'},{dimension:'告警类型',measure:'告警次数'}]
  };
  if(page==='defect-analysis'){catalog.dimensions.push('判定结果',...(distribution?['缺陷类型']:[]));catalog.measures.push('板卡不良总数','板卡不良率（%）','板卡误报总数','板卡误报率（%）')}
  if(page==='alert-analysis')catalog.dimensions.push('告警类型');
  const states=charts.map((el,i)=>{const chartCatalog=catalogFor(el);const type=el.dataset.chartType||pageTypes[page]?.[i]||'bar',defaults=el.dataset.runtimeMetric==='rates'?{dimension:'时间',measure:'连接率'}:el.dataset.runtimeMetric==='distribution'?{dimension:'运行状态',measure:'设备数'}:el.dataset.runtimeMetric==='duration'?{dimension:'设备名称',measure:'累计异常时长（分钟）'}:chartDefaults[page]?.[i]||chartDefaults[page]?.[0]||{};const base={title:titleOf(el)?.textContent.trim()||typeNames[type]||'图表',type,theme:0,dimension:defaults.dimension||catalog.dimensions[0],measure:defaults.measure||catalog.measures[0],legend:true,labels:true,axes:true,grid:true,total:true,gradient:false};let saved={};try{saved=JSON.parse(localStorage.getItem(`spc-page-chart:${location.pathname}:${i}`)||'{}')}catch{}let copiedConfig={};try{copiedConfig=JSON.parse(el.dataset.copyConfig||'{}');copiedConfig={title:copiedConfig.title,type:copiedConfig.type,dimension:copiedConfig.dataset?.dimension,measure:copiedConfig.dataset?.measure}}catch{}el._spcDefaultState={...base};const state={...base,...Object.fromEntries(Object.entries(copiedConfig).filter(([,value])=>value!=null)),...saved};if(page==='alert-analysis'&&i===0&&state.type==='bar')state.type='barStacked';if(page==='alert-analysis'&&i===1&&['bar','barStacked'].includes(state.type))state.type='line';if(page==='device-runtime-monitor')state.title=state.title.replace(/最近\s*24\s*小时/g,'').trim();if(projectStats||page==='project-detail'){
    state.measure=projectMeasure(state.measure);
    const settings=state.measureSettings;
    if(Array.isArray(settings?.fields)){
      const fields=new Map();
      for(const field of settings.fields){
        const name=projectMeasure(field.name);
        if(catalog.measures.includes(name)&&!fields.has(name))fields.set(name,{name,calc:/^(机器判定|一次复判|最终复判)良率$/.test(field.name)?'sum':field.calc});
      }
      state.measureSettings={...settings,fields:fields.size?[...fields.values()]:[{name:'板卡良率（%）',calc:'sum'}]};
    }
    if(state.groupBy==='机器判定结果')state.groupBy='检测结果';
  }
  if(page==='defect-analysis'&&state.measure)state.measure=cleanFieldLabel(state.measure);if(isDefectDistribution(el)){
    if(state.dimension==='模板名称'&&state.measure==='板卡不良总数')state.dimension='缺陷类型';
    if(state.dimension==='判定结果')state.dimension='检测结果';
    const fields=state.measureSettings?.fields?.filter(field=>chartCatalog.measures.includes(field.name))||[];
    state.measureSettings={mode:fields.length&&state.measureSettings.mode==='value'?'value':'count',fields:fields.length?fields:[{name:'偏移',calc:'sum'}]};
    state.sortBy ||= '纵轴值';
  }
  if(!chartCatalog.dimensions.includes(state.dimension))state.dimension=chartCatalog.dimensions.includes(base.dimension)?base.dimension:chartCatalog.dimensions[0];if(!usesDefectRecords(el,state.dimension)&&!chartCatalog.measures.includes(state.measure))state.measure=chartCatalog.measures.includes(base.measure)?base.measure:chartCatalog.measures[0];return state});
  const rows=charts.map(rowsOf);
  charts.forEach((chart,i)=>{chart.dataset.chartType=states[i].type;chart.dataset.dimension=states[i].dimension;if(distribution)applyDefectMeasureSource(chart,states[i]);else chart.dataset.measureOptions=JSON.stringify([...new Set([...catalogFor(chart).measures,states[i].measure])]);const fields=chartDefaults[page]?.[i]?.fields;if(states[i].measureSettings)chart.dataset.measureSettings=JSON.stringify(states[i].measureSettings);else if(fields&&!chart.dataset.measureSettings)chart.dataset.measureSettings=JSON.stringify({mode:'value',fields:fields.map(name=>({name,calc:'avg'}))})});
  const metricTitle=metric=>q(metric,'.metric-label,label')?.textContent.replace('ⓘ','').trim()||'指标卡';
  const metricValue=metric=>q(metric,'.metric-value,strong');
  metrics.forEach((metric,i)=>{metric.dataset.customMetric=metric.dataset.metricIndicator||metricTitle(metric);metric.dataset.metricEditorIndex=String(i)});
  const scopedPassRates = ['project-stats','project-detail'].includes(page)
    ? ['整板直通率','拼板直通率','器件直通率']
    : [];
  const metricOptions=metrics.map(metric=>[metric.dataset.customMetric,metricTitle(metric)]);
  for (const label of scopedPassRates) {
    if (!metricOptions.some(([,name]) => name === label)) metricOptions.push([label,label]);
  }
  const migratePassRate = label => String(label||'').replace(/^(设备|产线)直通率[（(](整板|拼板|器件)[）)]$/,'$2直通率');
  const metricStates=metrics.map((metric,i)=>{let saved={};try{saved=JSON.parse(localStorage.getItem(`spc-page-metric:${location.pathname}:${i}`)||'{}')}catch{}const state={title:metricTitle(metric),indicator:metric.dataset.customMetric,...JSON.parse(metric.dataset.metricCopyState||'{}'),...saved};state.indicator=migratePassRate(state.indicator);state.title=migratePassRate(state.title);return state});
  metrics.forEach((metric,i)=>{const parent=metric.parentElement,state=metricStates[i];if(parent?.classList.contains('metrics')&&parent.children.length===4&&state.title===metricTitle(metric)&&state.indicator===metric.dataset.customMetric&&!metric.dataset.editorCreated&&!metric.dataset.metricCopyIndex)parent.classList.add('spc-original-metric-row')});
  const metricOriginalValues=Object.fromEntries(metrics.map(metric=>[metric.dataset.customMetric,metricValue(metric)?.innerHTML||'']));
  function updateConfiguredMetric(metric,state) {
    const value=metricValue(metric);
    if (!value) return;
    if (scopedPassRates.includes(state.indicator)) metric.dataset.passRateIndicator=state.indicator;
    else delete metric.dataset.passRateIndicator;
    if (state.indicator === '拼板直通率') {
      value.textContent='—';
      value.title='当前示例数据缺少拼板直通数和拼板检测总数';
      return;
    }
    const label={'整板直通率':'板卡直通率','器件直通率':'器件直通率'}[state.indicator];
    const source=metrics.find(item=>item.dataset.customMetric===state.indicator || (label && metricTitle(item)===label));
    const computed=label && window.spcGroupMetricValue?.({dataset:{customMetric:label}},metric.closest('[data-combo-layout]')||metric);
    const markup=computed || (source!==metric && source && metricValue(source)?.innerHTML) || metricOriginalValues[source?.dataset.customMetric || state.indicator];
    if (markup) value.innerHTML=markup;
    else if (scopedPassRates.includes(state.indicator)) value.textContent='—';
    value.removeAttribute('title');
  }
  let editing=false,selected=-1,selectedMetric=-1,drawer=null,bar=null;
  function visible(el,show){if(el){el.hidden=!show;el.style.display=show?'':'none'}}
  window.spcOpenFixedChartStyle=(chart,{title,color,onColorChange})=>{
    if(!editing||document.body.classList.contains('quality-page-preview'))return;
    closeComponentMenu();
    charts.forEach(item=>item.classList.remove('is-editor-selected'));
    metrics.forEach(item=>item.classList.remove('is-editor-selected'));
    selected=-1;
    selectedMetric=-1;
    drawer?.remove();
    document.body.insertAdjacentHTML('beforeend',`<aside class="quality-config-drawer" data-quality-config-drawer data-fixed-chart-style>
      <header class="quality-config-drawer-head"><h3>${esc(title)}</h3><button class="quality-config-drawer-close" type="button" aria-label="关闭">×</button></header>
      <div class="quality-config-drawer-body"><div class="quality-metric-tabs"><button class="quality-metric-tab is-active" type="button">样式配置</button></div>
      <section class="quality-config-section"><div class="quality-config-grid"><div class="quality-config-field full"><label for="fixed-chart-color">图表主色</label><input type="color" id="fixed-chart-color"></div></div></section></div>
      <footer class="quality-config-drawer-foot"><button type="button" class="primary" data-fixed-chart-style-save>保存</button></footer>
    </aside>`);
    drawer=q(document,'[data-fixed-chart-style]');
    const input=q(drawer,'#fixed-chart-color');
    input.value=color;
    input.oninput=()=>onColorChange(input.value);
    const close=()=>{drawer?.remove();drawer=null;chart.focus({preventScroll:true})};
    q(drawer,'.quality-config-drawer-close').onclick=close;
    q(drawer,'[data-fixed-chart-style-save]').onclick=close;
  };
  function configure(drawer,type,index){
    const pie=type==='pie'||type==='donut',horizontal=type.startsWith('horizontalBar'),heatmap=type==='heatmap';
    const state=states[index];
    const dimensionSection=q(drawer,'[data-quality-dimension-heading]').closest('section');
    const measureSection=q(drawer,'[data-quality-measure-heading]').closest('section');
    visible(dimensionSection,!heatmap);visible(measureSection,!heatmap);
    if(heatmap){
      const dimensions=componentTrend?catalog.dimensions:['时间','设备名称','设备位置（一级）','设备位置（二级）','模板名称','缺陷类型','判定结果'];
      const section=document.createElement('section');section.className='quality-config-section';section.dataset.heatmapFields='';
      const options=dimensions.map(value=>`<option>${esc(value)}</option>`).join('');
      section.innerHTML=`<div class="quality-config-grid"><div class="quality-config-field full"><label>横轴维度</label><select data-heatmap="x">${options}</select></div><div class="quality-config-field full"><label>纵轴维度</label><select data-heatmap="y">${options}</select></div><div class="quality-config-field full" data-heatmap-time><label>时间粒度</label><select data-heatmap="grain"><option>天</option><option>周</option><option>月</option></select></div><div class="quality-config-field full"><label>颜色指标</label><select data-heatmap="color"><option>检测PCB数</option><option>PCB良率</option><option>PCB不良率</option><option>误报率</option><option>器件DPPM</option><option>平均检测耗时</option></select></div><div class="quality-config-field full"><label>空单元格显示为</label><select disabled><option>无数据（与 0 区分）</option></select></div></div>`;
      dimensionSection.before(section);
      state.heatmapX||='时间';state.heatmapY||='设备名称';state.heatmapGrain||='天';state.heatmapColor||='检测PCB数';
      if(!['天','周','月'].includes(state.heatmapGrain))state.heatmapGrain='天';
      const x=q(section,'[data-heatmap="x"]'),y=q(section,'[data-heatmap="y"]'),grain=q(section,'[data-heatmap="grain"]'),color=q(section,'[data-heatmap="color"]');
      if(componentTrend){
        color.replaceChildren(...catalog.measures.map(name=>new Option(name,name)));
        if(!dimensions.includes(state.heatmapX))state.heatmapX='日期';
        if(!catalog.measures.includes(state.heatmapColor))state.heatmapColor='缺陷数';
      }
      x.value=state.heatmapX;y.value=state.heatmapY;grain.value=state.heatmapGrain;color.value=state.heatmapColor;
      const sync=()=>{if(x.value===y.value)y.value=dimensions.find(value=>value!==x.value);state.heatmapX=x.value;state.heatmapY=y.value;state.heatmapGrain=grain.value;state.heatmapColor=color.value;visible(q(section,'[data-heatmap-time]'),/时间|日期/.test(x.value));preview()};
      section.querySelectorAll('select').forEach(select=>select.onchange=sync);sync();
    }
    q(drawer,'[data-quality-dimension-heading]').textContent=pie?'扇区分组（类别）':horizontal?'纵轴（类别）':'横轴（类别）';
    q(drawer,'[data-quality-measure-heading]').textContent=pie?'扇区数值':horizontal?'横轴（字段）':'纵轴（字段）';
    visible(q(drawer,'.quality-chart-switch-row'),!pie&&!heatmap);
    visible(q(drawer,'[data-quality-group-toggle]'),!pie);
    visible(q(drawer,'[data-quality-group-fields]'),!pie);
    const grid=q(drawer,'.quality-chart-check-grid');
    [...grid.children].forEach(label=>{if(/坐标轴|网格线/.test(label.textContent))visible(label,!pie)});
    let total=q(grid,'[data-quality-total]');if(!total){grid.insertAdjacentHTML('beforeend','<label class="quality-config-check" data-quality-total><input type="checkbox" data-quality-show-total>总数</label>');total=q(grid,'[data-quality-total]')}
    visible(total,type==='donut');q(total,'input').checked=states[index].total;
    const add=q(drawer,'[data-measure-add]');visible(add,!pie);
    drawer.querySelector('.quality-config-drawer-head h3').textContent=typeNames[type.replace(/Stacked|Percent|Smooth|Filled/g,'')]||typeNames[type]||'图表';
    window.spcQualityConfigTemplate.renderTypePicker(drawer,type);
  }
  function valuesSvg(data,s){
    if(window.spcPageTimeRange&&!data.length)return '<div class="quality-live-empty">暂无所选时段数据</div>';
    const type=s.switched?(s.type==='bar'?'horizontalBar':s.type==='horizontalBar'?'bar':s.type):s.type,W=620,H=250,colors=palettes[s.theme]?.[1]||palettes[0][1],total=data.reduce((a,b)=>a+b.value,0)||1;
    const labels=s.labels,legend=s.legend,isPie=['pie','donut'].includes(type),horizontal=type.startsWith('horizontalBar');
    let svg=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(s.title)}">`;
    if(s.gradient)svg+=`<defs>${colors.map((color,i)=>`<linearGradient id="shared-chart-gradient-${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity=".35"/></linearGradient>`).join('')}</defs>`;
    const fill=i=>s.gradient?`url(#shared-chart-gradient-${i%colors.length})`:colors[i%colors.length];
    if(type==='heatmap'){const names=data.slice(0,8);const cols=8,cellW=55,cellH=29,left=126,top=36,max=Math.max(...names.map(row=>row.value),1);names.forEach((row,r)=>{svg+=`<text x="${left-9}" y="${top+r*cellH+19}" text-anchor="end" fill="#526176" font-size="10">${esc(row.label.slice(0,12))}</text>`;for(let c=0;c<cols;c++){const opacity=.25+.65*((row.value/max*.65+(c*3+r*2)%7/10)%1);svg+=`<rect x="${left+c*cellW}" y="${top+r*cellH}" width="${cellW-2}" height="${cellH-2}" fill="${colors[(c+r)%colors.length]}" fill-opacity="${opacity.toFixed(2)}"><title>${esc(s.dimension)}：${esc(row.label)}\n${esc(s.measure)}：${row.value}</title></rect>`}});for(let c=0;c<cols;c++)svg+=`<text x="${left+c*cellW+cellW/2}" y="${top+names.length*cellH+15}" text-anchor="middle" fill="#526176" font-size="10">${s.heatmapGrain==='月'?c+1+'月':s.heatmapGrain==='周'?'第'+(c+1)+'周':String(c+1)+'日'}</text>`}
    else if(isPie){const cx=310,cy=125,r=88;let start=-Math.PI/2;data.forEach((row,i)=>{const sweep=row.value/total*Math.PI*2,end=start+sweep;const a=`${cx+r*Math.cos(start)},${cy+r*Math.sin(start)}`,b=`${cx+r*Math.cos(end)},${cy+r*Math.sin(end)}`;svg+=`<path d="M${cx} ${cy}L${a}A${r} ${r} 0 ${sweep>Math.PI?1:0} 1 ${b}Z" fill="${fill(i)}" stroke="#fff" stroke-width="2"><title>${esc(s.dimension)}：${esc(row.label)}\n${esc(s.measure)}：${esc(row.value)}${/率|占比/.test(s.measure)?'%':''}</title></path>`;if(labels){const mid=start+sweep/2;svg+=`<text x="${cx+65*Math.cos(mid)}" y="${cy+65*Math.sin(mid)}" fill="#fff" font-size="11" text-anchor="middle">${(row.value/total*100).toFixed(0)}%</text>`}start=end});if(type==='donut'){svg+=`<circle cx="${cx}" cy="${cy}" r="49" fill="#fff"/>`;if(s.total)svg+=`<text x="${cx}" y="${cy-6}" text-anchor="middle" fill="#526176" font-size="11">总数</text><text x="${cx}" y="${cy+18}" text-anchor="middle" fill="#263a55" font-size="20" font-weight="700">${Math.round(total).toLocaleString()}</text>`}}
    else{const left=horizontal?105:42,top=22,ph=185,pw=W-left-22,chosen=selected>=0?window.spcChartMeasureSelection?.(drawer,charts[selected]):null,fields=chosen?.mode==='value'?chosen.fields.map(row=>row.name):[s.measure],hasSeries=data.some(row=>row.values),allValues=hasSeries?data.flatMap(row=>fields.map(field=>row.values?.[field]).filter(Number.isFinite)):data.map(row=>row.value),max=Math.max(...allValues,1)*1.12;if(s.grid)for(let j=0;j<5;j++){const y=top+j*ph/4;svg+=`<line x1="${left}" y1="${y}" x2="${W-22}" y2="${y}" stroke="#e5ecf4"/>`}if(s.axes)svg+=`<path d="M${left} ${top}V${top+ph}H${W-22}" fill="none" stroke="#aab8ca"/>`;const pts=[];data.forEach((row,i)=>{svg+=`<g><title>${esc(s.dimension)}：${esc(row.label)}\n${hasSeries?fields.map(field=>esc(field)+'：'+esc(row.values?.[field]??'—')+(/率|占比/.test(field)?'%':'')).join('\n'):esc(s.measure)+'：'+esc(row.value)+(/率|占比/.test(s.measure)?'%':'')}</title>`;const value=hasSeries?(row.values?.[fields[0]]||0):row.value,x=left+(i+.5)*pw/data.length,y=top+ph-value/max*ph;pts.push(`${x},${y}`);if(horizontal){const bh=Math.min(20,ph/data.length*.65),yy=top+i*ph/data.length;svg+=`<rect x="${left}" y="${yy}" width="${value/max*pw}" height="${bh}" fill="${fill(i)}"/><text x="${left-5}" y="${yy+bh/2+4}" text-anchor="end" fill="#526176" font-size="11">${esc(row.label.slice(0,12))}</text>`}else if(!/line|area|scatter/.test(type)){const bw=Math.min(38,pw/data.length*.6);svg+=`<rect x="${x-bw/2}" y="${y}" width="${bw}" height="${top+ph-y}" fill="${fill(i)}"/>`}if(!horizontal&&s.axes&&(i%Math.max(1,Math.ceil(data.length/8))===0||i===data.length-1))svg+=`<text x="${x}" y="${top+ph+17}" text-anchor="middle" fill="#526176" font-size="10">${esc(row.label.slice(0,9))}</text>`;if(labels&&!hasSeries&&data.length<=16)svg+=`<text x="${horizontal?Math.min(left+value/max*pw+6,W-35):x}" y="${horizontal?top+i*ph/data.length+14:y-7}" text-anchor="${horizontal?'start':'middle'}" fill="#334155" font-size="10">${Math.round(value).toLocaleString()}</text>`;svg+='</g>'});if(/line|area/.test(type)){fields.forEach((field,fieldIndex)=>{const series=hasSeries?data.map((row,i)=>`${left+(i+.5)*pw/data.length},${top+ph-(row.values?.[field]||0)/max*ph}`):pts;if(!series.length)return;const path=series.map((point,i)=>`${i?'L':'M'}${point}`).join(' ');if(type.startsWith('area'))svg+=`<path d="${path}L${series.at(-1).split(',')[0]} ${top+ph}L${series[0].split(',')[0]} ${top+ph}Z" fill="${colors[fieldIndex%colors.length]}" fill-opacity=".15"/>`;svg+=`<path d="${path}" fill="none" stroke="${colors[fieldIndex%colors.length]}" stroke-width="3"/>`;series.forEach((p,i)=>{const [x,y]=p.split(',');const value=hasSeries?data[i].values?.[field]:data[i].value;svg+=`<circle cx="${x}" cy="${y}" r="4" fill="${colors[fieldIndex%colors.length]}"><title>${esc(s.dimension)}：${esc(data[i].label)}\n${esc(field)}：${esc(value)}${/率|占比/.test(field)?'%':''}</title></circle>`})})}if(type==='scatter')pts.forEach((point,i)=>{const [x,y]=point.split(',');svg+=`<circle cx="${x}" cy="${y}" r="5" fill="${colors[0]}"><title>${esc(s.dimension)}：${esc(data[i].label)}\n${esc(s.measure)}：${data[i].value}</title></circle>`})}
    if(legend){const fields=window.spcChartMeasureSelection?.(drawer,selected>=0?charts[selected]:null)?.fields?.map(row=>row.name)||[s.measure];svg+=fields.map((field,i)=>`<rect x="${18+i*140}" y="8" width="9" height="9" fill="${colors[i%colors.length]}"/><text x="${32+i*140}" y="17" fill="#526176" font-size="11">${esc(field)}</text>`).join('')}
    return svg+'</svg>';
  }
  function paintNative(el,s){
    const colors=palettes[s.theme]?.[1]||palettes[0][1];
    [...el.querySelectorAll('svg path,svg rect,svg circle,svg polygon,svg polyline')].filter(node=>!node.closest('.shared-preview')).forEach((node,i)=>{
      for(const property of ['fill','stroke']){
        const originalKey=`sharedOriginal${property}`;
        if(node.dataset[originalKey]===undefined)node.dataset[originalKey]=node.getAttribute(property)||'';
        const original=node.dataset[originalKey];
        if(!s.theme){node.style[property]='';continue}
        if(original&&!['none','#fff','#ffffff','white','transparent'].includes(original.toLowerCase()))node.style[property]=colors[i%colors.length];
      }
    });
  }
  const elTimeGrain=chart=>chart.dataset.timeGrain||localStorage.getItem(`spc-chart-time-grain:${location.pathname}:${[...document.querySelectorAll('[data-custom-chart]')].indexOf(chart)}`)||'day';
  function rowsFromTable(s,chart){
    if(!table?.tHead||!table.tBodies.length)return null;
    const headers=[...table.tHead.rows[0].cells].map(cell=>cleanFieldLabel(cell.textContent));
    const dimensionIndex=headers.indexOf(s.dimension);
    const selection=window.spcChartMeasureSelection?.(drawer,chart);
    const measureName=selection?.fields?.[0]?.name||s.measure;
    const aliases={'板卡不良总数':'板卡不良总数及比率','板卡不良率（%）':'板卡不良总数及比率','板卡误报总数':'板卡误报总数及比率','板卡误报率（%）':'板卡误报总数及比率'};
    const equivalent={'板卡不良总数':'板卡不良数','板卡误报总数':'板卡误报数','板卡漏报总数':'板卡漏报数','板卡直通总数':'板卡直通数','特殊缺陷不良数':'特殊缺陷数'};
    const measureIndex=[measureName,equivalent[measureName],aliases[measureName]].map(label=>headers.indexOf(label)).find(index=>index>=0)??-1;
    const countField=['检测PCB数','缺陷数','不良数','设备数'].includes(measureName);
    if(dimensionIndex<0||measureIndex<0&&!countField)return null;
    const operation=selection?.fields?.[0]?.calc||'sum',groups=new Map();
    for(const row of table.tBodies[0].rows){const original=row.cells[dimensionIndex]?.textContent.trim(),raw=countField?'1':row.cells[measureIndex]?.textContent.trim();if(!original||!raw)continue;const label=/时间|日期/.test(s.dimension)?(original.match(/^\d{4}[-/]\d{2}(?:[-/]\d{2})?/)?.[0]||original).slice(0,elTimeGrain(chart)==='month'?7:10):original;const match=raw.replace(/,/g,'').match(/-?\d+(?:\.\d+)?/);if(!match)continue;let value=Number(match[0]);if(measureName.includes('率')&&raw.includes('/')){const rate=raw.match(/(\d+(?:\.\d+)?)%/);if(rate)value=Number(rate[1])}if(!Number.isFinite(value))continue;const previous=groups.get(label)||{label,value:0,count:0};previous.value=operation==='max'?Math.max(previous.count?previous.value:-Infinity,value):operation==='min'?Math.min(previous.count?previous.value:Infinity,value):previous.value+value;previous.count++;groups.set(label,previous)}
    return [...groups.values()].map(row=>({label:row.label,value:operation==='avg'?row.value/row.count:row.value}));
  }
  window.spcChartUsesDefault=el=>{const i=charts.indexOf(el),state=states[i],base=el._spcDefaultState;if(!base||!initialCharts.includes(el)||el.closest('[data-combo-layout]'))return false;const scope=window.spcReadChartScope?.(el);if(scope?.rules.length)return false;if(Object.keys(base).some(k=>state[k]!==base[k]))return false;if(state.sortBy||state.sortOrder||state.switched||state.summarized===false||(projectStats?state.grouped===true:state.grouped===false)||state.custom||state.colors)return false;const expected=chartDefaults[page]?.[i]?.fields?.map(name=>({name,calc:'avg'}))||[{name:base.measure,calc:'sum'}];if(state.measureSettings&&JSON.stringify(state.measureSettings.fields)!==JSON.stringify(expected))return false;return true};
  function renderDefectDistribution(el,state){
    let body=q(el,'.shared-preview');
    if(isDefectDistribution(el))body=q(el,'.chart-body,.shared-copy-body');
    else if(!body){
      body=document.createElement('div');
      body.className='quality-chart-body shared-preview';
      el.append(body);
    }
    if(!body)return;
    const selection=window.spcChartMeasureSelection?.(null,el);
    if(selection&&['pie','donut'].includes(state.type))selection.fields=selection.fields.slice(0,1);
    const data=distribution.chartData(el,state,selection,elTimeGrain(el));
    body.style.backgroundColor=state.colors?.['背景颜色']?.hex||'';
    const colors=palettes[state.theme]?.[1]||palettes[0][1];
    body.innerHTML=['pie','donut'].includes(state.type)?distribution.sectors(data,state,colors):/^(bar|horizontalBar)/.test(state.type)?distribution.bars(data,state,colors):valuesSvg(data.rows,state);
    const title=titleOf(el);
    if(title)title.textContent=state.title;
  }
  function componentMeasureValue(rows,field){
    const distinct={'去重设备数':'设备SN','去重模板数':'模板ID','检测PCB数':'PCB ID'}[field.name];
    if(distinct)return new Set(rows.map(row=>row[distinct]).filter(Boolean)).size;
    let hits;
    if(['不良数','缺陷数'].includes(field.name))hits=rows.length;
    else if(field.name==='器件不良数')hits=rows.filter(row=>row['检测结果']==='不良').length;
    else if(field.name==='器件误报数')hits=rows.filter(row=>row['检测结果']==='误报').length;
    else if(window.spcComponentDefectFields.includes(field.name))hits=rows.filter(row=>row['不良类型']===field.name).length;
    else return null;
    if(field.calc==='avg')return hits/rows.length;
    if(field.calc==='max')return Number(hits>0);
    if(field.calc==='min')return Number(hits===rows.length);
    return hits;
  }
  function componentLineData(chart,state,selection){
    const groupBy=state.summarized!==false&&state.grouped===true?(state.groupBy||'模板ID'):'';
    const selectionFields=selection?.mode==='count'?[{name:'缺陷数',calc:'sum'}]:
      selection?.fields.length?selection.fields:[{name:state.measure,calc:'sum'}];
    const grain=elTimeGrain(chart);
    const source=window.spcComponentTrendRecords();
    const records=window.spcFilterQualityChartRows?.(chart,source,'','')??source;
    const buckets=new Map(),groups=new Map();
    records.forEach((record,index)=>{
      const raw=record[state.dimension];
      if(!raw)return;
      const label=/时间|日期/.test(state.dimension)?raw.slice(0,grain==='month'?7:10):raw;
      const bucketKey=state.summarized===false?index:label;
      const groupKey=groupBy?record[groupBy]:'';
      if(groupBy&&!groupKey)return;
      if(!buckets.has(bucketKey))buckets.set(bucketKey,{label,groups:new Map()});
      const bucket=buckets.get(bucketKey).groups;
      if(!bucket.has(groupKey))bucket.set(groupKey,[]);
      bucket.get(groupKey).push(record);
      if(!groups.has(groupKey))groups.set(groupKey,groupBy==='模板ID'?record['模板名称']:groupKey);
    });
    const points=[...buckets.values()];
    if(state.sortBy!=='记录顺序'){
      points.sort((a,b)=>(state.sortOrder==='倒序'?-1:1)*a.label.localeCompare(b.label,'zh-CN',{numeric:true}));
    }
    const series=[...groups].flatMap(([id,name])=>selectionFields.map(field=>({
      id,measure:field.name,label:groupBy?(selectionFields.length===1?name:name+' · '+field.name):field.name,
      values:points.map(point=>{
        const rows=point.groups.get(id);
        if(!rows?.length)return null;
        return componentMeasureValue(rows,field);
      })
    })));
    return {labels:points.map(point=>point.label),series};
  }
  function projectTimeSvg({labels,series},state){
    const allValues=series.flatMap(line=>line.values.filter(Number.isFinite));
    if(!allValues.length)return '<div class="quality-live-empty">暂无数据</div>';
    const colors=[...(palettes[state.theme]?.[1]||palettes[0][1]),'#be6450','#61748f'];
    const colorAt=index=>colors[index%colors.length];
    const units=[...new Set(series.map(line=>/率|占比/.test(line.measure)?'%':line.measure.endsWith('PPM')?'PPM':'数量'))];
    const percent=units.length===1&&units[0]==='%';
    const spread=Math.max(1,Math.max(...allValues)-Math.min(...allValues));
    const low=percent?Math.max(0,Math.floor(Math.min(...allValues)-spread*.12)):0;
    const scaleMax=Math.max(1,Math.max(...allValues)*1.08);
    const roughStep=scaleMax/4, magnitude=10**Math.floor(Math.log10(roughStep));
    const step=[1,2,2.5,5,10].find(value=>value*magnitude>=roughStep)*magnitude;
    const high=percent?Math.min(100,Math.max(low+1,Math.ceil(Math.max(...allValues)+spread*.12))):Math.ceil(scaleMax/step)*step;
    const number=value=>Number(value.toFixed(2)).toLocaleString('zh-CN');
    const ink=esc(state.colors?.['字体颜色']?.hex||'#526176');
    const fontSize=Number(state.custom?.[2])||12;
    const measureText=document.createElement('canvas').getContext('2d');
    measureText.font=`${fontSize}px "Microsoft YaHei UI", sans-serif`;
    const widthOf=text=>Math.ceil(measureText.measureText(text).width)+4;
    const tickCount=percent?4:Math.round(high/step);
    const ticks=Array.from({length:tickCount+1},(_,index)=>low+(high-low)*index/tickCount);
    const tickLabels=labels.map(label=>/^\d{4}-\d{2}-\d{2}$/.test(label)&&labels[0].slice(0,4)===labels.at(-1).slice(0,4)?label.slice(5):label);
    const svgWidth=648,top=fontSize+26,bottom=208,svgHeight=bottom+2*fontSize+28;
    const xStart=Math.max(44,...ticks.map(value=>widthOf(number(value))+14));
    const xEnd=svgWidth-Math.max(16,widthOf(tickLabels.at(-1)||'')/2+6);
    const x=index=>labels.length===1?(xStart+xEnd)/2:xStart+index*(xEnd-xStart)/(labels.length-1);
    const y=value=>bottom-(value-low)*(bottom-top)/(high-low||1);
    const axis=(x,y,label,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${ink}" font-size="${fontSize}">${esc(label)}</text>`;
    let svg='';
    if(state.axes){
      const first=labels[0];
      const grain=/^\d{4}-\d{2}-\d{2}$/.test(first)?'日':/^\d{4}-\d{2}$/.test(first)?'月':/^\d{4} Q\d$/.test(first)?'季度':'';
      svg+=axis(xStart,fontSize+5,units.join(' / '),'start');
      svg+=axis((xStart+xEnd)/2,svgHeight-13,grain?`${state.dimension}（${grain}）`:state.dimension);
    }
    for(const value of ticks){
      const yy=y(value);
      if(state.grid)svg+=`<path d="M${xStart} ${yy}H${xEnd}" stroke="#e5ecf4"/>`;
      if(state.axes)svg+=axis(xStart-8,yy+fontSize/3,number(value),'end');
    }
    if(state.axes){
      let right=-Infinity;
      const lastLeft=x(tickLabels.length-1)-widthOf(tickLabels.at(-1)||'')/2;
      tickLabels.forEach((label,index)=>{
        const middle=x(index),half=widthOf(label)/2,last=index===tickLabels.length-1;
        const anchor=last&&label.length>12?'end':index===0&&label.length>12?'start':'middle';
        const left=anchor==='start'?middle:anchor==='end'?middle-half*2:middle-half;
        const end=anchor==='start'?middle+half*2:anchor==='end'?middle:middle+half;
        if(left<right+8||(!last&&end+8>lastLeft&&index>0))return;
        if(left<0||end>svgWidth)return;
        svg+=axis(middle,bottom+fontSize+8,label,anchor);
        right=end;
      });
    }
    series.forEach((line,lineIndex)=>{
      const color=colorAt(lineIndex),unit=/率|占比/.test(line.measure)?'%':line.measure.endsWith('PPM')?' PPM':'';
      let path='',points='',joined=false,labelEnd=-Infinity;
      line.values.forEach((value,index)=>{
        if(!Number.isFinite(value)){joined=false;return}
        const xx=x(index),yy=y(value);
        path+=`${joined?'L':'M'}${xx} ${yy}`;
        joined=true;
        points+=`<circle cx="${xx}" cy="${yy}" r="3.5" fill="${color}"><title>${esc(labels[index])} · ${esc(line.label)}\n${esc(line.measure)}：${number(value)}${unit}</title></circle>`;
        if(state.labels&&series.length===1&&labels.length<=12){
          const label=number(value),width=widthOf(label);
          const left=Math.max(xStart,Math.min(xx-width/2,xEnd-width));
          if(left>=labelEnd+8){
            points+=axis(left,yy-fontSize<top?yy+fontSize+5:yy-8,label,'start');
            labelEnd=left+width;
          }
        }
      });
      svg+=`<g data-project-series data-series-group="${esc(line.id)}" data-series-measure="${esc(line.measure)}"><path d="${path}" fill="none" stroke="${color}" stroke-width="2"/>${points}</g>`;
    });
    const legend=state.legend?`<ul class="project-series-legend" aria-label="图例">${series.map((line,index)=>`<li><i style="background:${colorAt(index)}"></i><span>${esc(line.label.replace(/(?:\s*PPM|（%）|\(%\))$/,''))}</span></li>`).join('')}</ul>`:'';
    return `<div class="project-series-content"><svg viewBox="0 0 ${svgWidth} ${svgHeight}" role="img" aria-label="${esc(state.title)}">${svg}</svg>${legend}</div>`;
  }
  function preview(){if(selected<0)return;const el=charts[selected],s=states[selected];el.dataset.chartType=s.type;
    if(s.custom?.[2]!==undefined)el.dataset.chartFontSize=s.custom[2];
    if(usesDefectRecords(el,s.dimension)){renderDefectDistribution(el,s);return;}let overlay=q(el,'.quality-chart-body.shared-preview');
    if(componentTrend&&/^(line|bar|horizontalBar|donut|pie|area|scatter)/.test(s.type)&&
      (el.classList.contains('shared-copied-chart')||!window.spcChartUsesDefault(el))){
      if(!overlay){overlay=document.createElement('div');overlay.className='quality-chart-body shared-preview';el.append(overlay)}
      overlay.style.backgroundColor=s.colors?.['背景颜色']?.hex||'';
      const selection=window.spcChartMeasureSelection?.(null,el);
      const sector=['pie','donut'].includes(s.type);
      if(sector&&selection)selection.fields=selection.fields.slice(0,1);
      const data=componentLineData(el,sector?{...s,grouped:false}:s,selection);
      const bar=/^(bar|horizontalBar)/.test(s.type);
      overlay.classList.toggle('component-bars-preview',bar);
      if(/^line/.test(s.type))overlay.innerHTML=projectTimeSvg(data,s);
      else if(bar){
        const series=data.series.filter(line=>line.values.some(Number.isFinite));
        const fields=[...new Set(series.map(line=>line.label))];
        const rows=data.labels.map((label,index)=>{
          const values=Object.fromEntries(series.map(line=>[line.label,line.values[index]]).filter(([,value])=>Number.isFinite(value)));
          return {label,value:Object.values(values).reduce((sum,value)=>sum+value,0),values};
        }).filter(row=>Object.keys(row.values).length);
        const colors=palettes[s.theme]?.[1]||palettes[0][1];
        overlay.innerHTML=window.spcDefectDistribution.bars({rows,fields},s,colors);
      }
      else {
        const first=data.series[0];
        const rows=data.labels.map((label,index)=>({label,value:first?.values[index]}))
          .filter(row=>Number.isFinite(row.value)&&(!sector||row.value>0));
        if(sector)window.spcQualityConfigTemplate.sortSectorRows(rows,s.sortBy,s.sortOrder||'倒序',s.dimension);
        overlay.innerHTML=valuesSvg(rows,{...s,measure:first?.measure||s.measure});
      }
      const title=titleOf(el);
      if(title)title.textContent=s.title;
      return;
    }
    if(projectStats&&window.spcProjectTimeSeries){
      const selection=window.spcChartMeasureSelection?.(null,el);
      const fields=selection?.mode==='count'?[{name:'板卡总数',calc:'sum'}]:selection?.fields?.length?selection.fields:[{name:s.measure,calc:'sum'}];
      const timeLine=/^line/.test(s.type)&&/时间/.test(s.dimension);
      if(timeLine){
        if(window.spcChartUsesDefault(el)&&(window.spcPageTimeIsDefault?.()??true)){overlay?.remove();return;}
        if(!overlay){overlay=document.createElement('div');overlay.className='quality-chart-body shared-preview';el.append(overlay)}
        overlay.style.backgroundColor=s.colors?.['背景颜色']?.hex||'';
        const data=window.spcProjectTimeSeries(el,fields,{
          groupBy:s.summarized!==false&&s.grouped===true?(s.groupBy||'模板ID'):'',
          grain:elTimeGrain(el),descending:s.sortBy!=='记录顺序'&&s.sortOrder==='倒序'
        });
        overlay.innerHTML=projectTimeSvg(data,s);
        const title=titleOf(el);if(title)title.textContent=s.title;
        return;
      }
    }
    if(page==='alert-analysis'&&window.spcRenderAlertDailyChart&&((selected===0&&s.type==='barStacked')||(selected===1&&s.type==='line')||(selected===2&&['pie','donut'].includes(s.type)))){overlay?.remove();window.spcRenderAlertDailyChart(el);return;}if(page==='device-runtime-monitor'&&s.type===el._spcDefaultState?.type&&s.dimension===el._spcDefaultState?.dimension&&s.measure===el._spcDefaultState?.measure&&window.spcRenderRuntimeScope?.(el)){const title=titleOf(el);if(title)title.textContent=s.title;return}if(window.spcChartUsesDefault(el)&&(window.spcPageTimeIsDefault?.()??true)&&page!=='alert-analysis'){overlay?.remove();return}let source=page==='project-stats'&&((selected===0&&s.dimension==='时间'&&s.measure===el._spcDefaultState?.measure)||(selected===1&&s.dimension==='模板名称'&&/良率/.test(s.measure)))?rows[selected]:window.spcComponentChartRows?.(s.dimension)||rowsFromTable(s,el)||rows[selected];if(page==='alert-analysis'&&window.spcAlertChartRows)source=window.spcAlertChartRows(el,s.dimension,elTimeGrain(el));if(page==='defect-analysis'&&el===initialCharts[0]&&s.dimension===el._spcDefaultState?.dimension&&s.measure===el._spcDefaultState?.measure)source=window.spcDefectStatusRows?.()??source;const nativeSource=page==='project-stats'&&((selected===0&&s.dimension==='时间'&&s.measure===el._spcDefaultState?.measure)||(selected===1&&s.dimension==='模板名称'&&/良率/.test(s.measure)));if(!nativeSource)source=window.spcGroupChartRows?.(el,s.dimension,s.measure)??source;source=source.map(row=>({...row,_nativeSource:nativeSource,_sourcePeriod:{start:'2026-07-29T00:00',end:'2026-08-04T23:59'}}));if(source.length||s.type==='heatmap'||page==='alert-analysis'||window.spcPageTimeRange){if(!overlay){overlay=document.createElement('div');overlay.className='quality-chart-body shared-preview';el.append(overlay)}overlay.style.backgroundColor=s.colors?.['背景颜色']?.hex||(s.custom?.[0]==='透明'?'transparent':'#fff');const scope=window.spcReadChartScope?.(el),data=page==='alert-analysis'?[...source]:window.spcFilterQualityChartRows?.(el,[...source],s.dimension,s.measure)||[...source];const order=s.sortBy||'横轴值',horizontal=s.switched?!s.type.startsWith('horizontalBar'):s.type.startsWith('horizontalBar'),numeric=order==='字段值'||(order==='横轴值'?horizontal:order==='纵轴值'&&!horizontal);if(['pie','donut'].includes(s.type))window.spcQualityConfigTemplate.sortSectorRows(data,order,s.sortOrder||'倒序',s.dimension);else if(order!=='记录顺序'){data.sort(numeric?(a,b)=>Number(a.value)-Number(b.value):(a,b)=>String(a.label).localeCompare(String(b.label),'zh-CN',{numeric:true}));if((s.sortOrder||'倒序')==='倒序')data.reverse()}overlay.innerHTML=valuesSvg(data,s);const svg=q(overlay,'svg');if(svg){const font=s.colors?.['字体颜色']?.hex||(s.custom?.[1]==='浅色'?'#fff':s.custom?.[1]==='深色'?'#263a55':'#526176');svg.querySelectorAll('text').forEach(text=>{if(text.getAttribute('fill')!=='#fff')text.style.fill=font;text.style.fontSize=(Number(s.custom?.[2])||12)+'px'})}}else{overlay?.remove();paintNative(el,s)}const title=titleOf(el);if(title)title.textContent=s.title}
  function renderDrawer(){const s=states[selected],chart=charts[selected],chartCatalog=catalogFor(chart),defectDistribution=isDefectDistribution(chart);if(s.sortBy)s.sortBy=window.spcQualityConfigTemplate.normalizeSort(s.sortBy,s.type);drawer?.remove();document.body.insertAdjacentHTML('beforeend',window.spcQualityConfigTemplate.drawerMarkup());drawer=q(document,'[data-quality-config-drawer]');drawer.dataset.mode='chart';q(drawer,'[data-quality-config="name"]').value=s.title;q(drawer,'[data-quality-config="type"]').value=s.type;
    const dim=q(drawer,'[data-quality-config="dimension"]');dim.innerHTML=[...new Set([...chartCatalog.dimensions,s.dimension])].map(name=>`<option value="${esc(name)}">${esc(name)}</option>`).join('');dim.value=s.dimension;dim.onchange=()=>{s.dimension=dim.value;charts[selected].dataset.dimension=s.dimension;charts[selected].dispatchEvent(new CustomEvent('spc-chart-dimension-change',{bubbles:true,detail:{dimension:s.dimension}}));if(distribution){
      const scroll=q(drawer,'.quality-config-drawer-body').scrollTop;
      applyDefectMeasureSource(chart,s);
      renderDrawer();
      q(drawer,'.quality-config-drawer-body').scrollTop=scroll;
    }preview()};
    const measure=q(drawer,'[data-quality-config="measure"]');measure.innerHTML=[...new Set([...measureOptions(chart,s.dimension),s.measure])].map(name=>`<option value="${esc(name)}">${esc(name)}</option>`).join('');measure.value=s.measure;measure.onchange=()=>{s.measure=measure.value;preview()};
    const theme=q(drawer,'.quality-source-trigger');theme.setAttribute('role','button');theme.tabIndex=0;theme.innerHTML=`<span class="quality-theme-swatch-strip">${palettes[s.theme][1].map(c=>`<i style="background:${c}"></i>`).join('')}</span><span>${palettes[s.theme][0]}</span>`;const choices=document.createElement('div');choices.className='quality-theme-choices';choices.hidden=true;choices.innerHTML=palettes.map(([name,colors],i)=>`<button type="button" data-theme-index="${i}" class="quality-theme-option"><span class="quality-theme-swatch-strip">${colors.map(c=>`<i style="background:${c}"></i>`).join('')}</span>${name}</button>`).join('');theme.after(choices);theme.onclick=()=>choices.hidden=!choices.hidden;choices.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{s.theme=Number(btn.dataset.themeIndex);choices.hidden=true;renderDrawer();preview()});
    configure(drawer,s.type,selected);
    const customControls=[...drawer.querySelectorAll('[data-chart-panel="custom"] select,[data-chart-panel="custom"] input:not([data-quality-gradient])')];
    if(s.custom)customControls.forEach((control,i)=>{if(s.custom[i]===undefined)return;if(control.type==='checkbox')control.checked=s.custom[i]==='true';else control.value=s.custom[i]});
    setTimeout(()=>{if(!drawer||selected<0)return;drawer.querySelectorAll('[data-chart-color]').forEach(button=>{const label=button.dataset.chartColor;if(s.colors?.[label])window.spcBindColorTrigger?.(button,label==='背景颜色'?'background':'text',s.colors[label]);new MutationObserver(()=>{s.colors||={};s.colors[label]={...button._color};preview()}).observe(button,{childList:true,subtree:true,attributes:true,attributeFilter:['style']})})},0);
    const gradient=q(drawer,'[data-quality-gradient]');
    if(gradient){gradient.checked=s.gradient;gradient.onchange=()=>{s.gradient=gradient.checked;preview()}}
    const checks=[['legend','[data-quality-config="legend"]'],['labels','[data-quality-config="label"]'],['axes','.quality-chart-check-grid label:nth-child(3) input'],['grid','.quality-chart-check-grid label:nth-child(4) input'],['total','[data-quality-show-total]']];checks.forEach(([name,sel])=>{const input=q(drawer,sel);if(input){input.checked=s[name];input.onchange=()=>{s[name]=input.checked;preview()}}});
    const switchInput=q(drawer,'.quality-chart-switch-row input');if(switchInput){switchInput.checked=!!s.switched;switchInput.onchange=()=>{s.switched=switchInput.checked;preview()}}
    const summary=q(drawer,'[data-quality-summary-category]'),group=q(drawer,'[data-quality-group]');
    if(summary&&group){summary.checked=s.summarized!==false;group.checked=!defectDistribution&&((projectStats||componentTrend)?s.grouped===true:s.grouped!==false);const sync=()=>{const pie=['pie','donut'].includes(s.type);visible(q(drawer,'[data-quality-group-toggle]'),!defectDistribution&&!pie&&summary.checked);visible(q(drawer,'[data-quality-group-fields]'),!defectDistribution&&!pie&&summary.checked&&group.checked);const sort=window.spcQualityConfigTemplate.syncAxisSort(drawer,s.type);if(sort.changed)s.sortBy=sort.sortBy};summary.onchange=()=>{s.summarized=summary.checked;sync();preview()};group.onchange=()=>{s.grouped=group.checked;sync();preview()};sync()}
    if(projectStats||componentTrend){
      const options=componentTrend?componentGroupOptions:projectGroupOptions;
      const groupField=q(drawer,'[data-quality-group-fields] select');
      groupField.replaceChildren(...options.map(name=>new Option(name,name)));
      groupField.value=options.includes(s.groupBy)?s.groupBy:'模板ID';
      groupField.onchange=()=>{s.groupBy=groupField.value;preview()};
    }
    drawer.querySelectorAll('.quality-segment-control button').forEach(button=>button.onclick=()=>{button.parentElement.querySelectorAll('button').forEach(item=>item.classList.toggle('is-active',item===button));const label=button.closest('.quality-config-field')?.querySelector('label')?.textContent.trim();if(label==='排序依据')s.sortBy=button.textContent.trim();if(label==='排序规则')s.sortOrder=button.textContent.trim();preview()});
    if(s.sortBy||s.sortOrder||((projectStats||componentTrend)&&/时间/.test(s.dimension)))drawer.querySelectorAll('.quality-segment-control').forEach(segment=>{const label=segment.closest('.quality-config-field')?.querySelector('label')?.textContent.trim(),wanted=label==='排序依据'?s.sortBy:label==='排序规则'?(s.sortOrder||((projectStats||componentTrend)&&/时间/.test(s.dimension)?'正序':null)):null;if(wanted)segment.querySelectorAll('button').forEach(button=>button.classList.toggle('is-active',button.textContent.trim()===wanted))});
    {const sort=window.spcQualityConfigTemplate.syncAxisSort(drawer,s.type);if(sort.changed)s.sortBy=sort.sortBy}
    if(usesDefectRecords(chart,s.dimension)&&['pie','donut'].includes(s.type)){
      const checkbox=q(drawer,'[data-quality-config="label"]');
      const field=document.createElement('div');
      field.className='quality-config-field full';
      field.innerHTML='<label for="sector-label-display">标签显示</label><select id="sector-label-display"><option value="inside">扇区内显示占比</option><option value="outside">外侧显示类别、数量和占比（带引导线）</option></select>';
      checkbox.closest('.quality-config-check').parentElement.after(field);
      const select=q(field,'select');
      select.value=s.sectorLabels||'inside';
      visible(field,checkbox.checked);
      select.onchange=()=>{s.sectorLabels=select.value;preview()};
      const previous=checkbox.onchange;
      checkbox.onchange=()=>{visible(field,checkbox.checked);previous()};
    }
    if(usesDefectRecords(chart,s.dimension)){
      const emptyLabel=[...drawer.querySelectorAll('label')].find(label=>label.textContent.trim()==='空单元格显示为');
      visible(emptyLabel?.closest('section'),false);
    }
    window.spcRenderChartMeasureControls?.(drawer,chart);
    q(drawer,'[data-quality-config="name"]').oninput=e=>{s.title=e.target.value;preview()};
    q(drawer,'[data-quality-config="type"]').onchange=e=>{s.type=e.target.value;renderDrawer();preview()};
    q(drawer,'.quality-config-drawer-close').onclick=()=>{drawer.remove();drawer=null;selected=-1;charts.forEach(el=>el.classList.remove('is-editor-selected'))};
    q(drawer,'[data-quality-chart-save]').onclick=()=>{try{s.measureSettings=JSON.parse(charts[selected].dataset.measureSettings||'null')}catch{}localStorage.setItem(`spc-page-chart:${location.pathname}:${selected}`,JSON.stringify(s));preview()};
    drawer.querySelectorAll('[data-chart-tab]').forEach(tab=>tab.onclick=()=>{drawer.querySelectorAll('[data-chart-tab]').forEach(x=>x.classList.toggle('is-active',x===tab));drawer.querySelectorAll('[data-chart-panel]').forEach(panel=>panel.hidden=panel.dataset.chartPanel!==tab.dataset.chartTab)});
    drawer.addEventListener('change',e=>{if(e.target.closest('[data-chart-panel="custom"]')){s.custom=customControls.map(control=>control.type==='checkbox'?String(control.checked):control.value);preview()}});
    drawer.addEventListener('input',e=>{if(e.target.closest('[data-chart-panel="custom"]')){s.custom=customControls.map(control=>control.type==='checkbox'?String(control.checked):control.value);preview()}});
  }
  function select(index){selectedMetric=-1;metrics.forEach(el=>el.classList.remove('is-editor-selected'));charts.forEach((el,i)=>el.classList.toggle('is-editor-selected',i===index));selected=index;renderDrawer();preview()}
  function selectMetric(index){
    selected=-1;charts.forEach(el=>el.classList.remove('is-editor-selected'));selectedMetric=index;metrics.forEach((el,i)=>el.classList.toggle('is-editor-selected',i===index));
    const metric=metrics[index],state=metricStates[index];drawer?.remove();document.body.insertAdjacentHTML('beforeend',window.spcQualityConfigTemplate.drawerMarkup());drawer=q(document,'[data-quality-config-drawer]');drawer.dataset.mode='metric';q(drawer,'.quality-config-drawer-head h3').textContent='指标卡';
    const config={description:state.title,precision:metricValue(metric)?.textContent.includes('%')?'2位小数':'整数',format:metricValue(metric)?.textContent.includes('%')?'百分比':'数字（千分位）'};
    q(drawer,'.quality-config-drawer-body').innerHTML=window.spcQualityConfigTemplate.metricMarkup(config,metric,metricOptions);
    const title=q(drawer,'[data-metric-description]'),indicator=q(drawer,'[data-metric-indicator]');title.value=state.title;indicator.value=state.indicator;
    title.oninput=()=>{state.title=title.value;const label=q(metric,'.metric-label,label');if(label)label.textContent=state.title};
    indicator.onchange=()=>{
      const previous=metricOptions.find(([key])=>key===state.indicator)?.[1];
      state.indicator=indicator.value;
      const selectedName=indicator.selectedOptions[0]?.textContent.trim();
      if (scopedPassRates.includes(selectedName) && (!state.title || state.title===previous || state.title==='未命名指标卡')) {
        state.title=selectedName;
        title.value=state.title;
        const label=q(metric,'.metric-label,label');
        if (label) label.textContent=state.title;
      }
      updateConfiguredMetric(metric,state);
    };
    drawer.querySelectorAll('[data-metric-tab]').forEach(tab=>tab.onclick=()=>{drawer.querySelectorAll('[data-metric-tab]').forEach(item=>item.classList.toggle('is-active',item===tab));drawer.querySelectorAll('[data-metric-panel]').forEach(panel=>panel.hidden=panel.dataset.metricPanel!==tab.dataset.metricTab)});
    q(drawer,'[data-quality-chart-save]').onclick=()=>{localStorage.setItem(`spc-page-metric:${location.pathname}:${index}`,JSON.stringify(state))};
    q(drawer,'.quality-config-drawer-close').onclick=()=>{drawer.hidden=true};
  }
  let componentMenu;
  const closeComponentMenu=()=>{window.spcCopyCascade?.close();componentMenu?.remove();componentMenu=null};
  function installChartTools(){charts.forEach((chart,index)=>{
    if(!chart.isConnected||chart.querySelector('[data-shared-chart-menu]'))return;
    if(localStorage.getItem('spc-chart-hidden:'+location.pathname+':'+index)==='true'){chart.hidden=true;return}
    chart.style.position='relative';
    const trigger=document.createElement('button');trigger.type='button';trigger.className='shared-chart-menu-trigger';trigger.dataset.sharedChartMenu='';trigger.textContent='⋮';trigger.setAttribute('aria-label','组件操作');trigger.setAttribute('aria-expanded','false');chart.append(trigger);
    trigger.onclick=event=>{event.stopPropagation();const wasOpen=trigger.getAttribute('aria-expanded')==='true';closeComponentMenu();document.querySelectorAll('[data-shared-chart-menu]').forEach(b=>b.setAttribute('aria-expanded','false'));if(wasOpen)return;trigger.setAttribute('aria-expanded','true');componentMenu=document.createElement('div');componentMenu.className='shared-chart-action-menu';componentMenu.innerHTML='<button data-config>配置</button><button data-copy>复制　›</button><button data-delete>删除</button>';document.body.append(componentMenu);const r=trigger.getBoundingClientRect();componentMenu.style.left=Math.max(8,Math.min(r.right-152,innerWidth-160))+'px';componentMenu.style.top=Math.min(r.bottom+5,innerHeight-160)+'px';
    componentMenu.querySelector('[data-config]').onclick=()=>{closeComponentMenu();select(index)};
    const snapshot=()=>({title:states[index].title,type:states[index].type,dataset:{...chart.dataset},rows:rows[index],body:(chart.querySelector('.shared-preview,.quality-chart-body,.chart-body,.comparison-chart,.export-chart-body')||chart).innerHTML});
    componentMenu.querySelector('[data-copy]').onclick=event=>{event.stopPropagation();window.spcCopyCascade.open(event.currentTarget,()=>{const item=snapshot(),clone=document.createElement('section');clone.className=initialCharts[0].className+' shared-copied-chart';clone.dataset.customChart='';clone.dataset.copyConfig=JSON.stringify(item);clone.innerHTML='<div class="phead"><div class="phead-title"><b></b></div></div><div class="quality-chart-body shared-copy-body"></div>';clone.querySelector('b').textContent=item.title;clone.querySelector('.shared-copy-body').innerHTML=item.body;copyHost.append(clone);const next=charts.push(clone)-1;localStorage.removeItem('spc-chart-hidden:'+location.pathname+':'+next);states.push({...states[index]});rows.push(structuredClone(rows[index]));copied.push(item);localStorage.setItem(copyKey,JSON.stringify(copied));clone.addEventListener('click',e=>{if(editing&&!e.target.closest('button,input,select,a'))select(next)},true);closeComponentMenu();installChartTools();select(next)},file=>{const key='spc-chart-copies:'+file;let items=[];try{items=JSON.parse(localStorage.getItem(key)||'[]')}catch{}items.push(snapshot());localStorage.setItem(key,JSON.stringify(items));closeComponentMenu()})};
    componentMenu.querySelector('[data-delete]').onclick=()=>{chart.hidden=true;localStorage.setItem('spc-chart-hidden:'+location.pathname+':'+index,'true');if(selected===index){drawer?.remove();drawer=null;selected=-1}closeComponentMenu()};};
  });installMetricTools()}
  function installMetricTools(){metrics.forEach((metric,index)=>{if(!metric.isConnected||metric.querySelector('[data-shared-metric-menu]'))return;if(localStorage.getItem('spc-page-metric-hidden:'+location.pathname+':'+index)==='true'){metric.hidden=true;return}const trigger=document.createElement('button');trigger.type='button';trigger.className='shared-chart-menu-trigger shared-metric-menu-trigger';trigger.dataset.sharedMetricMenu='';trigger.textContent='⋮';trigger.setAttribute('aria-label','指标卡操作');metric.append(trigger);trigger.onclick=e=>{e.stopPropagation();closeComponentMenu();componentMenu=document.createElement('div');componentMenu.className='shared-chart-action-menu';componentMenu.innerHTML='<button data-config>配置</button><button data-copy>复制　›</button><button data-delete>删除</button>';document.body.append(componentMenu);const r=trigger.getBoundingClientRect();componentMenu.style.left=Math.max(8,Math.min(r.right-152,innerWidth-160))+'px';componentMenu.style.top=Math.min(r.bottom+5,innerHeight-150)+'px';componentMenu.querySelector('[data-config]').onclick=()=>{closeComponentMenu();selectMetric(index)};const snapshot=()=>{const c=metric.cloneNode(true);c.querySelectorAll('[data-shared-metric-menu],.spc-metric-drag,.spc-metric-resize').forEach(n=>n.remove());c.classList.remove('is-editor-selected','metric-card-selected');delete c.dataset.comboComponentId;delete c.dataset.comboSourceId;return {html:c.outerHTML,state:metricStates[index]}};componentMenu.querySelector('[data-copy]').onclick=e=>{e.stopPropagation();window.spcCopyCascade.open(e.currentTarget,()=>{const item=snapshot(),box=document.createElement('div');box.innerHTML=item.html;const clone=box.firstElementChild;clone.dataset.editorCreated='true';metric.after(clone);window.spcRegisterGroupClone(clone,metric);closeComponentMenu();installMetricTools();selectMetric(metrics.indexOf(clone))},file=>{const key='spc-metric-copies:'+file;let items=[];try{items=JSON.parse(localStorage.getItem(key)||'[]')}catch{}items.push(snapshot());localStorage.setItem(key,JSON.stringify(items));closeComponentMenu()})};componentMenu.querySelector('[data-delete]').onclick=()=>{metric.hidden=true;localStorage.setItem('spc-page-metric-hidden:'+location.pathname+':'+index,'true');if(selectedMetric===index){drawer?.remove();drawer=null;selectedMetric=-1}closeComponentMenu()}}})}
  document.addEventListener('click',e=>{if(!e.target.closest('.shared-chart-action-menu,[data-shared-chart-menu],[data-shared-metric-menu]')){closeComponentMenu();document.querySelectorAll('[data-shared-chart-menu]').forEach(b=>b.setAttribute('aria-expanded','false'))}});
  new MutationObserver(installChartTools).observe(document.querySelector('main')||copyHost,{childList:true,subtree:true});
  installChartTools();
  window.spcRadarSourceRows=chart=>{const headers=[...(table?.querySelectorAll('thead th')||[])].map(th=>th.textContent.trim());const records=[...(table?.querySelectorAll('tbody tr')||[])].filter(row=>!row.classList.contains('empty-row')).map(row=>Object.fromEntries(headers.map((name,i)=>[name,row.cells[i]?.textContent.trim()||''])));const index=charts.indexOf(chart);return {records,series:rows[index]||[],colors:palettes[states[index]?.theme||0]?.[1]}};
  window.spcRefreshPageCharts=()=>charts.forEach(el=>window.spcRenderGroupChart(el));
  window.spcRenderGroupChart=el=>{const previous=selected;selected=charts.indexOf(el);if(selected>=0)preview();selected=previous};
  window.spcRegisterGroupClone=(clone,source)=>{if(source.matches('[data-custom-chart]')){const from=charts.indexOf(source),index=charts.push(clone)-1;localStorage.removeItem('spc-chart-hidden:'+location.pathname+':'+index);states.push(structuredClone(states[from]));rows.push(structuredClone(rows[from]));clone.querySelector('[data-shared-chart-menu]')?.remove();clone.querySelectorAll('.shared-layout-drag,.shared-layout-resize').forEach(n=>n.remove());delete clone.dataset.layoutReady;delete clone.dataset.layoutId;clone.addEventListener('click',e=>{if(editing&&!e.target.closest('button,a,input,select'))select(index)},true);installChartTools()}else{const from=metrics.indexOf(source),index=metrics.push(clone)-1;metricStates.push({...metricStates[from]});clone.querySelector('[data-shared-metric-menu]')?.remove();clone.dataset.metricEditorIndex=String(index);installMetricTools();clone.addEventListener('click',e=>{if(editing&&!e.target.closest('button,a,input,select'))selectMetric(index)},true)}};
  window.spcFlushEditorPage=()=>{if(!editing)return;drawer?.querySelector('[data-quality-chart-save]')?.click();charts.forEach((chart,i)=>{if(!chart.isConnected)return;try{states[i].measureSettings=JSON.parse(chart.dataset.measureSettings||'null')}catch{}localStorage.setItem('spc-page-chart:'+location.pathname+':'+i,JSON.stringify(states[i]))});metrics.forEach((metric,i)=>localStorage.setItem('spc-page-metric:'+location.pathname+':'+i,JSON.stringify(metricStates[i])));localStorage.setItem('spc-page-extra-metrics:'+location.pathname,JSON.stringify(metrics.filter(metric=>metric.dataset.editorCreated==='true'&&!metric.dataset.comboSourceId&&metric.dataset.metricCopyIndex===undefined).map(metric=>{const c=metric.cloneNode(true);c.querySelectorAll('.spc-metric-drag,.spc-metric-resize').forEach(n=>n.remove());return c.outerHTML})));localStorage.setItem('spc-page-visual:'+location.pathname,JSON.stringify([...charts,...metrics].map(el=>({id:el.dataset.comboComponentId,style:el.getAttribute('style'),dataset:Object.fromEntries(Object.entries(el.dataset).filter(([name])=>!name.endsWith('Ready')))}))));};
  function finish(){closeComponentMenu();editing=false;document.body.classList.remove('quality-page-editor-open','quality-page-preview');bar?.remove();bar=null;drawer?.remove();drawer=null;charts.forEach(el=>el.classList.remove('is-editor-selected'));metrics.forEach(el=>el.classList.remove('is-editor-selected'));selected=-1;selectedMetric=-1;entry.hidden=false}
  function addComponent(){const existing=q(document,'[data-quality-component-picker]');existing?.remove();const backdrop=document.createElement('div');backdrop.className='proto-backdrop';backdrop.dataset.qualityComponentPicker='';const types=[['metric','指标卡','123'],['bar','柱状图','▥'],['line','折线图','⌁'],['pie','饼图','◔'],['horizontalBar','条形图','▰'],['area','面积图','◢'],['scatter','散点图','⠿'],['radar','雷达图','◇'],['heatmap','热力图','▦']];backdrop.innerHTML=`<section class="proto-modal quality-component-picker" role="dialog" aria-modal="true" aria-label="添加组件"><header class="proto-modal-head"><h3>添加组件</h3><button type="button" class="proto-close" aria-label="关闭">×</button></header><div class="proto-modal-body"><input class="quality-component-search" placeholder="搜索组件"><section class="quality-component-group"><h4>图表</h4><div class="quality-component-options">${types.map(([type,label,icon])=>`<button type="button" class="quality-component-option" data-add-chart="${type}"><span class="quality-component-icon">${icon}</span><span>${label}</span></button>`).join('')}</div></section></div></section>`;document.body.append(backdrop);const close=()=>backdrop.remove();q(backdrop,'.proto-close').onclick=close;backdrop.onclick=event=>{if(event.target===backdrop)close()};q(backdrop,'.quality-component-search').oninput=event=>{const term=event.target.value.trim();backdrop.querySelectorAll('[data-add-chart]').forEach(button=>button.hidden=!!term&&!button.textContent.includes(term))};backdrop.querySelectorAll('[data-add-chart]').forEach(button=>button.onclick=()=>{const tablePanel=document.querySelector('.table-panel,.project-pcb-panel,.component-panel,.records,.alert-stats-panel');if(tablePanel&&tablePanel.parentElement===copyHost.parentElement)tablePanel.before(copyHost);const type=button.dataset.addChart;if(type==='metric'){const metric=document.createElement('div'),index=metrics.length,id='createdMetric'+index;metric.className='metric';metric.dataset.customMetric=id;metric.dataset.metricEditorIndex=String(index);metric.dataset.editorCreated='true';metric.innerHTML='<div class="metric-label">未命名指标</div><div class="metric-value">0</div>';copyHost.append(metric);metrics.push(metric);metricStates.push({title:'未命名指标',indicator:id});metricOptions.push([id,'未命名指标']);metricOriginalValues[id]='0';metric.addEventListener('click',event=>{if(editing&&!event.target.closest('button,a,input,select'))selectMetric(index)},true);close();selectMetric(index);return}const label=typeNames[type]||'热力图',chart=document.createElement('section'),item={title:`未命名${label}`,type,body:'',rows:[],dataset:{dimension:catalog.dimensions[0],measure:catalog.measures[0]}};chart.className=`${initialCharts[0].className} shared-copied-chart`;chart.dataset.customChart='';chart.dataset.chartType=type;chart.dataset.copyConfig=JSON.stringify(item);chart.innerHTML=`<div class="phead"><div class="phead-title"><b>${item.title}</b></div></div><div class="quality-chart-body shared-copy-body"></div>`;copyHost.append(chart);const index=charts.push(chart)-1;states.push({title:item.title,type,theme:0,dimension:catalog.dimensions[0],measure:catalog.measures[0],legend:true,labels:true,axes:true,grid:true,total:true,gradient:false});rows.push([]);copied.push(item);localStorage.setItem(copyKey,JSON.stringify(copied));chart.dataset.measureOptions=JSON.stringify(catalog.measures);chart.addEventListener('click',event=>{if(editing&&!event.target.closest('button,a,input,select'))select(index)},true);close();select(index)})}
  function restoreDefault(){charts.forEach((chart,index)=>{localStorage.removeItem('spc-chart-hidden:'+location.pathname+':'+index);localStorage.removeItem(`spc-page-chart:${location.pathname}:${index}`);q(chart,'.shared-preview')?.remove();if(chart.classList.contains('shared-copied-chart'))chart.remove()});metrics.forEach((metric,index)=>{localStorage.removeItem('spc-page-metric-hidden:'+location.pathname+':'+index);localStorage.removeItem(`spc-page-metric:${location.pathname}:${index}`);const label=q(metric,'.metric-label,label'),value=metricValue(metric);if(label)label.textContent=metricTitle(metric);if(value)value.innerHTML=metricOriginalValues[metric.dataset.customMetric]||value.innerHTML});localStorage.removeItem('spc-page-extra-metrics:'+location.pathname);localStorage.removeItem('spc-page-visual:'+location.pathname);localStorage.removeItem(copyKey);localStorage.removeItem(`spc-layout:${location.pathname}`);location.reload()}
  function start(){if(editing)return;window.spcEditSession?.begin();editing=true;document.body.classList.add('quality-page-editor-open');entry.hidden=true;bar=document.createElement('section');bar.className='quality-editor-bar';bar.innerHTML='<b>编辑分析页面</b><span>　点击图表进行配置</span><div class="quality-editor-bar-actions"><button type="button" data-add>添加组件</button><button type="button" data-reset>恢复默认</button><button type="button" data-preview>页面预览</button><button type="button" class="primary" data-finish>完成编辑</button></div>';const main=q(document,'main');(document.querySelector('.top-actions')||main)?.append(bar);q(bar,'[data-add]').onclick=addComponent;q(bar,'[data-reset]').onclick=restoreDefault;q(bar,'[data-preview]').onclick=()=>{const on=document.body.classList.toggle('quality-page-preview');q(bar,'[data-preview]').textContent=on?'返回编辑':'页面预览';if(on){drawer?.remove();drawer=null}else if(selected>=0)renderDrawer()};q(bar,'[data-finish]').onclick=finish;window.syncEditorHeader?.();select(0)}
  const main=q(document,'main');if(!main)return;
  [...document.querySelectorAll('button')].filter(button=>button.textContent.trim()==='编辑页面'&&!button.hasAttribute('data-quality-page-edit')).forEach(button=>{button.hidden=true;button.style.display='none'});
  let anchor=q(main,page==='project-stats'?'.project-mouth-toolbar':page==='project-detail'?'.detail-breadcrumb':page==='defect-analysis'?'.defect-mouth-toolbar':page==='false-analysis'||page==='defect-analysis-machine'?'.dimension-tabs':'.quality-page-edit-host');
  if(!anchor){anchor=document.createElement('section');anchor.className='quality-page-edit-host';main.prepend(anchor)}
  const entry=document.createElement('button');entry.type='button';entry.className='quality-page-edit-button';entry.dataset.qualityPageEdit='';entry.textContent='编辑页面';entry.onclick=start;anchor.append(entry);
  charts.forEach((el,i)=>{el.dataset.customChart='';el.addEventListener('click',event=>{if(!editing||event.target.closest('button,a,input,select'))return;select(i)},true)});
  metrics.forEach((el,i)=>el.addEventListener('click',event=>{if(!editing||event.target.closest('button,a,input,select'))return;selectMetric(i)},true));
  charts.forEach((el,i)=>{if(localStorage.getItem(`spc-page-chart:${location.pathname}:${i}`)){selected=i;preview()}});selected=-1;
  try{const visuals=JSON.parse(localStorage.getItem('spc-page-visual:'+location.pathname)||'[]');[...charts,...metrics].forEach((el,i)=>{const data=visuals[i];if(data){if(data.style)el.setAttribute('style',data.style);const restored={...data.dataset};delete restored.chartType;delete restored.chartKind;delete restored.dimension;delete restored.runtimeMetric;delete restored.runtimeChart;Object.assign(el.dataset,restored)}})}catch{}
  metrics.forEach((metric,i)=>{if(!localStorage.getItem(`spc-page-metric:${location.pathname}:${i}`))return;const state=metricStates[i],label=q(metric,'.metric-label,label');if(label)label.textContent=state.title;updateConfiguredMetric(metric,state)});
  charts.forEach((chart,i)=>{chart.dataset.chartType=states[i].type;chart.dataset.dimension=states[i].dimension;if(!/^radar/.test(states[i].type))chart.querySelector('[data-radar-preview]')?.remove()});
  window.addEventListener('spc-chart-scope-change',event=>{if(usesDefectRecords(event.detail.chart,event.detail.chart?.dataset.dimension))window.spcRenderGroupChart(event.detail.chart);else if(selected>=0&&charts[selected]===event.detail.chart)preview()});
  charts.filter(chart=>usesDefectRecords(chart,chart.dataset.dimension)&&isDefectDistribution(chart)).forEach(chart=>window.spcRenderGroupChart(chart));
  window.addEventListener('spc-page-mouth-change',()=>queueMicrotask(()=>metrics.forEach((metric,index)=>{
    const state=metricStates[index];
    if (!metric.dataset.passRateIndicator) return;
    const label=q(metric,'.metric-label,label');
    if (label) label.textContent=state.title;
    updateConfiguredMetric(metric,state);
  })));
  document.addEventListener('spc-chart-time-grain-change',event=>{const index=charts.indexOf(event.target);if(index<0)return;rows[index]=rowsOf(charts[index],index);if(selected===index)preview()});
})();
