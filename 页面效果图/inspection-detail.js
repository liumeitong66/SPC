(() => {
      const projects = {
        '6d7c21c8-9c32-4a10-a501-08e8fe634912': { name:'3267504J2G_A面', total:60680, good:59928, yield:'98.76%', ng:752, dppm:1426, devices:[['AOI-01','SI1020E1112'],['AOI-03','SI1020E1148'],['AOI-04','SI1020E1206']] },
        '9b40ccad-1ab6-4a21-b791-c3745d0348e2': { name:'1-A', total:28412, good:28048, yield:'98.72%', ng:364, dppm:1863, devices:[['AOI-02','SI1020E1186'],['AOI-05','SI1020E1288']] },
        'c1a92c30-53c3-41f4-a031-3b84d623719e': { name:'329134S_P129', total:21596, good:21004, yield:'97.26%', ng:592, dppm:2782, devices:[['AOI-02','SI1020E1186'],['AOI-04','SI1020E1206'],['AOI-06','SI1020E1301']] },
        '744876c1-7837-46e5-b96d-e8c1161ad904': { name:'155042F_P9', total:18340, good:18146, yield:'98.94%', ng:194, dppm:1708, devices:[['AOI-01','SI1020E1112']] }
      };
      const query = new URLSearchParams(location.search);
      const deviceView = document.body.hasAttribute('data-device-inspection');
      const samples = window.spcComboSamples;
      const device = deviceView ? samples.devices.find(item => item.name === query.get('device')) || samples.devices[0] : null;
      const requestedUuid = query.get('project') || Object.keys(projects)[0];
      const project = device
        ? { name: device.name, total: device.boardTotal, devices: [[device.name, device.sn]] }
        : projects[requestedUuid] || { ...projects[Object.keys(projects)[0]], name:query.get('name') || '当前项目' };
      const number = value => new Intl.NumberFormat('zh-CN').format(value);
      let activeMouth = device && ['original', 'review', 'second'].includes(query.get('mouth')) ? query.get('mouth') : 'review';
      const mouthProfile = {
        original:{yieldDelta:-5.92,componentNgFactor:1.65,dppmFactor:1.65},
        review:{yieldDelta:0,componentNgFactor:1,dppmFactor:1},
        second:{yieldDelta:.28,componentNgFactor:.82,dppmFactor:.82}
      };
      const activeProfile = () => mouthProfile[activeMouth] || mouthProfile.review;
      const activeYield = () => Math.max(0,Math.min(100,parseFloat(project.yield)+activeProfile().yieldDelta));

      const resultPairs = [['不良','误报'],['良好','直通'],['不良','不良'],['良好','直通'],['不良','误报'],['良好','良好']];
      const secondPairs = [['良好','J20816 · 李明'],['—','—'],['不良','J20731 · 赵敏'],['良好','J20816 · 李明'],['漏报','J20731 · 赵敏'],['—','—']];
      const areaByDevice = {'AOI-01':'区域A','AOI-02':'区域B','AOI-03':'区域C','AOI-04':'区域D','AOI-05':'区域B','AOI-06':'区域C','AOI-07':'区域A','AOI-08':'区域D','AOI-09':'区域A','AOI-10':'区域B','AOI-11':'区域C','AOI-12':'区域D'};
      document.querySelector('[data-project-name]').textContent = device
        ? `${device.name} · ${device.sn} · 设备位置：${areaByDevice[device.name] || '未知'}`
        : query.get('name') || project.name;
      const pcbRows = Array.from({length:6},(_,index) => {
        const [name,sn] = project.devices[index%project.devices.length];
        const [algorithm,review] = resultPairs[index];
        const [second,secondReviewer] = secondPairs[index];
        const stamp = 29-index*2;
        const template = device?.projects[index % device.projects.length];
        const templateName = template?.name || project.name;
        const barcodeBase = `SY-${name.replace('AOI-','')}-${templateName.split('_')[0]}-${String(index+1).padStart(2,'0')}`;
        const barcodes = index%3===0 ? [barcodeBase,`${barcodeBase}-A`] : index%3===2 ? [barcodeBase,`${barcodeBase}-A`,`${barcodeBase}-B`] : [barcodeBase];
        return {device:name,sn,templateName,templateUuid:template?.uuid,area:areaByDevice[name]||'区域A',id:`${(device ? name + '-' : '') + templateName.replace(/[^A-Za-z0-9]/g,'')}_${String(index+1).padStart(2,'0')}_20260804`,barcode:barcodes.join(','),algorithm,review,second,secondReviewer,total:2350+index*130,ok:algorithm==='良好'?2480+index*100:2338+index*126,time:`2026-08-04 14:${String(stamp).padStart(2,'0')}:18`,duration:(9.41+index*.37).toFixed(2),reviewer:['J20678 · 张三','J20542 · 王芳','J20911 · 陈杰'][index%3]};
      });
      const deviceStats = () => (device ? device.projects.map(item => [item.name, device.sn]) : project.devices).map(([name,sn],index,items) => {
        const base = Math.floor(project.total/items.length);
        const total = index===items.length-1 ? project.total-base*(items.length-1) : base;
        const rate = Math.max(88,(device ? parseFloat(samples.stats(device, activeMouth).boardYield) : activeYield())-index*.34);
        const ng = Math.max(0,Math.round(total*(100-rate)/100));
        const dppm = device ? samples.stats(device, activeMouth).componentDppm : Math.round((project.dppm+index*137)*activeProfile().dppmFactor);
        return {name,sn,total,rate,ng,dppm};
      });
      const deviceInput = document.querySelector('[data-project-device-sn]');
      const deviceHistoryMenu = document.querySelector('[data-project-device-history]');
      const deviceHistoryField = deviceInput.closest('.history-field');
      const queryButton = document.querySelector('[data-project-query]');
      const resetButton = document.querySelector('[data-project-reset]');
      const pcbBody = document.querySelector('[data-project-pcb-rows]');
      const barcodeInput = document.querySelector('[data-project-barcode]');
      const timeControl = document.querySelector('[data-project-time]');
      const resultControl = document.querySelector('.field.detection-result .control');
      const deviceHistoryKey = device ? 'spc-device-template-history:' + device.sn : 'spc-project-device-sn-history';
      const defaultDeviceHistory = device ? [] : ['SI1020E1112','SI1020E1148','SI1020E1206','SI1020E1186','SI1020E1238'];
      const escapeHtml = value => value.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
      const readDeviceHistory = () => { try { const saved=JSON.parse(localStorage.getItem(deviceHistoryKey)||'[]'); return (saved.length?saved:defaultDeviceHistory).slice(0,5); } catch (_) { return defaultDeviceHistory; } };
      const saveDeviceHistory = value => { const text=value.trim(); if(!text)return; try { localStorage.setItem(deviceHistoryKey,JSON.stringify([text,...readDeviceHistory().filter(item=>item!==text)].slice(0,5))); } catch (_) {} };
      const closeDeviceHistory = () => deviceHistoryField.classList.remove('history-open');
      const renderDeviceHistory = () => { const keyword=deviceInput.value.trim().toLowerCase(); const items=readDeviceHistory().filter(item=>!keyword||item.toLowerCase().includes(keyword)); deviceHistoryMenu.innerHTML='<div class="history-title">最近搜索</div>'+(items.length?items.map(item=>`<button type="button" class="history-option" data-history-value="${escapeHtml(item)}">${escapeHtml(item)}</button>`).join(''):'<div class="history-empty">暂无匹配记录</div>'); deviceHistoryField.classList.add('history-open'); };
      const setMetric = (key,value) => { const node=document.querySelector(`[data-project-metric="${key}"]`); node.firstChild.nodeValue=value; };
      const renderMetrics = () => {
        if (device) {
          const stats = samples.stats(device, activeMouth);
          const keys = { pcbTotal:'boardTotal', boardPassRate:'boardPassRate', boardNgRate:'boardNgRate', boardBadCount:'boardNg', componentTotal:'componentTotal', componentPassRate:'componentPassRate', componentNgRate:'componentNgRate', componentBadCount:'componentNg' };
          Object.entries(keys).forEach(([key, field]) => setMetric(key, stats[field].replace('%','')));
          return;
        }
        const boardYield = activeYield();
        const boardNgRate = 100-boardYield;
        const componentNgRate = project.dppm/10000*activeProfile().componentNgFactor;
        const componentBadRate = componentNgRate * .6;
        const componentTotal = project.total * 85;
        setMetric('pcbTotal',number(project.total));
        setMetric('boardPassRate',boardYield.toFixed(2));
        setMetric('boardNgRate',boardNgRate.toFixed(2));
        setMetric('boardBadCount',number(Math.round(project.total * boardNgRate / 100)));
        setMetric('componentTotal',number(componentTotal));
        setMetric('componentPassRate',(100-componentNgRate).toFixed(2));
        setMetric('componentNgRate',componentBadRate.toFixed(2));
        setMetric('componentBadCount',number(Math.round(componentTotal * componentBadRate / 100)));
      };
      const pieColors = ['#3478f6','#20a464','#d99014','#8b6fd6','#4aa3c7','#e15b64'];
      const renderDevicePie = () => {
        let offset = 0;
        const segments = deviceStats().map((item,index) => {
          const percent = item.total/project.total*100;
          const segment = `<circle class="device-pie-segment" cx="50" cy="50" r="36" pathLength="100" stroke="${pieColors[index%pieColors.length]}" stroke-dasharray="${percent.toFixed(4)} ${(100-percent).toFixed(4)}" stroke-dashoffset="${(-offset).toFixed(4)}" transform="rotate(-90 50 50)" tabindex="0"><title>${item.name}：${number(item.total)} 块 · ${percent.toFixed(2)}%</title></circle>`;
          offset += percent;
          return segment;
        }).join('');
        document.querySelector('[data-device-pie]').innerHTML = `<svg class="device-pie" viewBox="0 0 100 100" role="img" aria-label="${device ? '设备 PCB 检测项目分布' : '项目 PCB 检测设备分布'}"><circle class="device-pie-track" cx="50" cy="50" r="36"></circle>${segments}<text class="device-pie-center" x="50" y="49">${number(project.total)}</text><text class="device-pie-center-sub" x="50" y="58">PCB 检测数</text></svg>`;
        document.querySelector('[data-device-pie-legend]').innerHTML = deviceStats().map((item,index) => { const percent = item.total/project.total*100; return `<div class="device-legend-item"><i class="device-legend-dot" style="background:${pieColors[index%pieColors.length]}"></i><b class="device-legend-name">${item.name}</b><span class="device-legend-value">${number(item.total)} 块 · ${percent.toFixed(2)}%</span></div>`; }).join('');
      };
      const renderDeviceYield = () => {
        const scaleMin = 88;
        const scaleMax = 100;
        document.querySelector('[data-device-yield-chart]').innerHTML = deviceStats().map(item => {
          const width = Math.max(2,Math.min(100,(item.rate-scaleMin)/(scaleMax-scaleMin)*100));
          const tooltip = `${item.name} · ${item.sn}：良率 ${item.rate.toFixed(2)}%，PCB ${number(item.total)} 块，NG ${number(item.ng)} 块，器件 DPPM ${number(item.dppm)}`;
          return `<div class="device-yield-row" title="${tooltip}"><span class="device-yield-name" title="${item.name} · ${item.sn}">${item.name}</span><span class="device-yield-track" role="progressbar" aria-label="${item.name} 良率" aria-valuemin="${scaleMin}" aria-valuemax="${scaleMax}" aria-valuenow="${item.rate.toFixed(2)}"><i class="device-yield-bar" style="width:${width.toFixed(2)}%"></i></span><span class="device-yield-value">${item.rate.toFixed(2)}%</span></div>`;
        }).join('');
      };
      const selectedResults = () => {
        try { return JSON.parse(resultControl.dataset.selectedValues || '[]'); } catch (_) { return []; }
      };
      document.querySelector('[data-project-scan]').addEventListener('click',event => { event.preventDefault(); event.stopPropagation(); const modal=window.SPCPrototype.openModal('条码号','<div class="proto-field"><input data-scan-value aria-label="条码号" placeholder="扫码录入或输入"></div>','确认',root => { const value=root.querySelector('[data-scan-value]').value.trim(); if(!value){ root.querySelector('[data-scan-value]').focus(); return false; } barcodeInput.value=value; queryButton.click(); }); modal.querySelector('[data-scan-value]').addEventListener('keydown',keyEvent => { if(keyEvent.key==='Enter'){ keyEvent.preventDefault(); modal.querySelector('[data-confirm]').click(); } }); });
      const resultClass = value => value==='良好'||value==='直通'?'good':value==='不良'||value==='漏报'?'bad':value==='—'?'muted':'review';
      const renderPcbTable = () => {
        const wantedResults = selectedResults();
        const barcodeKeyword = barcodeInput.value.trim().toLowerCase();
        const startTime = timeControl.dataset.start || '';
        const endTime = timeControl.dataset.end || '';
        const searchTerm = deviceInput.value.trim().toLowerCase();
        const rows = pcbRows.filter(row => {
          const rowTime = row.time.replace(' ', 'T').slice(0, 16);
          const searchValue = device ? row.templateName : row.sn + ' ' + row.device;
          return (!barcodeKeyword || row.barcode.toLowerCase().includes(barcodeKeyword))
            && searchValue.toLowerCase().includes(searchTerm)
            && (!startTime || rowTime >= startTime)
            && (!endTime || rowTime <= endTime)
            && (device
              ? wantedResults.includes(window.ProjectPCBTable.detectionResult(row))
              : wantedResults.some(value => [row.algorithm, row.review, row.second].includes(value)));
        });
        window.ProjectPCBTable.render(rows, query.get('name')||project.name, row => {
          const params = new URLSearchParams({from:'project',pcb:row.id,barcode:row.barcode,project:requestedUuid,name:query.get('name')||project.name,sn:row.sn,device:row.device,area:row.area,machine:row.algorithm,first:row.review,firstReviewer:row.reviewer,second:row.second,secondReviewer:row.secondReviewer,time:row.time,duration:row.duration});
          if (device) {
            params.set('from', 'device');
            params.set('project', row.templateUuid || '');
            params.set('name', row.templateName);
            params.set('mouth', activeMouth);
          }
          return '02B-单板记录详情.html?'+params.toString();
        });
        document.querySelector('[data-project-pcb-total]').textContent = `共${rows.length}条`;document.querySelector('[data-project-export]').disabled=true;
      };
      document.querySelector('.project-pcb-panel').addEventListener('change',event=>{if(event.target.matches('input[type=checkbox]'))document.querySelector('[data-project-export]').disabled=!document.querySelector('.project-pcb-panel tbody input[type=checkbox]:checked')});deviceInput.addEventListener('focus',renderDeviceHistory);
      deviceInput.addEventListener('input',renderDeviceHistory);
      deviceInput.addEventListener('keydown',event => { if(event.key==='Enter'){ event.preventDefault(); queryButton.click(); } });
      deviceHistoryMenu.addEventListener('click',event => { const option=event.target.closest('[data-history-value]'); if(!option)return; deviceInput.value=option.dataset.historyValue; deviceInput.focus(); closeDeviceHistory(); });
      document.addEventListener('click',event => { if(!event.target.closest('.history-field'))closeDeviceHistory(); });
      queryButton.addEventListener('click',event => { event.preventDefault(); event.stopPropagation(); saveDeviceHistory(deviceInput.value); closeDeviceHistory(); renderPcbTable(); });
      resetButton.addEventListener('click',event => { event.preventDefault(); event.stopPropagation(); timeControl.dataset.start='2026-02-04T14:32'; timeControl.dataset.end='2026-08-04T14:32'; timeControl.innerHTML='<span aria-hidden="true">▣</span><span>2026-02-04 14:32</span><span class="placeholder">至</span><span>2026-08-04 14:32</span>'; barcodeInput.value=''; deviceInput.value=''; closeDeviceHistory(); resultControl.dataset.selectedValues=JSON.stringify(['良好','不良','直通','误报','漏报']); resultControl.dataset.selected=''; resultControl.children[1].textContent='请选择检测结果'; renderPcbTable(); });
      document.querySelectorAll('.project-mouth-global .seg').forEach(seg => seg.addEventListener('click',() => { activeMouth=seg.dataset.mouth; document.querySelectorAll('.project-mouth-global .seg').forEach(item => item.classList.toggle('active',item===seg)); renderMetrics(); renderDevicePie(); renderDeviceYield(); }));
      if (device) document.querySelectorAll('.project-mouth-global .seg').forEach(item => item.classList.toggle('active', item.dataset.mouth === activeMouth));
      renderMetrics();
      renderDevicePie();
      renderDeviceYield();
      renderPcbTable();
    })();
