# Linux.do GitHub Sync Extension

Chrome MV3 扩展，用来在浏览 `https://linux.do/` 帖子页时，一键把**首帖**同步到 GitHub 仓库。

同步结果会同时生成：

- GitHub 仓库内可直接阅读的 `Markdown`
- 更接近原帖排版的 `HTML` 快照
- 帖子中引用图片的仓库内镜像文件

## 当前能力

- 支持两种触发方式
  - 帖子页内按钮
  - Chrome 工具栏弹窗
- 只同步当前主题的**首帖**
- 图片会下载并写入仓库，不再依赖原站外链
- 重复同步会提示 `已同步`
- 通过 GitHub Git Data API 做**原子提交**
- 支持 `GitHub Pages` 展示高保真 `HTML` 快照

## 仓库与 Pages

- 仓库地址：<https://github.com/aisuyi065/linuxdo-github-sync-extension>
- Pages 地址：<https://aisuyi065.github.io/linuxdo-github-sync-extension/>

## 目录结构

```text
posts/
  <帖子标题>/
    index.md
    index.html
    assets/
      001.png
      002.webp

  .topic-index/
    <topicId>.json
```

说明：

- `posts/<帖子标题>/` 是人类看得懂的目录
- `posts/.topic-index/<topicId>.json` 是系统内部去重索引
- 这样既能保持目录可读，也能按 `topic_id` 稳定判断是否已同步

## 本地开发

### 1. 安装依赖

```bash
npm install
```

### 2. 构建扩展

```bash
npm run build
```

构建产物输出到：

```text
dist/
```

### 3. 运行测试

```bash
npm run test
npx tsc --noEmit
```

## 在 Chrome 中加载

1. 打开 `chrome://extensions/`
2. 开启右上角“开发者模式”
3. 点击“加载已解压的扩展程序”
4. 选择本仓库的 `dist/` 目录

Windows 示例路径：

```text
E:\ai\chrome同步\dist
```

## 扩展配置

加载后，打开扩展设置页，填写这些字段：

- `GitHub Token`
- `Repository Owner`
- `Repository Name`
- `Branch`
- `Root Directory`
- `GitHub Pages Base URL`

当前推荐值：

- `Repository Owner`: `aisuyi065`
- `Repository Name`: `linuxdo-github-sync-extension`
- `Branch`: `main`
- `Root Directory`: `posts`
- `GitHub Pages Base URL`: `https://aisuyi065.github.io/linuxdo-github-sync-extension`

### Token 权限建议

建议使用 GitHub `Fine-grained PAT`，至少给目标仓库：

- `Contents: Read and Write`

## 使用方式

### 方式 1：帖子页按钮

打开任意 `linux.do` 帖子页，在页面中会出现：

```text
同步到 GitHub
```

### 方式 2：工具栏弹窗

点击扩展图标，在弹窗中点击：

```text
同步当前帖子
```

## 输出结果说明

同步成功后，仓库会得到：

- `index.md`：GitHub 仓库内阅读版
- `index.html`：高保真快照版
- `assets/*`：图片镜像文件

如果同一篇帖子已经同步过，扩展会直接提示：

```text
该帖子已同步
```

## 高保真页面

生成的 `index.html` 会尽量保留原帖结构与排版。

注意：

- GitHub 仓库里的 `Markdown` 页面**不可能** 100% 还原 `Discourse` 原样式
- 真正更接近原帖观感的是 `GitHub Pages` 上的 `HTML` 快照

示例路径：

```text
https://aisuyi065.github.io/linuxdo-github-sync-extension/posts/<帖子标题>/index.html
```

## 相关文档

- 设计文档：`docs/plans/2026-03-20-linuxdo-github-sync-extension-design.md`
- 实施计划：`docs/plans/2026-03-20-linuxdo-github-sync-extension.md`
- 手工验收清单：`docs/manual-test-checklist.md`
