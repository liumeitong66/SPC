(() => {
  const query = new URLSearchParams(location.search);
  const judgment = { OK: 'OK', NG: 'NG', 良好: 'OK', 直通: 'OK', 误报: 'OK', 不良: 'NG', 漏报: 'NG' };
  const readJudgment = key => judgment[query.get(key)];
  const machine = readJudgment('machine') || 'NG';
  const first = readJudgment('first') || 'OK';
  const second = readJudgment('second') || (query.get('second') === '—' ? first : 'OK');
  for (const [key, value] of Object.entries({ machine, first, second })) {
    const node = document.querySelector(`[data-board-judgment="${key}"]`);
    node.textContent = value;
    node.className = 'result ' + value.toLowerCase();
  }
  const categories = { OK: { OK: '良好', NG: '漏报' }, NG: { OK: '误报', NG: '不良' } };
  const result = ['良好','不良','直通','误报','漏报'].includes(query.get('result')) ? query.get('result') : machine === 'OK' && query.get('first') === '直通' ? '直通' : categories[machine][first];
  const resultNode = document.querySelector('[data-board-detection-result]');
  resultNode.textContent = result;
  document.getElementById('basic-result').textContent = result;
  resultNode.className = 'result ' + ({ 良好: 'ok', 直通: 'ok', 不良: 'ng', 漏报: 'ng', 误报: 'repass' })[result];
  const fromDevice = query.get('from') === 'device';
  if (!fromDevice && query.get('from') !== 'project') return;
  const projectQuery = new URLSearchParams();
  for (const key of ['project', 'name']) {
    if (query.has(key)) projectQuery.set(key, query.get(key));
  }
  const deviceQuery = new URLSearchParams({ device: query.get('device') || '', mouth: query.get('mouth') || '' });
  const destination = fromDevice ? '09A-设备检测数据.html?' + deviceQuery : '01A-项目明细.html?' + projectQuery;
  const breadcrumb = document.querySelector('.detail-breadcrumb');
  const parent = breadcrumb.querySelector('a:not(.detail-back)');
  parent.textContent = fromDevice ? '设备检测数据' : '项目详情';
  parent.href = destination;
  breadcrumb.querySelector('.detail-back').href = destination;
  document.querySelectorAll('.sidebar .item').forEach(item => {
    item.classList.toggle('active', item.getAttribute('href') === (fromDevice ? '09-设备质量分析.html' : '01-项目统计首页.html'));
  });
})();
