(() => {
  const table = document.querySelector('.pcb-table');
  const exportButton = document.querySelector('[data-project-export]');
  const deviceView = document.body.hasAttribute('data-device-inspection');
  const excluded = deviceView ? ['设备SN', '设备名称', '设备位置', '最终复判', '最终复判操作员'] : [];
  const labels = [...window.SPCBoardExportFields.labels];
  labels.splice(6, 0, '整板SN', '拼板SN', '器件SN');
  const resultColumn = '检测结果';
  const resultIndex = labels.indexOf('最终复判操作员') + 1;
  labels.splice(resultIndex, 0, resultColumn);
  const indicators = window.spcQualityIndicators;
  const defaults = ['PCB ID','条码号', ...(deviceView ? ['模板名称'] : []),'设备SN','设备名称','设备位置','机器判定','一次复判','一次复判操作员','最终复判','最终复判操作员','检测开始时间'];
  defaults.push(resultColumn);
  for (const label of excluded) {
    labels.splice(labels.indexOf(label), 1);
    const index = defaults.indexOf(label);
    if (index !== -1) defaults.splice(index, 1);
  }
  let selected = new Set(defaults), rows = [], name = '', detailUrl;
  const esc = value => String(value ?? '—').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const width = label => label === 'PCB ID' || label === '条码号' ? 230 : label.includes('时间') ? 180 : 160;
  const judgment = { '良好': 'OK', '直通': 'OK', '误报': 'OK', '不良': 'NG', '漏报': 'NG' };
  function detectionResult(row) {
    const final = row.second === '—' ? row.review : row.second;
    if (judgment[row.algorithm] === 'NG') return judgment[final] === 'OK' ? '误报' : '不良';
    if (judgment[final] === 'NG') return '漏报';
    return final === '直通' ? '直通' : '良好';
  }
  function render() {
    const fields = labels.filter(label => selected.has(label));
    table.style.width = (192 + fields.reduce((sum, label) => sum + width(label), 0)) + 'px';
    table.innerHTML = '<colgroup><col style="width:52px"><col style="width:60px">'+fields.map(label=>`<col style="width:${width(label)}px">`).join('')+'<col style="width:80px"></colgroup><thead><tr><th><input type="checkbox" aria-label="全选"></th><th>序号</th>'+fields.map(label=>`<th>${label}</th>`).join('')+'<th>操作</th></tr></thead><tbody data-project-pcb-rows>'+rows.map((row,index)=>{
      const values = {...window.SPCBoardExportFields.records[row.id], 'PCB ID':row.id,'条码号':row.barcode,'模板名称':row.templateName || name,'设备SN':row.sn,'设备名称':row.device,'设备位置':row.area,'机器判定':row.algorithm,'一次复判':row.review,'一次复判操作员':row.reviewer,'最终复判':row.second,'最终复判操作员':row.secondReviewer,'检测开始时间':row.time,'检测时长（s）':row.duration,'器件总数':row.total};
      const total = row.total;
      const ng = total - row.ok;
      const falseCount = judgment[row.algorithm] === 'NG' ? Math.max(1, Math.round(ng * .18)) : 0;
      const miss = detectionResult(row) === '漏报' ? Math.max(1, Math.round(ng * .08)) : 0;
      const stats = indicators.format({
        componentTotal:total, componentOk:row.ok, componentNg:ng, componentFalse:falseCount, componentMiss:miss,
        componentPass:Math.max(0,row.ok-falseCount), componentSpecialNg:Math.round(ng*.08),
        componentSpecialFalse:Math.round(falseCount*.2), componentSpecialMiss:Math.round(miss*.2)
      });
      for (const {key,label} of indicators.component) values[label] = stats[key];
      values['机器判定器件NG数'] = ng + falseCount - miss;
      values['实际器件NG数'] = ng;
      return `<tr><td><input type="checkbox" aria-label="选择 ${esc(row.id)}"></td><td>${index+1}</td>`+fields.map(label=>{
        const status=['机器判定','一次复判','最终复判'].includes(label);
        const result = label === resultColumn ? detectionResult(row) : status ? judgment[values[label] === '—' ? row.review : values[label]] : values[label];
        const value = esc(result);
        const cls = result === 'OK' ? 'good' : 'bad';
        return `<td title="${value}">${label==='PCB ID'?`<a href="#" class="detail-link" data-pcb-view>${value}</a>`:status?`<span class="status ${cls}">${value}</span>`:value}</td>`;
      }).join('')+`<td><a class="detail-link" href="${esc(detailUrl(row))}">详情</a></td></tr>`;
    }).join('')+'</tbody>';
    if(!rows.length) table.tBodies[0].innerHTML=`<tr class="pcb-empty-row"><td colspan="${fields.length+3}">暂无符合条件的 PCB</td></tr>`;
    exportButton.disabled = true;
    table.querySelector('thead input').disabled = rows.length === 0;
  }
  table.addEventListener('change', event => {
    if (!event.target.matches('input[type="checkbox"]')) return;
    const selectAll = table.querySelector('thead input[type="checkbox"]');
    const checkboxes = [...table.querySelectorAll('tbody input[type="checkbox"]')];
    if (event.target === selectAll) {
      checkboxes.forEach(input => { input.checked = selectAll.checked; });
    }
    const selectedCount = checkboxes.filter(input => input.checked).length;
    selectAll.checked = selectedCount > 0 && selectedCount === checkboxes.length;
    selectAll.indeterminate = selectedCount > 0 && selectedCount < checkboxes.length;
    exportButton.disabled = selectedCount === 0;
  });
  table.addEventListener('click',event=>{const link=event.target.closest('[data-pcb-view]');if(link){event.preventDefault();window.SPCPrototype.toast('将打开 PCB“'+link.textContent+'”的整板视图（当前为演示，不执行实际跳转）','info');}});
  document.querySelector('[data-pcb-columns]').addEventListener('click',event=>{
    event.stopPropagation();
    const defectStart = labels.indexOf('缺件');
    const judgmentStart = labels.indexOf('机器判定');
    const componentStart = labels.indexOf(resultColumn) + 1;
    const groups={'基础信息':labels.slice(0,judgmentStart),'判定与复判':labels.slice(judgmentStart,componentStart),'器件统计':labels.slice(componentStart,defectStart),'缺陷类型统计':labels.slice(defectStart)};
    const modal=window.SPCPrototype.openModal('显示列',`<div class="proto-column-toolbar"><span class="proto-column-note">已选择 <b data-column-count>${selected.size}</b> / ${labels.length} 列</span><div class="proto-column-actions"><button data-column-action="all">全选</button><button data-column-action="none">取消全选</button><button data-column-action="default">恢复默认</button></div></div><div class="proto-column-groups">${Object.entries(groups).map(([group,fields])=>`<section class="proto-column-group"><h4>${group}</h4><div class="proto-column-grid">${fields.map(label=>`<label class="proto-column-option"><input type="checkbox" value="${label}" ${selected.has(label)?'checked':''} ${label==='PCB ID'?'disabled':''}><span>${label}${label==='PCB ID'?'（必选）':''}</span></label>`).join('')}</div></section>`).join('')}</div>`,'应用列设置',root=>{selected=new Set(['PCB ID',...Array.from(root.querySelectorAll('.proto-column-option input:checked'),input=>input.value)]);render();});
    modal.querySelector('.proto-modal').classList.add('proto-column-modal');
    const inputs=[...modal.querySelectorAll('.proto-column-option input')];
    const count=()=>modal.querySelector('[data-column-count]').textContent=inputs.filter(input=>input.checked).length;
    inputs.forEach(input=>input.onchange=count);
    modal.querySelectorAll('[data-column-action]').forEach(button=>button.onclick=()=>{inputs.forEach(input=>input.checked=input.disabled||button.dataset.columnAction==='all'||button.dataset.columnAction==='default'&&defaults.includes(input.value));count();});
  });
  window.ProjectPCBTable={detectionResult,render(data,project,url){rows=data;name=project;detailUrl=url;render();}};
})();
