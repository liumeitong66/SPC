(() => {
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const normalize = value => String(value ?? '').trim().toLowerCase();
  const asset = 'demo-insp_rgb.jpg';
  const demo = new Map([
    ['3267504J2G_A面',['炉后','普通','119 × 164','2026-08-04 14:32:18','2026-07-22 10:00:00']],
    ['1-A',['炉前','普通','101 × 120','2026-08-03 11:24:05','2026-07-20 09:18:00']],
    ['329134S_P129',['772','普通','129 × 196','2026-08-02 16:38:43','2026-07-18 15:24:00']],
    ['155042F_P9',['炉后','暂存','131 × 199','2026-08-01 09:15:20','2026-07-14 11:35:00']]
  ]);
  const columns = [['name','模板名称'],['preview','预览'],['size','尺寸（宽 × 高）'],['updated','更新时间'],['created','创建时间']];
  const selectedFields = new WeakMap();
  const historyKey = 'spc-template-search-history';
  const sampleSearches = [...demo.keys(),'3267504'];
  function readHistory() {
    try {
      const saved = JSON.parse(localStorage.getItem(historyKey) || '[]');
      if (Array.isArray(saved)) return [...new Set([...saved.filter(term => typeof term==='string' && term),...sampleSearches])].slice(0,5);
    } catch {}
    return sampleSearches;
  }

  function read(field) {
    const input = field?.querySelector('input[data-template-value]');
    if (input) return input.value.split('、').filter(Boolean);
    return selectedFields.get(field) || [];
  }

  function matches(selection, value) {
    const names = Array.isArray(selection) ? selection : String(selection || '').split('、').filter(Boolean);
    return !names.length || names.some(name => normalize(name) === normalize(value));
  }

  function setSelection(field, names) {
    selectedFields.set(field, names);
    const input = field.querySelector('input[data-template-value]');
    if (input) {
      input.value = names.join('、');
      input.dispatchEvent(new Event('change',{bubbles:true}));
    }
    renderTrigger(field, names);
  }

  function renderTrigger(field, names = read(field)) {
    const button = field.querySelector('[data-template-picker]');
    const text = names.length === 1 ? names[0] : names.length ? '已选 ' + names.length + ' 个模板' : '请选择模板';
    const label = button.querySelector('span');
    if (label.textContent !== text) label.textContent = text;
    button.title = names.join('、') || text;
    button.setAttribute('aria-label','模板名称，' + text);
  }

  function availableNames(field) {
    const names = new Set(read(field));
    const add = name => { if (name?.trim() && name.trim() !== '—') names.add(name.trim()); };
    const panel = field.closest('.panel,.records,.table-panel');
    for (const table of (panel?.querySelector('table') ? panel : document).querySelectorAll('table')) {
      const index = [...(table.tHead?.rows[0]?.cells || [])].findIndex(cell => cell.textContent.trim() === '模板名称');
      if (index >= 0) for (const row of table.tBodies[0]?.rows || []) {
        if (row.cells.length === table.tHead.rows[0].cells.length) add(row.cells[index]?.textContent);
      }
    }
    for (const name of window.spcComponentTemplateNames || []) add(name);
    for (const option of field.querySelectorAll('datalist option')) add(option.value);
    for (const project of window.spcComboSamples?.projects || []) add(project.name);
    for (const name of demo.keys()) add(name);
    return [...names].map(name => {
      const [mode,status,size,updated,created] = demo.get(name) || [];
      return {name,mode,status,size,updated,created};
    });
  }

  function makeDialog(className, label) {
    const dialog = document.createElement('dialog');
    dialog.className = 'spc-template-dialog ' + className;
    dialog.setAttribute('aria-label',label);
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener('close',() => dialog.remove(),{once:true});
    document.body.append(dialog);
    return dialog;
  }

  function preview(names, current, {browse = true} = {}) {
    const dialog = makeDialog('spc-template-viewer' + (browse ? '' : ' spc-template-viewer-single'),'模板图片预览');
    dialog.innerHTML = '<header><h2></h2><div class="spc-template-actions">'
      + [['left','↺','逆时针旋转'],['right','↻','顺时针旋转'],['out','−','缩小'],['in','＋','放大'],['close','×','关闭']]
        .map(([key,icon,label]) => '<button type="button" data-view-action="'+key+'" aria-label="'+label+'" title="'+label+'">'+icon+'</button>').join('')
      + '</div></header><div class="spc-template-stage"><div class="spc-template-imagebox"><img alt=""></div>'
      + (browse ? '<button type="button" data-view-action="previous" aria-label="上一张">‹</button><button type="button" data-view-action="next" aria-label="下一张">›</button>' : '')
      + '</div><footer><span>演示整板图</span><span aria-live="polite"></span></footer>';
    const image = dialog.querySelector('img');
    const action = key => dialog.querySelector('[data-view-action="'+key+'"]');
    let index = Math.max(0,names.indexOf(current)), zoom = 1, angle = 0;
    image.src = asset;
    function render() {
      image.alt = names[index] + '的整板预览示意';
      image.style.transform = 'rotate('+angle+'deg) scale('+zoom+')';
      image.classList.toggle('is-vertical',Math.abs(angle % 180) === 90);
      dialog.querySelector('h2').textContent = names[index];
      dialog.querySelector('footer span:last-child').textContent = (browse ? (index + 1) + ' / ' + names.length + ' · ' : '') + Math.round(zoom * 100) + '%';
      if (browse) {
        action('previous').disabled = index === 0;
        action('next').disabled = index === names.length - 1;
      }
      action('out').disabled = zoom <= .5;
      action('in').disabled = zoom >= 3;
    }
    function run(key) {
      if (key === 'close') return dialog.close();
      if (action(key).disabled) return;
      if (key === 'previous' || key === 'next') {
        index += key === 'next' ? 1 : -1;
        zoom = 1;
        angle = 0;
      } else if (key === 'left' || key === 'right') {
        angle += key === 'right' ? 90 : -90;
      } else {
        zoom += key === 'in' ? .25 : -.25;
      }
      render();
    }
    dialog.addEventListener('click',event => {
      const button = event.target.closest('[data-view-action]');
      if (button) run(button.dataset.viewAction);
    });
    if (browse) dialog.addEventListener('keydown',event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      run(event.key === 'ArrowLeft' ? 'previous' : 'next');
    });
    render();
    dialog.showModal();
    action('close').focus();
  }

  function openPicker(field) {
    const dialog = makeDialog('spc-template-picker','选择模板');
    const templates = availableNames(field);
    const selected = new Set(read(field));
    dialog.innerHTML = `<header><h2>选择模板</h2><button type="button" data-picker-action="close" aria-label="关闭">×</button></header>
      <form class="spc-template-query">
        <div class="spc-template-name">
          <label for="spc-template-search-name">模板名称</label><input id="spc-template-search-name" name="name" type="search" placeholder="搜索模板名称" autocomplete="off" aria-controls="spc-template-search-history">
          <div id="spc-template-search-history" class="spc-template-history" aria-label="最近查询" hidden><span>最近查询</span><div data-search-history-items></div></div>
        </div>
        <label>模式<select name="mode"><option value="">全部模式</option><option>炉前</option><option>炉后</option><option>772</option></select></label>
        <label>状态<select name="status"><option value="">全部</option><option>普通</option><option>暂存</option></select></label>
        <label class="spc-template-sort">排序<select name="sort"><option value="updated-desc" selected>按更新时间降序</option><option value="created-desc">按创建时间降序</option><option value="created-asc">按创建时间升序</option><option value="name-desc">按名称降序</option><option value="name-asc">按名称升序</option></select></label>
        <fieldset><legend>更新时间</legend><div class="spc-template-date-range"><input type="date" name="updatedFrom" aria-label="更新时间开始"><span>至</span><input type="date" name="updatedTo" aria-label="更新时间结束"></div></fieldset>
        <fieldset><legend>创建时间</legend><div class="spc-template-date-range"><input type="date" name="createdFrom" aria-label="创建时间开始"><span>至</span><input type="date" name="createdTo" aria-label="创建时间结束"></div></fieldset>
        <div class="spc-template-actions"><button type="reset">重置</button><button type="submit" class="spc-template-primary">搜索</button></div>
      </form>
      <div class="spc-template-table-wrap"><table><thead></thead><tbody></tbody></table></div>
      <div class="spc-template-pagination"><span data-template-count aria-live="polite"></span><nav aria-label="模板分页" class="spc-template-actions"><button type="button" data-picker-action="previous" aria-label="上一页">‹</button><span class="spc-template-page-numbers" data-picker-pages></span><button type="button" data-picker-action="next" aria-label="下一页">›</button><select aria-label="每页条数" data-picker-size><option value="5">5 条/页</option><option value="10">10 条/页</option><option value="20">20 条/页</option></select></nav></div>
      <footer><div class="spc-template-actions"><button type="button" data-picker-action="close">取消</button><button type="button" class="spc-template-primary" data-picker-action="confirm">确认</button></div></footer>`;
    const form = dialog.querySelector('form');
    const find = selector => dialog.querySelector(selector);
    const nameInput = form.elements.name;
    const historyBox = find('.spc-template-history');
    const nameField = nameInput.closest('.spc-template-name');
    for (const select of dialog.querySelectorAll('select')) select.dataset.nativeSelect = '';
    function showHistory() {
      find('[data-search-history-items]').innerHTML = readHistory().map(term =>
        '<button type="button" data-history-term="'+escape(term)+'">'+escape(term)+'</button>').join('');
      historyBox.hidden = false;
    }
    nameInput.addEventListener('click',showHistory);
    nameField.addEventListener('focusout',event => { if (!nameField.contains(event.relatedTarget)) historyBox.hidden=true; });
    nameField.addEventListener('keydown',event => {
      if (event.key==='Escape' && !historyBox.hidden) {
        event.preventDefault();
        historyBox.hidden=true;
        nameInput.focus();
      } else if (event.key==='ArrowDown' && event.target===nameInput) {
        event.preventDefault();
        showHistory();
        historyBox.querySelector('button')?.focus();
      }
    });
    historyBox.addEventListener('click',event => {
      const button = event.target.closest('[data-history-term]');
      if (!button) return;
      nameInput.value = button.dataset.historyTerm;
      form.requestSubmit();
      nameInput.focus();
    });
    for (const range of form.querySelectorAll('.spc-template-date-range')) {
      const [start,end] = range.querySelectorAll('input');
      const sync = () => { start.max=end.value; end.min=start.value; };
      range.addEventListener('input',sync);
      form.addEventListener('reset',() => queueMicrotask(sync));
    }
    let page = 1, filtered = [];
    function render() {
      const size = Number(find('[data-picker-size]').value);
      const pageCount = Math.max(1,Math.ceil(filtered.length / size));
      page = Math.min(page, pageCount);
      const current = filtered.slice((page - 1) * size, page * size);
      find('thead').innerHTML = '<tr><th><input type="checkbox" data-picker-all aria-label="全选当前页" '+(current.length?'':'disabled')+'></th>'
        + columns.map(([,title])=>'<th>'+title+'</th>').join('') + '</tr>';
      find('tbody').innerHTML = current.map((row,index) => '<tr><td><input type="checkbox" data-picker-row="'+index+'" aria-label="选择 '+escape(row.name)+'" '
        + (selected.has(row.name)?'checked':'') + '></td>' + columns.map(([key]) => '<td>' + (key === 'preview'
          ? '<button type="button" class="spc-template-thumb" data-template-image="'+escape(row.name)+'" aria-label="预览 '+escape(row.name)+'"><img src="'+asset+'" alt="" loading="lazy"></button>'
          : escape(row[key] || '—')) + '</td>').join('') + '</tr>').join('')
        || '<tr><td class="spc-template-empty" colspan="'+(columns.length+1)+'">暂无匹配模板</td></tr>';
      find('[data-template-count]').textContent = '共 ' + filtered.length + ' 个模板';
      const shownPages = [...new Set([1,2,3,page,pageCount])].filter(number => number <= pageCount).sort((a,b) => a-b);
      find('[data-picker-pages]').innerHTML = shownPages.map((number,index) => {
        const gap = index > 0 && number - shownPages[index - 1] > 1;
        const current = number === page ? ' aria-current="page"' : '';
        return (gap ? '<span class="spc-template-page-gap" aria-hidden="true">…</span>' : '')
          + '<button type="button" data-picker-page="'+number+'" aria-label="第 '+number+' 页"'+current+'>'+number+'</button>';
      }).join('');
      find('[data-picker-action="previous"]').disabled = page === 1;
      find('[data-picker-action="next"]').disabled = page === pageCount;
      const checks = current.filter(row => selected.has(row.name)).length;
      find('[data-picker-all]').checked = Boolean(checks && checks === current.length);
      find('[data-picker-all]').indeterminate = checks > 0 && checks < current.length;
    }
    function search() {
      const values = Object.fromEntries(new FormData(form));
      const within = (date,from,to) => (!from && !to) || (date && (!from || date.slice(0,10) >= from) && (!to || date.slice(0,10) <= to));
      filtered = templates.filter(row => normalize(row.name).includes(normalize(values.name))
        && (!values.mode || row.mode === values.mode) && (!values.status || row.status === values.status)
        && within(row.updated,values.updatedFrom,values.updatedTo) && within(row.created,values.createdFrom,values.createdTo));
      const [field,direction] = values.sort.split('-');
      const byName = (a,b) => a.name.localeCompare(b.name,'zh-CN',{numeric:true});
      const sign = direction==='asc' ? 1 : -1;
      filtered.sort((a,b) => {
        if (field==='name') return byName(a,b)*sign;
        if (!a[field] || !b[field]) return Number(Boolean(b[field]))-Number(Boolean(a[field])) || byName(a,b);
        return a[field].localeCompare(b[field])*sign || byName(a,b);
      });
      page = 1;
      render();
    }
    form.addEventListener('submit',event => {
      event.preventDefault();
      const term = nameInput.value.trim();
      if (term) {
        const history = [term,...readHistory().filter(item => normalize(item)!==normalize(term))].slice(0,5);
        try { localStorage.setItem(historyKey,JSON.stringify(history)); } catch {}
      }
      historyBox.hidden=true;
      search();
    });
    form.addEventListener('reset',() => queueMicrotask(search));
    dialog.addEventListener('change',event => {
      const target = event.target;
      const size = Number(find('[data-picker-size]').value);
      const current = filtered.slice((page - 1) * size, page * size);
      const {pickerRow} = target.dataset;
      if (target.matches('[data-picker-size]')) page = 1;
      else if (pickerRow !== undefined || target.matches('[data-picker-all]')) {
        for (const row of pickerRow === undefined ? current : [current[Number(pickerRow)]]) {
          target.checked ? selected.add(row.name) : selected.delete(row.name);
        }
      } else return;
      render();
      if (pickerRow !== undefined) find('[data-picker-row="'+pickerRow+'"]').focus();
      if (target.matches('[data-picker-all]')) find('[data-picker-all]').focus();
    });
    dialog.addEventListener('click',event => {
      const control = event.target.closest('[data-picker-action],[data-picker-page],[data-template-image]');
      if (!control) return;
      const {pickerAction,pickerPage,templateImage} = control.dataset;
      if (templateImage) return preview(filtered.map(row => row.name),templateImage);
      if (pickerAction === 'close') return dialog.close();
      if (pickerAction === 'confirm') {
        setSelection(field,[...selected]);
        dialog.close();
        return;
      }
      if (pickerPage) page = Number(pickerPage);
      else page += pickerAction === 'next' ? 1 : -1;
      render();
      if (pickerPage || control.disabled) find('[data-picker-page="'+page+'"]').focus();
    });
    search();
    dialog.showModal();
    form.elements.name.focus();
  }

  const fields = '.field,.stats-filter-field';
  function syncFields() {
    document.querySelectorAll(fields).forEach(field => {
      const label = field.querySelector('label');
      const input = field.querySelector('input[data-template-value],input[placeholder*="模板名称"]');
      const isTemplate = label?.textContent.trim() === '模板名称' && !!field.closest('section,form,.filters');
      const existing = field.querySelector('[data-template-picker]');
      if (existing) {
        existing.hidden = !isTemplate;
        if (input) input.hidden = isTemplate;
        if (isTemplate) renderTrigger(field);
        return;
      }
      if (!isTemplate || (!input && !field.querySelector('.control'))) return;
      const control = field.querySelector('.control');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'spc-template-trigger' + (control ? ' control' : '');
      button.dataset.templatePicker = '';
      button.setAttribute('aria-haspopup','dialog');
      button.innerHTML = '<span></span><i aria-hidden="true"></i>';
      if (input) {
        input.dataset.templateValue = '';
        input.hidden = true;
      }
      if (control) {
        control.hidden = true;
        control.after(button);
      } else input.after(button);
      button.addEventListener('click',event => { event.stopPropagation(); openPicker(field); });
      renderTrigger(field);
    });
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-template-preview]');
    if (!button) return;
    const table = button.closest('table');
    const current = button.dataset.templatePreview || document.querySelector('[data-project-name]')?.textContent.trim();
    if (!current) return;
    const names = table ? [...table.querySelectorAll('tbody [data-template-preview]')]
      .filter(item => !item.closest('tr').hidden && getComputedStyle(item.closest('tr')).display !== 'none')
      .map(item => item.dataset.templatePreview) : [current];
    preview(names.length ? names : [current],current,{browse:Boolean(table)});
  });
  document.addEventListener('click',event => {
    const button = event.target.closest('button');
    if (button?.textContent.trim() !== '重置') return;
    const form = button.closest('section,form');
    form?.querySelectorAll('[data-template-picker]').forEach(trigger => {
      if (!trigger.hidden) setSelection(trigger.closest(fields),[]);
    });
  },true);
  let pending = false;
  new MutationObserver(() => {
    if (pending) return;
    pending = true;
    queueMicrotask(() => { pending = false; syncFields(); });
  }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['placeholder']});
  syncFields();
  window.spcTemplatePicker = {read,matches};
})();
