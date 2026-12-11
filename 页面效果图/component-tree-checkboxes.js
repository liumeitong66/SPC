(() => {
  const tree = document.querySelector('[data-defect-tree]');
  if (!tree) return;
  const independent = Boolean(document.querySelector('[data-component-export]'));
  const style = document.createElement('style');
  style.textContent = '.tree-check-row{display:flex;align-items:center;gap:6px;min-width:0}.tree-check-row>.tree-type,.tree-check-row>.tree-position{flex:1;min-width:0;width:0}.tree-check{width:14px;height:14px;margin:0 0 0 7px;flex:0 0 14px;accent-color:#3076ff;cursor:pointer}';
  document.head.append(style);
  function install() {
    tree.querySelectorAll('[data-tree-root],[data-tree-leaf]').forEach(button => {
      if (button.parentElement.classList.contains('tree-check-row')) return;
      const row = document.createElement('div');
      row.className = 'tree-check-row';
      const check = document.createElement('input');
      check.checked = !independent; check.type = 'checkbox'; check.className = 'tree-check';
      check.setAttribute('aria-label', '选择' + button.querySelector('span:not(.tree-arrow)')?.textContent);
      check.dataset.treeCheck = button.hasAttribute('data-tree-root') ? 'root' : 'leaf';
      button.before(row); row.append(check, button);
    });
  }
  tree.addEventListener('click', event => {
    if (event.target.matches('.tree-check')) event.stopImmediatePropagation();
  }, true);
  tree.addEventListener('change', event => {
    const check = event.target;
    if (independent || !check.matches('.tree-check')) return;
    const group = check.closest('.tree-group');
    const parent = group.querySelector('[data-tree-check="root"]');
    const children = [...group.querySelectorAll('[data-tree-check="leaf"]')];
    if (check === parent) {
      children.forEach(child => { child.checked = parent.checked; });
      parent.indeterminate = false;
    } else {
      const count = children.filter(child => child.checked).length;
      parent.checked = count === children.length;
      parent.indeterminate = count > 0 && count < children.length;
    }
  });
  new MutationObserver(install).observe(tree, { childList: true, subtree: true });
  install();
})();
