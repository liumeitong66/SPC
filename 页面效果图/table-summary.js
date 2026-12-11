(() => {
  const table = document.querySelector('[data-project-table],.defect-stat-table,.pcb-table');
  const panel = table?.closest('section.panel');
  const pager = panel?.querySelector('.pager');
  if (!pager) return;
  const isProject = table.matches('[data-project-table]');
  const isDefect = table.matches('.defect-stat-table');
  const isPcb = table.matches('.pcb-table');
  const isProjectPcb = isPcb && document.body.dataset.page === 'project-detail';
  panel.classList.add('spc-summary-panel');
  function update() {
    const header = table.tHead?.rows[0];
    if (!header) return;
    const rows = [...table.tBodies[0].rows].filter(row => !row.hidden && row.cells.length === header.cells.length);
    const foot = table.tFoot || table.createTFoot();
    const row = foot.rows[0] || foot.insertRow();
    const columns = [...header.cells].map((head, index) => {
      const style = getComputedStyle(head);
      return { head, index, hidden: head.hidden || style.display === 'none', left: style.left };
    });
    const mergeLabel = columns[0]?.head.matches('.select-cell') && !columns[1]?.hidden &&
      (isProject && columns[1]?.head.dataset.columnKey === 'index' || isDefect && columns[1]?.head.matches('.defect-pin-index'));
    const labelSpan = isProjectPcb && columns[2]?.head.textContent.trim() === 'PCB ID' ? 3 : mergeLabel ? 2 : 1;
    if (labelSpan > 1) columns.splice(1, labelSpan - 1);
    if (row.cells.length !== columns.length) {
      row.replaceChildren(...columns.map(() => document.createElement('td')));
    }
    columns.forEach(({ head, index, hidden, left }, i) => {
      const cell = row.cells[i];
      if (cell.hidden !== hidden) cell.hidden = hidden;
      if (isProject || isProjectPcb || isDefect) {
        const span = i === 0 ? labelSpan : 1;
        if (cell.colSpan !== span) cell.colSpan = span;
      }
      if (isProject) {
        const template = head.dataset.columnKey === 'projectName';
        cell.classList.toggle('num', head.classList.contains('num'));
        cell.classList.toggle('summary-template', template);
        const stickyLeft = i === 0 || template ? left : '';
        if (cell.style.getPropertyValue('--summary-sticky-left') !== stickyLeft) {
          cell.style.setProperty('--summary-sticky-left', stickyLeft);
        }
      }
      if (isDefect) cell.classList.toggle('defect-pin-template',head.matches('.defect-pin-template'));
      const label = head.textContent.trim();
      const values = rows.map(r => r.cells[index].textContent.trim().replace(/,/g,''));
      let text = i === 0 ? '统计' : isProject && head.dataset.columnKey === 'projectName' ? '-' : '—';
      if (i > 0 && /(?:数|总计|总量)(?:\s|$)|NG板卡/.test(label) && values.length && values.every(v => /^\d+$/.test(v))) {
        text = values.reduce((sum,v) => sum + Number(v),0).toLocaleString();
      }
      const indicators = window.spcQualityIndicators;
      const metricKey = head.dataset.columnKey || indicators?.keyFor(label);
      if (isProject && indicators?.ratios[metricKey] && rows.length) {
        const totals = key => {
          if (key === 'componentMachineNg') return totals('componentNg')+totals('componentFalse')-totals('componentMiss');
          const column = header.querySelector('[data-column-key="'+key+'"]')?.cellIndex;
          return rows.reduce((sum,item)=>sum+Number(item.cells[column]?.textContent.replace(/,/g,'')||0),0);
        };
        const value = indicators.ratio(metricKey,totals);
        text = metricKey.endsWith('Dppm') ? Math.round(value).toLocaleString('zh-CN') : value.toFixed(2)+'%';
      }
      if (isPcb && (/^(一次复判|最终复判)$/.test(label) || (/判定|判结果/.test(label) && !/人员/.test(label)))) {
        const ok = values.filter(value => value === 'OK').length;
        const ng = values.filter(value => value === 'NG').length;
        if (ok || ng) text = 'OK '+ok+' / NG '+ng;
      }
      if (cell.textContent !== text) cell.textContent = text;
    });
  }
  new MutationObserver(update).observe(table,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','style']});
  update();
  if (!isProject) return;
  table.addEventListener('pointerdown', event => {
    const header = event.target.closest('th[data-column-key]');
    if (!header || event.button !== 0 || event.clientX < header.getBoundingClientRect().right-8) return;
    const col = [...table.querySelectorAll('col')].find(item => item.dataset.columnKey === header.dataset.columnKey);
    if (!col) return;
    event.preventDefault();
    const start = event.clientX, width = header.offsetWidth;
    const visible = [...table.querySelectorAll('col')].filter(item => !item.hidden && getComputedStyle(item).display !== 'none');
    visible.forEach(item => {if(item.getBoundingClientRect().width) item.style.setProperty('width',item.getBoundingClientRect().width+'px','important');});
    const move = e => {
      col.style.setProperty('width',Math.max(64,width+e.clientX-start)+'px','important');
      table.style.width = visible.reduce((sum,item)=>sum+(parseFloat(item.style.width)||44),0)+'px';
    };
    const end = () => {window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);};
    window.addEventListener('pointermove',move);
    window.addEventListener('pointerup',end);
    window.addEventListener('pointercancel',end);
  });
  table.addEventListener('pointermove',event=>{
    const cell=event.target.closest('th[data-column-key]');
    if(cell)cell.style.cursor=event.clientX>=cell.getBoundingClientRect().right-8?'col-resize':'';
  });
})();
