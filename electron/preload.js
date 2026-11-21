const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getServerPort: () => ipcRenderer.invoke('get-server-port'),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),

  // 面板控制 - 用于闲置自动销毁/按需重建
  pingActivity: () => ipcRenderer.invoke('ping-activity'),
  closePanel: () => ipcRenderer.invoke('close-panel'),
  getIdleTimeout: () => ipcRenderer.invoke('get-idle-timeout'),

  // BrowserView 管理 - 用于 Vibe coding 等内嵌网页功能
  openBrowserView: (url) => ipcRenderer.invoke('browser-view:open', url),
  closeBrowserView: () => ipcRenderer.invoke('browser-view:close'),
  navigateBrowserView: (url) => ipcRenderer.invoke('browser-view:navigate', url),
  canGoBackBrowserView: () => ipcRenderer.invoke('browser-view:can-go-back'),
  goBackBrowserView: () => ipcRenderer.invoke('browser-view:go-back'),
  // 修复2：查询 BrowserView 状态，供 Header 检测是否需要显示关闭按钮
  getBrowserViewStatus: () => ipcRenderer.invoke('browser-view:get-status'),

  // 侧边栏宽度 - 用于 BrowserView 自适应
  setSidebarWidth: (width) => ipcRenderer.invoke('sidebar:set-width', width),
});