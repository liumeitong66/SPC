(() => {
  const project = decodeURIComponent(location.pathname).endsWith('01-项目统计首页.html');
  const projectDetail = document.body.dataset.page === 'project-detail';
  const component = Boolean(document.querySelector('[data-component-export]'));
  const triggerSelector = project ? '.table-tools .select-export' : projectDetail ? '[data-project-export]' :
    component ? '[data-component-export]' : '[data-board-export]';
  const reportName = project ? '项目统计.csv' : projectDetail ? '项目检测PCB.csv' : '单板查询.csv';
  const dialog = document.createElement('dialog');
  dialog.className = 'selected-export-dialog';
  dialog.innerHTML = `<form method="dialog">
    <header><strong>选择导出内容</strong><button class="btn" value="cancel" aria-label="关闭">×</button></header>
    <nav aria-label="导出类型"><button type="button" data-mode="report">导出报表</button>
    ${component ? '<button type="button" data-mode="root"></button><button type="button" data-mode="leaf"></button>' :
      '<button type="button" data-mode="images">导出图</button>'}
    ${project ? '<button type="button" data-mode="data">数据导出</button>' : ''}</nav>
    <section data-component-options hidden>
      <label><input type="checkbox" name="componentImage"> 包含器件图</label>
    </section>
    <section data-image-options hidden>
      <label><input type="checkbox" name="image" value="board"> 整板大图（缩略图）</label>
      <label><input type="checkbox" name="image" value="ok"> OK小图（不含误报）</label>
      <label><input type="checkbox" name="image" value="ng"> NG小图（不含误报）</label>
      <label><input type="checkbox" name="image" value="false"> 误报小图</label>
      <p>图片均为压缩后的 JPG 格式</p>
      <label><input type="checkbox" name="skip"> 跳过全OK且无误报的检测结果</label>
    </section>
    ${project ? `<section class="selected-data-options" data-data-options hidden>
      <label class="selected-export-field"><span>模板导出选项</span><select name="templateMode"><option value="include">导出模板</option><option value="skip">跳过模板</option></select></label>
      <fieldset><legend>检测结果导出选项</legend>
        <label><input type="checkbox" name="dataImage" value="board" checked> 整板大图（缩略图）</label>
        <label><input type="checkbox" name="dataImage" value="false" checked> 误报小图</label>
        <label><input type="checkbox" name="dataImage" value="ng" checked> NG小图（不含误报）</label>
        <label><input type="checkbox" name="dataImage" value="ok"> OK小图（不含误报）</label>
      </fieldset>
      <label><input type="checkbox" name="dataSkip" checked> 跳过全OK且无误报的检测结果</label>
    </section>` : ''}
    <div class="selected-export-path">
      <label for="selected-export-path">导出路径</label>
      <div><input id="selected-export-path" placeholder="请选择文件夹或填写计划导出路径"><button type="button" class="btn" data-folder>选择文件夹</button></div>
      <small data-download-hint hidden>所选路径在本次页面会话中保留。未选择文件夹时使用浏览器下载。</small>
    </div>
    <p data-feedback role="status"></p>
    <footer><button class="btn" value="cancel">取消</button><button type="button" class="btn primary" data-confirm-export>导出</button></footer>
  </form>`;
  document.body.append(dialog);
  const find = selector => dialog.querySelector(selector);
  const pathInput = find('#selected-export-path');
  const imageOptions = find('[data-image-options]');
  const images = [...imageOptions.querySelectorAll('[name=image]')];
  const dataOptions = find('[data-data-options]');
  const componentOptions = find('[data-component-options]');
  const includedImages = find('[name=componentImage]');
  const feedback = find('[data-feedback]');
  const confirmButton = find('[data-confirm-export]');
  const tabs = [...dialog.querySelectorAll('[data-mode]')];
  const paths = {};
  const folders = {};
  const imagePreferences = {};
  let mode = 'report';
  let table;
  let exporting = false;
  const currentRows = () => [...table.tBodies[0].rows].filter(row =>
    !row.hidden && getComputedStyle(row).display !== 'none' && row.querySelector('input[type=checkbox]:checked'));
  function componentSelection() {
    const selection=window.spcComponentExportSelection();
    if (mode==='root') return {label:selection.rootLabel, data:selection.roots, headers:[selection.rootLabel,'数量']};
    if (mode==='leaf') return {label:selection.leafLabel, data:selection.leaves, headers:[selection.rootLabel,selection.leafLabel,'数量']};
    return {label:'器件明细', data:currentRows()};
  }
  function selectionIssue() {
    if (!component && currentRows().length) return '';
    if (!component) return '暂未选择待导出的记录，请先在页面中勾选。';
    const {label,data}=componentSelection();
    return data.length ? '' : '暂未选择待导出的'+label+'，请先在页面中勾选。';
  }
  function selectMode(next) {
    paths[mode] = pathInput.value;
    imagePreferences[mode] = includedImages.checked;
    mode = next;
    pathInput.value = paths[mode] || '';
    includedImages.checked = Boolean(imagePreferences[mode]);
    imageOptions.hidden = mode !== 'images';
    if(dataOptions) dataOptions.hidden = mode !== 'data';
    componentOptions.hidden = !component;
    find('[data-download-hint]').hidden = !(component || mode==='data');
    feedback.textContent = '';
    tabs.forEach(tab => tab.setAttribute('aria-pressed',String(tab.dataset.mode===mode)));
  }
  tabs.forEach(tab => tab.onclick = () => {
    if (exporting) return;
    selectMode(tab.dataset.mode);
    feedback.textContent = selectionIssue();
  });
  pathInput.oninput = () => { delete folders[mode]; };
  find('[data-folder]').onclick = async () => {
    const destinationMode = mode;
    if (!window.showDirectoryPicker) {
      feedback.textContent = '当前浏览器无法选择文件夹，可使用浏览器下载。';
      return;
    }
    try {
      const folder = await window.showDirectoryPicker({mode:'readwrite'});
      folders[destinationMode] = folder;
      paths[destinationMode] = folder.name;
      if (mode === destinationMode) pathInput.value = folder.name;
      feedback.textContent = '';
    } catch (error) {
      if (error.name !== 'AbortError') feedback.textContent = '无法访问该文件夹，可重新选择或使用浏览器下载。';
    }
  };
  function reportValues(rows) {
    const headers = [...table.tHead.rows[0].cells];
    const columns = headers.map((cell,index) => ({cell,index})).filter(({cell,index}) =>
      index > 0 && !/^(操作|预览|RGB图|白图)$/.test(cell.textContent.trim()) && getComputedStyle(cell).display !== 'none'
    ).map(({index}) => index);
    return [table.tHead.rows[0],...rows].map(row => columns.map(index => row.cells[index]?.textContent || ''));
  }
  function report(rows) {
    const quote = value => '"' + value.trim().replaceAll('"','""') + '"';
    const lines=reportValues(rows).map(values=>values.map(quote).join(',')).join('\r\n');
    return {filename:reportName,blob:new Blob(['\ufeff',lines],{type:'text/csv;charset=utf-8'})};
  }
  async function saveExport({filename,blob}) {
    if (folders[mode]) {
      const file = await folders[mode].getFileHandle(filename,{create:true});
      const writer = await file.createWritable();
      await writer.write(blob);
      await writer.close();
      dialog.close();
    } else {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href=url;
      link.download=filename;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      feedback.textContent='已发起浏览器下载，保存位置由浏览器决定。';
    }
  }
  confirmButton.onclick = async () => {
    const issue = selectionIssue();
    if (issue) {feedback.textContent=issue;return;}
    paths[mode] = pathInput.value.trim();
    if (!paths[mode] && !component && mode!=='data') {
      feedback.textContent = '请填写导出路径或选择文件夹。';
      pathInput.focus();
      return;
    }
    if (mode === 'images') {
      feedback.textContent = images.some(input => input.checked)
        ? '图片导出配置已填写。当前原型未接入检测图片数据源。'
        : '请至少勾选一种图片。';
      return;
    }
    exporting = true;
    confirmButton.disabled = true;
    try {
      if (component) {
        const {label,data,headers} = componentSelection();
        const values = headers ? [headers,...data] : reportValues(data);
        await saveExport(window.spcExportBundle.component(values,label,includedImages.checked));
      } else if (mode==='data') {
        const includeTemplate = find('[name=templateMode]').value==='include';
        const images = [...dataOptions.querySelectorAll('[name=dataImage]:checked')].map(input=>input.value);
        if (!includeTemplate && !images.length) {feedback.textContent='请选择导出模板或至少一种检测结果图片。';return;}
        const ids = currentRows().map(row=>row.querySelector('[data-project-uuid]').dataset.projectUuid);
        await saveExport(window.spcExportBundle.project(ids,{includeTemplate,images,skip:find('[name=dataSkip]').checked}));
      } else {
        await saveExport(report(currentRows()));
      }
    } catch {
      feedback.textContent = '保存失败，请检查文件夹权限或重新下载。';
    } finally {
      exporting = false;
      confirmButton.disabled = false;
    }
  };
  window.addEventListener('click',event => {
    const trigger=event.target.closest(triggerSelector);
    if (!trigger || trigger.disabled) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    table=trigger.closest('.panel').querySelector('table');
    if (component) {
      const {rootLabel,leafLabel}=window.spcComponentExportSelection();
      find('[data-mode=root]').textContent='导出'+rootLabel;
      find('[data-mode=leaf]').textContent='导出'+leafLabel;
    } else if (!currentRows().length) return;
    images.forEach((input,index)=>{input.checked=!(project||projectDetail)||index===0;});
    imageOptions.querySelector('[name=skip]').checked=false;
    selectMode('report');
    feedback.textContent = selectionIssue();
    dialog.showModal();
  },true);
})();
